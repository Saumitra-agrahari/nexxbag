import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { RootStackParamList } from '../types/navigation.types';
import { ROUTES } from '../constants/routes';
import { colors } from '../constants/colors';
import { useAuthStore } from '../store/auth.store';
import { useFCM } from '../hooks/useFCM';
import { useWebSocket } from '../hooks/useWebSocket';

// Navigators & Screens
import { AuthNavigator } from './AuthNavigator';
import { AppNavigator } from './AppNavigator';
import { SplashScreen } from '../screens/auth/SplashScreen';
import { PairDeviceScreen } from '../screens/pairing/PairDeviceScreen';
import { LockScreen } from '../screens/lock/LockScreen';
import { NotificationCenterScreen } from '../screens/notifications/NotificationCenterScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export const RootNavigator = () => {
  const { isRestoring, isAuthenticated, user } = useAuthStore();
  
  // Initialize Global Hooks for an authenticated session
  useWebSocket();
  useFCM();

  return (
    <NavigationContainer>
      <Stack.Navigator
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: colors.background },
        }}
      >
        {isRestoring ? (
          // Still checking storage for tokens
          <Stack.Screen name="SplashFlow" component={SplashScreen} />
        ) : !isAuthenticated ? (
          // Unauthenticated Flow
          <Stack.Screen name="Auth" component={AuthNavigator} />
        ) : !user?.deviceId ? (
          // Authenticated but no device paired
          <Stack.Screen name={ROUTES.PAIR_DEVICE} component={PairDeviceScreen} />
        ) : (
          // Fully Authenticated and Paired
          <>
            <Stack.Screen name={ROUTES.MAIN_TABS} component={AppNavigator} />
            
            {/* Global Modals / Stack Overlays accessible from tabs */}
            <Stack.Screen 
               name={ROUTES.LOCK_SCREEN} 
               component={LockScreen} 
               options={{ presentation: 'fullScreenModal' }} 
            />
            <Stack.Screen 
               name={ROUTES.NOTIFICATIONS} 
               component={NotificationCenterScreen} 
               options={{ presentation: 'card' }} 
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
};
