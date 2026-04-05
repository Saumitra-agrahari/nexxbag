import { rfidService } from '../../services/rfid.service';
import { logger } from '../../utils/logger';
import type { MqttRfidTagsPayload } from '../../types/mqtt.types';

export async function handleRfidTags(deviceId: string, payload: unknown): Promise<void> {
  const data = payload as MqttRfidTagsPayload;

  if (!Array.isArray(data.tags)) {
    logger.warn('RFID handler: invalid payload — tags must be an array', { deviceId });
    return;
  }

  logger.info(`RFID scan: ${data.tags.length} tags from device ${deviceId}`);
  await rfidService.processTagData(deviceId, data);
}
