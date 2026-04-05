import { prisma } from '../../config/prisma';
import { websocketService } from '../../services/websocket.service';
import { notificationService } from '../../services/notification.service';
import { activityLogService } from '../../services/activity-log.service';
import { logger } from '../../utils/logger';
import type { MqttHeartbeatPayload } from '../../types/mqtt.types';

export async function handleHeartbeat(deviceId: string, payload: unknown): Promise<void> {
  const data = payload as MqttHeartbeatPayload;

  const device = await prisma.device.findUnique({
    where: { id: deviceId },
    select: { isOnline: true, ownerUserId: true },
  });

  if (!device) {
    logger.warn(`Heartbeat from unknown device: ${deviceId}`);
    return;
  }

  const wasOffline = !device.isOnline;

  // Update device online status + last heartbeat time
  await prisma.device.update({
    where: { id: deviceId },
    data: {
      isOnline: true,
      lastHeartbeatAt: new Date(),
      ...(data.lock_state ? { lockState: data.lock_state } : {}),
      ...(data.firmware_version ? { firmwareVersion: data.firmware_version } : {}),
    },
  });

  // Notify if device just came back online
  if (wasOffline && device.ownerUserId) {
    logger.info(`Device ${deviceId} came online`);

    websocketService.broadcast(device.ownerUserId, 'device.online', deviceId, { device_id: deviceId });

    await notificationService.createAndSend(device.ownerUserId, {
      type: 'DEVICE_ONLINE',
      title: 'Bag Online',
      body: 'Your Smart Bag-Pack is back online.',
      data: { type: 'DEVICE_ONLINE', screen: 'dashboard' },
    });

    await activityLogService.log({
      userId: device.ownerUserId,
      deviceId,
      eventType: 'DEVICE_ONLINE',
      description: 'Device came back online',
    });
  }
}
