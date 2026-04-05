import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { useGpsStore } from '../store/gps.store';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import MapView, { Marker, PROVIDER_GOOGLE } from 'react-native-maps';
import { MapStackParamList } from '../types/navigation.types';
import { ROUTES } from '../constants/routes';
import { colors } from '../constants/colors';
import { typography } from '../constants/typography';
import { spacing, borderRadius } from '../constants/spacing';
import { formatDistanceToNow } from 'date-fns';

export const MiniMapWidget = () => {
  const { currentLocation } = useGpsStore();
  const navigation = useNavigation<any>();

  // Use a fallback location if GPS data is not available yet (e.g. center of the city)
  const mapRegion = {
    latitude: currentLocation?.latitude || 37.78825,
    longitude: currentLocation?.longitude || -122.4324,
    latitudeDelta: 0.005,
    longitudeDelta: 0.005,
  };

  const lastUpdated = currentLocation?.recordedAt 
    ? `${formatDistanceToNow(new Date(currentLocation.recordedAt))} ago`
    : 'Unknown time';

  return (
    <View style={styles.container}>
      <Text style={styles.title}>📍 Bag Location</Text>
      
      <TouchableOpacity 
         style={styles.mapContainer} 
         onPress={() => navigation.navigate('MapTab', { screen: ROUTES.LIVE_MAP })}
         activeOpacity={0.9}
      >
        <MapView
          provider={PROVIDER_GOOGLE}
          style={styles.map}
          initialRegion={mapRegion}
          region={mapRegion}
          scrollEnabled={false}
          zoomEnabled={false}
          pitchEnabled={false}
          rotateEnabled={false}
        >
          {currentLocation && (
            <Marker
              coordinate={{
                latitude: currentLocation.latitude,
                longitude: currentLocation.longitude,
              }}
              // Optionally use custom icon
            />
          )}
        </MapView>
        <View style={styles.mapOverlay} />
      </TouchableOpacity>
      
      <Text style={styles.footerText}>
        Lat: {mapRegion.latitude.toFixed(4)}, Lng: {mapRegion.longitude.toFixed(4)} • {lastUpdated}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  title: {
    fontSize: typography.fontSize.body,
    fontWeight: 'bold',
    color: colors.textNeutral,
    marginBottom: spacing.md,
  },
  mapContainer: {
    height: 150,
    borderRadius: borderRadius.sm,
    overflow: 'hidden',
    marginBottom: spacing.sm,
  },
  map: {
    ...StyleSheet.absoluteFillObject,
  },
  mapOverlay: {
    // Invisibly block touches so tap falls through to parent touchable
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'transparent',
  },
  footerText: {
    fontSize: typography.fontSize.caption,
    color: colors.textMuted,
  },
});
