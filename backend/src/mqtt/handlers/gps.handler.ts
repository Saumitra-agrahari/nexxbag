import { gpsService } from '../../services/gps.service';
import { logger } from '../../utils/logger';
import type { MqttGpsLocationPayload } from '../../types/mqtt.types';

export async function handleGpsLocation(deviceId: string, payload: unknown): Promise<void> {
  const data = payload as MqttGpsLocationPayload;

  if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    logger.warn('GPS handler: invalid payload — latitude/longitude required', { deviceId });
    return;
  }

  // Inject timestamp if not present
  if (!data.timestamp) {
    data.timestamp = new Date().toISOString();
  }

  await gpsService.processLocation(deviceId, data);
}
