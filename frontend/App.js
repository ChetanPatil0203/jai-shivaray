import React from 'react';
import { Platform, Pressable, StyleSheet, Text, View } from 'react-native';
import { DefaultTheme, NavigationContainer } from '@react-navigation/native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { BellRing, ChevronRight, X } from 'lucide-react-native';
import { AppProvider, useApp } from './src/context/AppContext';
import RootNavigator from './src/navigation/RootNavigator';
import {
  flushPendingBookingNavigation,
  navigateToBookingDetails,
  navigationRef,
} from './src/navigation/navRef';
import { colors } from './src/theme';

function ForegroundNotificationBanner() {
  const insets = useSafeAreaInsets();
  const { foregroundAlert, dismissForegroundAlert, markNotification, notifications } = useApp();

  if (!foregroundAlert) return null;

  const handleOpen = () => {
    const targetId = foregroundAlert.bookingId;
    if (targetId) {
      const matched = notifications.find((n) => n.bookingId === targetId && !n.read);
      if (matched) markNotification(matched.id);
      navigateToBookingDetails(targetId);
    }
    dismissForegroundAlert();
  };

  return (
    <View
      pointerEvents="box-none"
      style={[
        styles.bannerHost,
        { top: Math.max(insets.top + 8, 16) },
      ]}
    >
      <Pressable
        onPress={handleOpen}
        style={({ pressed }) => [styles.bannerCard, pressed && { opacity: 0.94 }]}
      >
        <View style={styles.bannerIconBox}>
          <BellRing size={19} color="#FFFFFF" strokeWidth={2.4} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={styles.bannerTitle} numberOfLines={1}>
            {foregroundAlert.title || '🏸 New Booking Received!'}
          </Text>
          <Text style={styles.bannerBody} numberOfLines={2}>
            {foregroundAlert.body || 'Tap to view booking details'}
          </Text>
        </View>
        {foregroundAlert.bookingId ? (
          <View style={styles.bannerViewPill}>
            <Text style={styles.bannerViewText}>View</Text>
            <ChevronRight size={13} color="#FFFFFF" />
          </View>
        ) : null}
        <Pressable
          onPress={dismissForegroundAlert}
          hitSlop={10}
          style={styles.bannerCloseBtn}
          accessibilityLabel="Dismiss notification banner"
        >
          <X size={16} color="rgba(255,255,255,0.75)" />
        </Pressable>
      </Pressable>
    </View>
  );
}

function AppShell() {
  return (
    <View style={{ flex: 1 }}>
      <NavigationContainer
        ref={navigationRef}
        onReady={flushPendingBookingNavigation}
        onStateChange={flushPendingBookingNavigation}
        theme={{
          ...DefaultTheme,
          fonts: {
            regular: { fontFamily: 'System', fontWeight: '400' },
            medium: { fontFamily: 'System', fontWeight: '500' },
            bold: { fontFamily: 'System', fontWeight: '600' },
            heavy: { fontFamily: 'System', fontWeight: '700' },
          },
          colors: {
            ...DefaultTheme.colors,
            primary: colors.red,
            background: colors.background,
            card: colors.white,
            text: colors.navy,
            border: colors.border,
            notification: colors.red,
          },
        }}
      >
        <StatusBar style="light" backgroundColor={colors.navyDeep} />
        <RootNavigator />
      </NavigationContainer>
      <ForegroundNotificationBanner />
    </View>
  );
}

export default function App() {
  return (
    <SafeAreaProvider>
      <AppProvider>
        <AppShell />
      </AppProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  bannerHost: {
    position: 'absolute',
    left: 14,
    right: 14,
    zIndex: 9999,
    alignItems: 'center',
  },
  bannerCard: {
    width: '100%',
    maxWidth: 540,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    backgroundColor: '#101D3A',
    borderWidth: 1.5,
    borderColor: '#E7192D',
    borderRadius: 16,
    paddingHorizontal: 12,
    paddingVertical: 11,
    ...Platform.select({
      ios: {
        shadowColor: '#071329',
        shadowOpacity: 0.28,
        shadowRadius: 14,
        shadowOffset: { width: 0, height: 6 },
      },
      android: { elevation: 10 },
      default: {},
    }),
  },
  bannerIconBox: {
    width: 38,
    height: 38,
    borderRadius: 12,
    backgroundColor: '#E7192D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  bannerTitle: {
    color: '#FFFFFF',
    fontSize: 13.5,
    fontWeight: '900',
  },
  bannerBody: {
    color: '#DCE6FA',
    fontSize: 11.5,
    fontWeight: '600',
    marginTop: 2,
    lineHeight: 16,
  },
  bannerViewPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 2,
    backgroundColor: '#FF9F1C',
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 99,
  },
  bannerViewText: {
    color: '#FFFFFF',
    fontSize: 11,
    fontWeight: '900',
  },
  bannerCloseBtn: {
    padding: 4,
  },
});
