import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors } from '../constants/colors';
import { typography } from '../constants/typography';
import { spacing, borderRadius } from '../constants/spacing';
import { formatDistanceToNow } from 'date-fns';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';

// In a real app, this would be fetched from the API and stored in a Zustand store.
// Using mock data here for the UI layout.
const mockActivityInfo = [
  { id: '1', type: 'LOCK', title: 'Bag locked', time: new Date(Date.now() - 2 * 60000) }, // 2m ago
  { id: '2', type: 'MISSING', title: 'Wallet removed', time: new Date(Date.now() - 5 * 60000) }, // 5m ago
  { id: '3', type: 'LOCATION', title: 'Location updated', time: new Date(Date.now() - 8 * 60000) }, // 8m ago
];

export const RecentActivityWidget = () => {
  const getIconForType = (type: string) => {
    switch (type) {
      case 'LOCK': return <Icon name="lock" size={16} color={colors.textNeutral} />;
      case 'MISSING': return <Text style={styles.emojiIcon}>⚠️</Text>;
      case 'LOCATION': return <Icon name="map-marker" size={16} color={colors.textNeutral} />;
      default: return <Icon name="information" size={16} color={colors.textNeutral} />;
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Recent Activity</Text>
      <View style={styles.divider} />
      
      {mockActivityInfo.map((activity) => (
        <View key={activity.id} style={styles.activityRow}>
          <View style={styles.activityLeft}>
            <View style={styles.iconContainer}>
              {getIconForType(activity.type)}
            </View>
            <Text style={styles.activityTitle}>{activity.title}</Text>
          </View>
          <Text style={styles.activityTime}>
            {formatDistanceToNow(activity.time, { addSuffix: true })}
          </Text>
        </View>
      ))}

      <TouchableOpacity style={styles.viewFullLogButton}>
         <Text style={styles.viewFullLogText}>View full log <Icon name="arrow-right" size={14}/></Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderRadius: borderRadius.md,
    padding: spacing.lg,
    marginBottom: spacing.xxl, // extra padding for bottom scroll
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
  divider: {
    height: 1,
    backgroundColor: colors.border,
    marginBottom: spacing.md,
  },
  activityRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.md,
  },
  activityLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconContainer: {
    width: 24,
    alignItems: 'center',
    marginRight: spacing.sm,
  },
  emojiIcon: {
    fontSize: 14,
  },
  activityTitle: {
    fontSize: typography.fontSize.body,
    color: colors.textNeutral,
  },
  activityTime: {
    fontSize: typography.fontSize.caption,
    color: colors.textMuted,
  },
  viewFullLogButton: {
    marginTop: spacing.sm,
  },
  viewFullLogText: {
    fontSize: typography.fontSize.bodySmall,
    color: colors.textNeutral,
    fontWeight: '600',
  },
});
