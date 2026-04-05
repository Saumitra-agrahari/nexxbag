import React from 'react';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { Platform } from 'react-native';
import { AppTabParamList, ItemsStackParamList, MapStackParamList, SettingsStackParamList } from '../types/navigation.types';
import { ROUTES } from '../constants/routes';
import { colors } from '../constants/colors';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

// Dashboard
import { DashboardScreen } from '../screens/dashboard/DashboardScreen';

// Map Stack
import { LiveMapScreen } from '../screens/map/LiveMapScreen';
import { GeofenceSetupScreen } from '../screens/map/GeofenceSetupScreen';
import { LocationHistoryScreen } from '../screens/map/LocationHistoryScreen';

// Items Stack
import { ItemListScreen } from '../screens/items/ItemListScreen';
import { EditItemScreen } from '../screens/items/EditItemScreen';
import { RegisterTagScreen } from '../screens/items/RegisterTagScreen';

// Settings Stack
import { SettingsScreen } from '../screens/settings/SettingsScreen';
import { ProfileScreen } from '../screens/settings/ProfileScreen';
import { ChangePasswordScreen } from '../screens/settings/ChangePasswordScreen';
import { AlertPreferencesScreen } from '../screens/settings/AlertPreferencesScreen';
import { QuietHoursScreen } from '../screens/settings/QuietHoursScreen';
import { DeviceSettingsScreen } from '../screens/settings/DeviceSettingsScreen';

const Tab = createBottomTabNavigator<AppTabParamList>();
const MapStack = createNativeStackNavigator<MapStackParamList>();
const ItemsStack = createNativeStackNavigator<ItemsStackParamList>();
const SettingsStack = createNativeStackNavigator<SettingsStackParamList>();

const MapNavigator = () => (
  <MapStack.Navigator screenOptions={{ headerShown: false }}>
    <MapStack.Screen name={ROUTES.LIVE_MAP} component={LiveMapScreen} />
    <MapStack.Screen name={ROUTES.GEOFENCE_SETUP} component={GeofenceSetupScreen} />
    <MapStack.Screen name={ROUTES.LOCATION_HISTORY} component={LocationHistoryScreen} />
  </MapStack.Navigator>
);

const ItemsNavigator = () => (
  <ItemsStack.Navigator screenOptions={{ headerShown: false }}>
    <ItemsStack.Screen name={ROUTES.ITEM_LIST} component={ItemListScreen} />
    {/* Register/Edit can be modals or normal screens */}
    <ItemsStack.Screen name={ROUTES.REGISTER_TAG} component={RegisterTagScreen} options={{ presentation: 'modal' }} />
    <ItemsStack.Screen name={ROUTES.EDIT_ITEM} component={EditItemScreen} options={{ presentation: 'modal' }} />
  </ItemsStack.Navigator>
);

const SettingsNavigator = () => (
  <SettingsStack.Navigator screenOptions={{ headerShown: false }}>
    <SettingsStack.Screen name={ROUTES.SETTINGS_MAIN} component={SettingsScreen} />
    <SettingsStack.Screen name={ROUTES.PROFILE_SETTINGS} component={ProfileScreen} />
    <SettingsStack.Screen name={ROUTES.CHANGE_PASSWORD} component={ChangePasswordScreen} />
    <SettingsStack.Screen name={ROUTES.ALERT_PREFERENCES} component={AlertPreferencesScreen} />
    <SettingsStack.Screen name={ROUTES.QUIET_HOURS} component={QuietHoursScreen} />
    <SettingsStack.Screen name={ROUTES.DEVICE_SETTINGS} component={DeviceSettingsScreen} />
  </SettingsStack.Navigator>
);

export const AppNavigator = () => {
  return (
    <Tab.Navigator
      initialRouteName={ROUTES.DASHBOARD_TAB}
      screenOptions={({ route }) => ({
        headerShown: false,
        tabBarIcon: ({ focused, color, size }) => {
          let iconName = 'view-dashboard';
          if (route.name === ROUTES.DASHBOARD_TAB) iconName = focused ? 'view-dashboard' : 'view-dashboard-outline';
          else if (route.name === ROUTES.MAP_TAB) iconName = focused ? 'map-marker' : 'map-marker-outline';
          else if (route.name === ROUTES.ITEMS_TAB) iconName = focused ? 'bag-personal' : 'bag-personal-outline';
          else if (route.name === ROUTES.SETTINGS_TAB) iconName = focused ? 'cog' : 'cog-outline';

          return <Icon name={iconName} size={size} color={color} />;
        },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.textMuted,
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopWidth: 1,
          borderTopColor: colors.border,
          height: Platform.OS === 'ios' ? 88 : 68,
          paddingBottom: Platform.OS === 'ios' ? 28 : 12,
          paddingTop: 12,
          elevation: 8,
          shadowOpacity: 0.1,
          shadowRadius: 10,
        },
        tabBarLabelStyle: {
          fontSize: 12,
          fontWeight: '600',
        },
      })}
    >
      <Tab.Screen 
         name={ROUTES.DASHBOARD_TAB} 
         component={DashboardScreen} 
         options={{ title: 'Home' }}
      />
      <Tab.Screen 
         name={ROUTES.MAP_TAB} 
         component={MapNavigator} 
         options={{ title: 'Map' }}
      />
      <Tab.Screen 
         name={ROUTES.ITEMS_TAB} 
         component={ItemsNavigator} 
         options={{ title: 'Items' }}
      />
      <Tab.Screen 
         name={ROUTES.SETTINGS_TAB} 
         component={SettingsNavigator} 
         options={{ title: 'Settings' }}
      />
    </Tab.Navigator>
  );
};
