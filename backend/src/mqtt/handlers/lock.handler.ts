import { lockService } from '../../services/lock.service';
import { logger } from '../../utils/logger';
import type { MqttLockStatusPayload, MqttAlertBreachPayload } from '../../types/mqtt.types';

export async function handleLockStatus(deviceId: string, payload: unknown): Promise<void> {
  const data = payload as MqttLockStatusPayload;

  if (!data.state || !['LOCKED', 'UNLOCKED'].includes(data.state)) {
    // Check if this is an unauthorized access alert
    const breachData = payload as MqttAlertBreachPayload;
    logger.info(`Unauthorized access alert for device ${deviceId}`);
    await lockService.handleUnauthorizedAccess(
      deviceId,
      breachData.latitude,
      breachData.longitude
    );
    return;
  }

  if (!data.timestamp) {
    data.timestamp = new Date().toISOString();
  }

  logger.info(`Lock status: ${data.state} for device ${deviceId}`, {
    command_id: data.command_id,
  });

  await lockService.processLockStatus(deviceId, data);
}
