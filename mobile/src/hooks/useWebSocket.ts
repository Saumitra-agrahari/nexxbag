import { useEffect } from 'react';
import { webSocketService } from '../services/websocket.service';
import { useAuthStore } from '../store/auth.store';
import { useDeviceStore } from '../store/device.store';
import { useRfidStore } from '../store/rfid.store';
import { useGpsStore } from '../store/gps.store';

// Assuming BACKEND_WS_URL is available
const WS_URL = process.env.EXPO_PUBLIC_BACKEND_WS_URL || 'ws://192.168.1.100:3000';

export const useWebSocket = () => {
  const { accessToken, user } = useAuthStore();
  const updateDeviceState = useDeviceStore((state) => state.updateDeviceState);
  const updateMultipleReadings = useRfidStore((state) => state.updateMultipleReadings);
  const setCurrentLocation = useGpsStore((state) => state.setCurrentLocation);

  useEffect(() => {
    if (!accessToken || !user?.deviceId) {
      webSocketService.disconnect();
      return;
    }

    // Connect
    webSocketService.connect(WS_URL, accessToken);

    // Subscriptions
    const unsubs = [
      webSocketService.subscribe('device.status', (payload) => {
        updateDeviceState({
          isOnline: payload.isOnline,
          lastHeartbeatAt: payload.lastHeartbeatAt
        });
      }),
      
      webSocketService.subscribe('device.lock_status', (payload) => {
        updateDeviceState({
           lockState: payload.status,
           // could also update last history event
        });
      }),

      webSocketService.subscribe('rfid.tags_updated', (payload) => {
         if (payload.readings) {
            updateMultipleReadings(payload.readings);
         }
      }),

      webSocketService.subscribe('gps.location_updated', (payload) => {
         setCurrentLocation({
            latitude: payload.latitude,
            longitude: payload.longitude,
            accuracy: payload.accuracy,
            recordedAt: payload.recordedAt,
         });
      }),

      webSocketService.subscribe('geofence.alert', (payload) => {
         updateDeviceState({ geofenceState: payload.state });
         // Alert handling could be dispatched to a toast/banner
      })
    ];

    return () => {
      unsubs.forEach(unsub => unsub());
      webSocketService.disconnect();
    };
  }, [accessToken, user?.deviceId]);
};
