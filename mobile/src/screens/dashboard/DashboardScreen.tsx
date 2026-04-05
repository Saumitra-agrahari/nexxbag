import React from 'react';
import { View, Text, StyleSheet, ScrollView, RefreshControl, TouchableOpacity } from 'react-native';
import { useAuthStore } from '../../store/auth.store';
import { useDeviceStore } from '../../store/device.store';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';
import { spacing, borderRadius } from '../../constants/spacing';
import { LockWidget } from '../../components/LockWidget';
import { ItemsSummaryWidget } from '../../components/ItemsSummaryWidget';
import { MiniMapWidget } from '../../components/MiniMapWidget';
import { RecentActivityWidget } from '../../components/RecentActivityWidget';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

export const DashboardScreen = () => {
  const { user } = useAuthStore();
  const { device } = useDeviceStore();
  
  const isOnline = device?.isOnline || false;

  const onRefresh = () => {
    // In a real app, this would dispatch a query invalidation to refetch all dashboard data
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <View>
          <View style={styles.statusRow}>
            <Text style={styles.deviceName}>
               {device?.deviceName || 'Smart Bag-Pack'}
            </Text>
            <View style={styles.statusBadge}>
              <View style={[styles.statusDot, { backgroundColor: isOnline ? colors.success : colors.textMuted }]} />
              <Text style={styles.statusText}>{isOnline ? 'Online' : 'Offline'}</Text>
            </View>
          </View>
          <Text style={styles.greeting}>Good morning, {user?.fullName?.split(' ')[0] || 'User'} 👋</Text>
        </View>
        <TouchableOpacity style={styles.profileButton}>
           <Icon name="account-circle" size={40} color={colors.primary} />
        </TouchableOpacity>
      </View>

      <ScrollView 
        contentContainerStyle={styles.scrollContent}
        refreshControl={<RefreshControl refreshing={false} onRefresh={onRefresh} />}
      >
        <LockWidget />
        
        <View style={styles.row}>
          <ItemsSummaryWidget style={styles.halfWidth} />
          {/* Alerts summary widget could go here per wireframe, or stats block */}
          <View style={[styles.statsCard, styles.halfWidth]}>
             <Text style={styles.statsTitle}>Alerts</Text>
             <Text style={styles.statsValue}>1 <Text style={{fontSize: 16}}>⚠️</Text></Text>
          </View>
        </View>
        
        <ItemsSummaryWidget variant="list" />
        
        <MiniMapWidget />
        
        <RecentActivityWidget />
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.xxl, // account for safe area in real app
    paddingBottom: spacing.lg,
    backgroundColor: colors.surface,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing.xs,
  },
  deviceName: {
    fontSize: typography.fontSize.body,
    fontWeight: 'bold',
    color: colors.textNeutral,
    marginRight: spacing.sm,
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: borderRadius.full,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: 4,
  },
  statusText: {
    fontSize: typography.fontSize.caption,
    color: colors.textMuted,
    fontWeight: '600',
  },
  greeting: {
    fontSize: typography.fontSize.heading,
    fontWeight: 'normal',
    color: colors.textMuted,
  },
  profileButton: {
    // optional styling
  },
  scrollContent: {
    padding: spacing.lg,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  halfWidth: {
    width: '48%',
  },
  statsCard: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
    elevation: 2,
  },
  statsTitle: {
    fontSize: typography.fontSize.body,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  statsValue: {
    fontSize: typography.fontSize.title,
    fontWeight: 'bold',
    color: colors.textNeutral,
  },
});
