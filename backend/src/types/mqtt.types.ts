// MQTT payload type definitions
// Per Architecture.md §9 and TechStack.md §3

export interface MqttRfidTagsPayload {
  tags: MqttRfidTag[];
  timestamp: string;
}

export interface MqttRfidTag {
  epc: string;
  rssi: number;
  antenna_id: number;
}

export interface MqttGpsLocationPayload {
  latitude: number;
  longitude: number;
  accuracy?: number;
  altitude?: number;
  timestamp: string;
}

export interface MqttLockStatusPayload {
  state: 'LOCKED' | 'UNLOCKED';
  command_id?: string;
  initiated_by?: 'app' | 'hardware' | 'system';
  timestamp: string;
}

export interface MqttHeartbeatPayload {
  firmware_version?: string;
  lock_state?: 'LOCKED' | 'UNLOCKED' | 'UNKNOWN';
  battery_level?: number;
  timestamp: string;
}

export interface MqttAlertBreachPayload {
  timestamp: string;
  latitude?: number;
  longitude?: number;
}
