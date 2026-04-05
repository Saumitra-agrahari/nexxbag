import { useEffect } from 'react';
import { fcmService } from '../services/fcm.service';
import { useAuthStore } from '../store/auth.store';
import { apiClient } from '../api/client';
import Toast from 'react-native-toast-message';

export const useFCM = () => {
  const { isAuthenticated } = useAuthStore();

  useEffect(() => {
    if (!isAuthenticated) return;

    let isMounted = true;

    const setupFCM = async () => {
      const hasPermission = await fcmService.requestPermission();
      if (!hasPermission) return;

      const token = await fcmService.getToken();
      if (token && isMounted) {
        // Register token with backend
        try {
          await apiClient.post('/users/me/fcm-token', { token, platform: 'android' }); // Need to detect platform properly
        } catch (e) {
          console.error('Failed to register FCM token', e);
        }
      }
    };

    setupFCM();

    const unsubscribeTokenRefresh = fcmService.onTokenRefresh(async (newToken) => {
        try {
           await apiClient.post('/users/me/fcm-token', { token: newToken, platform: 'android' });
        } catch (e) {
           console.error('Failed to update FCM token', e);
        }
    });

    const unsubscribeOnMessage = fcmService.onMessage((remoteMessage) => {
       // Handle foreground message
       Toast.show({
          type: Object.keys(remoteMessage.data || {}).includes('isAlert') ? 'error' : 'info',
          text1: remoteMessage.notification?.title || 'New Notification',
          text2: remoteMessage.notification?.body,
          onPress: () => {
             // Handle navigation
          }
       });
    });

    return () => {
      isMounted = false;
      unsubscribeTokenRefresh();
      unsubscribeOnMessage();
    };
  }, [isAuthenticated]);
};
