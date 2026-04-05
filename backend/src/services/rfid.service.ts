import { prisma } from '../config/prisma';
import { AppError } from '../utils/response.utils';
import { websocketService } from './websocket.service';
import { notificationService } from './notification.service';
import { activityLogService } from './activity-log.service';
import type { MqttRfidTagsPayload } from '../types/mqtt.types';
import type { WsRfidItem } from '../types/websocket.types';

// Per Features.md RFID-03:
const MISSING_DEBOUNCE_SECONDS = 10;   // Tag absent for 10s = missing
const RECENTLY_PRESENT_SECONDS = 60;   // Must have been seen in last 60s to trigger alert

export const rfidService = {
  // ── Process incoming RFID MQTT data ───────────────────────────────────────
  async processTagData(deviceId: string, payload: MqttRfidTagsPayload): Promise<void> {
    const now = new Date();

    // 1. Upsert tag readings for all received tags
    await Promise.all(
      payload.tags.map((tag) =>
        prisma.tagReading.upsert({
          where: {
            // Need compound unique — use raw query approach
            deviceId_epc: { deviceId, epc: tag.epc },
          },
          update: {
            rssi: tag.rssi,
            antennaId: tag.antenna_id,
            readCount: { increment: 1 },
            lastSeenAt: now,
          },
          create: {
            deviceId,
            epc: tag.epc,
            rssi: tag.rssi,
            antennaId: tag.antenna_id,
            firstSeenAt: now,
            lastSeenAt: now,
          },
        })
      )
    );

    // 2. Check for missing items (debounce logic per RFID-03)
    await rfidService.checkForMissingItems(deviceId);

    // 3. Build live item list and broadcast via WebSocket
    const liveItems = await rfidService.buildLiveItemList(deviceId);
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
      select: { ownerUserId: true },
    });

    if (device?.ownerUserId) {
      websocketService.broadcast(device.ownerUserId, 'rfid.update', deviceId, {
        items: liveItems,
      });
    }
  },

  // ── Missing item detection (RFID-03) ─────────────────────────────────────
  async checkForMissingItems(deviceId: string): Promise<void> {
    const now = new Date();
    const missingThreshold = new Date(now.getTime() - MISSING_DEBOUNCE_SECONDS * 1000);
    const recentlyPresentThreshold = new Date(now.getTime() - RECENTLY_PRESENT_SECONDS * 1000);

    // Find tags that were recently present but now not seen for 10+ seconds
    const missingReadings = await prisma.tagReading.findMany({
      where: {
        deviceId,
        lastSeenAt: {
          lt: missingThreshold,
          gte: recentlyPresentThreshold,
        },
      },
    });

    for (const reading of missingReadings) {
      // Only alert for tags that have an alias assigned (RFID-03)
      const rfidTag = await prisma.rfidTag.findFirst({
        where: {
          deviceId,
          epc: reading.epc,
          deletedAt: null,
          alias: { not: null },
        },
      });

      if (rfidTag?.alias) {
        const device = await prisma.device.findUnique({
          where: { id: deviceId },
          select: { ownerUserId: true },
        });

        if (device?.ownerUserId) {
          await notificationService.createAndSend(device.ownerUserId, {
            type: 'ITEM_MISSING',
            title: 'Item Missing',
            body: `⚠️ ${rfidTag.alias} is missing from your bag.`,
            data: {
              type: 'ITEM_MISSING',
              screen: 'items',
              epc: rfidTag.epc,
              alias: rfidTag.alias,
            },
          });

          websocketService.broadcast(device.ownerUserId, 'alert.item_missing', deviceId, {
            epc: rfidTag.epc,
            alias: rfidTag.alias,
          });

          await activityLogService.log({
            userId: device.ownerUserId,
            deviceId,
            eventType: 'ITEM_MISSING',
            description: `Item missing: ${rfidTag.alias}`,
            metadata: { epc: rfidTag.epc, alias: rfidTag.alias, last_rssi: reading.rssi },
          });
        }
      }
    }
  },

  // ── Build live item list (combines tag_readings + rfid_tags) ──────────────
  async buildLiveItemList(deviceId: string): Promise<WsRfidItem[]> {
    const now = new Date();
    const inBagThreshold = new Date(now.getTime() - MISSING_DEBOUNCE_SECONDS * 1000);
    const recentlyPresentThreshold = new Date(now.getTime() - RECENTLY_PRESENT_SECONDS * 1000);

    // Get all registered tags for this device
    const rfidTags = await prisma.rfidTag.findMany({
      where: { deviceId, deletedAt: null },
    });

    // Get current readings
    const readings = await prisma.tagReading.findMany({
      where: {
        deviceId,
        lastSeenAt: { gte: recentlyPresentThreshold },
      },
    });

    const readingMap = new Map(readings.map((r) => [r.epc, r]));

    return rfidTags.map((tag) => {
      const reading = readingMap.get(tag.epc);
      let status: 'IN_BAG' | 'MISSING' | 'UNKNOWN' = 'UNKNOWN';

      if (reading) {
        status = reading.lastSeenAt >= inBagThreshold ? 'IN_BAG' : 'MISSING';
      }

      return {
        epc: tag.epc,
        alias: tag.alias,
        icon: tag.icon,
        status,
        rssi: reading?.rssi ?? null,
        antenna_id: reading?.antennaId ?? null,
        last_seen_at: reading?.lastSeenAt.toISOString() ?? null,
      };
    });
  },

  // ── GET /v1/rfid/tags ─────────────────────────────────────────────────────
  async getTagList(deviceId: string, status?: 'in_bag' | 'missing' | 'all') {
    const liveItems = await rfidService.buildLiveItemList(deviceId);

    if (!status || status === 'all') return liveItems;
    if (status === 'in_bag') return liveItems.filter((i) => i.status === 'IN_BAG');
    if (status === 'missing') return liveItems.filter((i) => i.status === 'MISSING');
    return liveItems;
  },

  // ── GET /v1/rfid/live ─────────────────────────────────────────────────────
  async getLiveStatus(deviceId: string) {
    const device = await prisma.device.findUnique({
      where: { id: deviceId },
      select: { isOnline: true, updatedAt: true },
    });

    const items = await rfidService.buildLiveItemList(deviceId);

    return {
      device_online: device?.isOnline ?? false,
      last_updated: device?.updatedAt.toISOString() ?? null,
      items,
    };
  },

  // ── POST /v1/rfid/tags ────────────────────────────────────────────────────
  async createTag(deviceId: string, userId: string, epc: string, alias: string, icon: string) {
    const existing = await prisma.rfidTag.findFirst({
      where: { deviceId, epc, deletedAt: null },
    });

    if (existing) {
      // Update existing tag instead
      const updated = await prisma.rfidTag.update({
        where: { id: existing.id },
        data: { alias, icon },
      });
      await activityLogService.log({
        userId,
        deviceId,
        eventType: 'TAG_ALIAS_UPDATED',
        description: `Tag alias updated: ${alias}`,
        metadata: { epc },
      });
      return updated;
    }

    const tag = await prisma.rfidTag.create({
      data: { deviceId, epc, alias, icon },
    });

    await activityLogService.log({
      userId,
      deviceId,
      eventType: 'TAG_ALIAS_ADDED',
      description: `Tag alias added: ${alias}`,
      metadata: { epc },
    });

    return tag;
  },

  // ── PATCH /v1/rfid/tags/:tagId ────────────────────────────────────────────
  async updateTag(tagId: string, deviceId: string, userId: string, alias?: string, icon?: string) {
    const tag = await prisma.rfidTag.findFirst({
      where: { id: tagId, deviceId, deletedAt: null },
    });
    if (!tag) throw new AppError(404, 'NOT_FOUND', 'Tag not found.');

    const updated = await prisma.rfidTag.update({
      where: { id: tagId },
      data: { ...(alias !== undefined ? { alias } : {}), ...(icon !== undefined ? { icon } : {}) },
    });

    await activityLogService.log({
      userId,
      deviceId,
      eventType: 'TAG_ALIAS_UPDATED',
      description: `Tag alias updated: ${alias ?? tag.alias}`,
      metadata: { epc: tag.epc },
    });

    return { id: updated.id, alias: updated.alias, icon: updated.icon };
  },

  // ── DELETE /v1/rfid/tags/:tagId (soft delete) ─────────────────────────────
  async deleteTag(tagId: string, deviceId: string, userId: string) {
    const tag = await prisma.rfidTag.findFirst({
      where: { id: tagId, deviceId, deletedAt: null },
    });
    if (!tag) throw new AppError(404, 'NOT_FOUND', 'Tag not found.');

    await prisma.rfidTag.update({
      where: { id: tagId },
      data: { deletedAt: new Date(), alias: null },
    });

    await activityLogService.log({
      userId,
      deviceId,
      eventType: 'TAG_ALIAS_DELETED',
      description: `Tag alias deleted for EPC: ${tag.epc}`,
      metadata: { epc: tag.epc, alias: tag.alias },
    });
  },
};
