import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useMutation } from '@tanstack/react-query';
import { webSocketService } from '../../services/websocket.service';
import { rfidApi } from '../../api/rfid.api';
import { ItemsStackParamList } from '../../types/navigation.types';
import { colors } from '../../constants/colors';
import { typography } from '../../constants/typography';
import { spacing, borderRadius } from '../../constants/spacing';
import Icon from 'react-native-vector-icons/MaterialCommunityIcons';
import Toast from 'react-native-toast-message';

type NavigationProp = NativeStackNavigationProp<ItemsStackParamList, 'RegisterTag'>;

export const RegisterTagScreen = () => {
  const navigation = useNavigation<NavigationProp>();
  const [step, setStep] = useState(1);
  const [scannedEpc, setScannedEpc] = useState<string | null>(null);

  useEffect(() => {
    // Listen for incoming unassigned tags over WS for registration
    const unsub = webSocketService.subscribe('rfid.tags_updated', (payload) => {
       if (step === 2 && payload.readings) {
          // In a real flow, you might look for readings that aren't already registered.
          // Assuming the backend sends all raw current readings and frontend filters
          // For demo, we just pick the first reading array item
          if (payload.readings.length > 0) {
             setScannedEpc(payload.readings[0].epc);
             setStep(3); // Move to success/confirm
          }
       }
    });

    return () => unsub();
  }, [step]);

  const registerMutation = useMutation({
    mutationFn: () => rfidApi.registerTag({ epc: scannedEpc!, alias: 'New Item' }),
    onSuccess: (data) => {
       Toast.show({ type: 'success', text1: 'Tag Registered' });
       // Instead of navigating back, maybe go to edit screen so they can name it
       navigation.replace('EditItem', { tagId: data.data.tag.id });
    },
    onError: () => Toast.show({ type: 'error', text1: 'Registration failed' }),
  });

  const handleStartScan = () => {
     setStep(2);
     // Trigger API to enter pairing mode if needed by hardware
  };

  const renderStep = () => {
     switch (step) {
        case 1:
           return (
              <View style={styles.centerBox}>
                 <Icon name="tag-plus" size={80} color={colors.primary} style={styles.icon} />
                 <Text style={styles.title}>Register a New Item</Text>
                 <Text style={styles.subtitle}>
                    Hold an RFID tag near the bottom pocket of your bag.
                 </Text>
                 <TouchableOpacity style={styles.primaryButton} onPress={handleStartScan}>
                    <Text style={styles.primaryButtonText}>Start Scanning</Text>
                 </TouchableOpacity>
              </View>
           );
        case 2:
           return (
              <View style={styles.centerBox}>
                 <ActivityIndicator size="large" color={colors.primary} style={styles.loader} />
                 <Text style={styles.title}>Scanning...</Text>
                 <Text style={styles.subtitle}>
                    Keep the tag near the bag.
                 </Text>
                 <TouchableOpacity style={styles.cancelButton} onPress={() => setStep(1)}>
                    <Text style={styles.cancelButtonText}>Cancel</Text>
                 </TouchableOpacity>
              </View>
           );
        case 3:
           return (
              <View style={styles.centerBox}>
                 <Icon name="check-circle" size={80} color={colors.success} style={styles.icon} />
                 <Text style={styles.title}>Tag Detected!</Text>
                 <Text style={styles.subtitle}>EPC: {scannedEpc}</Text>
                 <TouchableOpacity 
                    style={[styles.primaryButton, registerMutation.isPending && {opacity: 0.7}]} 
                    onPress={() => registerMutation.mutate()}
                    disabled={registerMutation.isPending}
                 >
                    <Text style={styles.primaryButtonText}>
                       {registerMutation.isPending ? 'Saving...' : 'Continue to Name'}
                    </Text>
                 </TouchableOpacity>
              </View>
           );
     }
  };

  return (
    <View style={styles.container}>
       <View style={styles.header}>
          <TouchableOpacity onPress={() => navigation.goBack()} style={styles.closeBtn}>
             <Icon name="arrow-left" size={24} color={colors.textNeutral} />
          </TouchableOpacity>
          <Text style={styles.headerTitle}>Add Item</Text>
          <View style={{width: 24}} /> 
       </View>
       {renderStep()}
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
    padding: spacing.xl,
    paddingTop: spacing.xxl, // Handle SafeArea
  },
  headerTitle: {
    fontSize: typography.fontSize.heading,
    fontWeight: 'bold',
    color: colors.textNeutral,
  },
  closeBtn: {},
  centerBox: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: spacing.xl,
  },
  icon: {
    marginBottom: spacing.xl,
  },
  loader: {
     marginBottom: spacing.xl,
     transform: [{scale: 1.5}]
  },
  title: {
    fontSize: typography.fontSize.title,
    fontWeight: 'bold',
    color: colors.textNeutral,
    marginBottom: spacing.sm,
    textAlign: 'center',
  },
  subtitle: {
    fontSize: typography.fontSize.body,
    color: colors.textMuted,
    textAlign: 'center',
    marginBottom: spacing.xxl,
  },
  primaryButton: {
     backgroundColor: colors.primary,
     height: 50,
     borderRadius: borderRadius.full,
     justifyContent: 'center',
     alignItems: 'center',
     paddingHorizontal: spacing.xxl,
  },
  primaryButtonText: {
     color: colors.surface,
     fontSize: typography.fontSize.body,
     fontWeight: 'bold',
  },
  cancelButton: {
     marginTop: spacing.xl,
     padding: spacing.md,
  },
  cancelButtonText: {
     color: colors.danger,
     fontSize: typography.fontSize.body,
     fontWeight: '600',
  },
});
