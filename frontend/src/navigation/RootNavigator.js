import React from 'react';
import { Platform, Pressable, Text, View } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNavigationContainerRef } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { CalendarClock, CalendarDays, CreditCard, Home, LayoutGrid } from 'lucide-react-native';
import { useApp } from '../context/AppContext';
import { getAuthToken } from '../services/api';
import { colors } from '../theme';
import { SplashScreen, LoginScreen, ForgotPasswordScreen } from '../screens/AuthScreens';
import DashboardScreen from '../screens/DashboardScreen';
import { AddBookingScreen, BookingDetailsScreen, BookingsScreen } from '../screens/BookingScreens';
import { BlockSlotScreen, CalendarScreen, SlotsScreen } from '../screens/SlotScreens';
import { PaymentDetailsScreen, PaymentsScreen } from '../screens/PaymentScreens';
import { CustomerDetailsScreen, CustomersScreen, PassDetailsScreen } from '../screens/CustomerScreens';
import {
  MoreScreen,
  NotificationsScreen,
  ProfileScreen,
  ReportsScreen,
  SettingsScreen,
} from '../screens/MoreScreens';

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();

export const navigationRef = createNavigationContainerRef();

let pendingBookingNavId = null;
const handledNotificationTapKeys = new Set();

export function hasPendingBookingNavigation() {
  return Boolean(pendingBookingNavId);
}

export function flushPendingBookingNavigation() {
  if (!pendingBookingNavId || !navigationRef.isReady()) return;
  if (!getAuthToken()) {
    pendingBookingNavId = null;
    return;
  }
  const currentRoute = navigationRef.getCurrentRoute();
  if (currentRoute?.name === 'Splash' || currentRoute?.name === 'Login') {
    return;
  }
  const targetId = pendingBookingNavId;
  pendingBookingNavId = null;
  if (currentRoute?.name === 'BookingDetails' && currentRoute?.params?.id === targetId) {
    return;
  }
  navigationRef.navigate('BookingDetails', { id: targetId });
}

export function navigateToBookingDetails(bookingId, dedupeKey = null) {
  const cleanId = String(bookingId || '').trim();
  if (!cleanId) return false;
  if (dedupeKey) {
    if (handledNotificationTapKeys.has(dedupeKey)) return false;
    handledNotificationTapKeys.add(dedupeKey);
  }
  if (!getAuthToken()) {
    return false;
  }
  if (!navigationRef.isReady()) {
    pendingBookingNavId = cleanId;
    return true;
  }
  const currentRoute = navigationRef.getCurrentRoute();
  if (currentRoute?.name === 'Splash') {
    pendingBookingNavId = cleanId;
    return true;
  }
  if (currentRoute?.name === 'Login') {
    return false;
  }
  if (currentRoute?.name === 'BookingDetails' && currentRoute?.params?.id === cleanId) {
    return false;
  }
  navigationRef.navigate('BookingDetails', { id: cleanId });
  return true;
}

function CustomTabBar({ state, descriptors, navigation, unreadCount, bottomPad }) {
  const icons = {
    Home,
    Bookings: CalendarDays,
    Slots: CalendarClock,
    Payments: CreditCard,
    More: LayoutGrid,
  };

  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        backgroundColor: colors.white,
        borderTopWidth: 1,
        borderTopColor: colors.border,
        paddingHorizontal: 10,
        paddingTop: 7,
        paddingBottom: bottomPad,
        gap: 4,
        ...Platform.select({
          ios: {
            shadowColor: colors.navy,
            shadowOpacity: 0.06,
            shadowRadius: 10,
            shadowOffset: { width: 0, height: -4 },
          },
          android: { elevation: 8 },
          default: {},
        }),
      }}
    >
      {state.routes.map((route, index) => {
        const { options } = descriptors[route.key];
        const label =
          options.tabBarLabel !== undefined
            ? options.tabBarLabel
            : options.title !== undefined
              ? options.title
              : route.name;
        const focused = state.index === index;
        const Icon = icons[route.name] || Home;
        const tint = focused ? colors.white : colors.muted;

        const onPress = () => {
          const event = navigation.emit({
            type: 'tabPress',
            target: route.key,
            canPreventDefault: true,
          });
          if (!focused && !event.defaultPrevented) {
            navigation.navigate(route.name);
          }
        };

        return (
          <Pressable
            key={route.key}
            accessibilityRole="button"
            accessibilityState={focused ? { selected: true } : {}}
            onPress={onPress}
            style={({ pressed }) => [
              {
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                paddingVertical: 8,
                paddingHorizontal: 4,
                borderRadius: 14,
                backgroundColor: focused ? colors.red : 'transparent',
                opacity: pressed ? 0.85 : 1,
              },
            ]}
          >
            <View style={{ alignItems: 'center', justifyContent: 'center' }}>
              <Icon size={20} color={tint} strokeWidth={focused ? 2.4 : 2} />
              {route.name === 'More' && unreadCount > 0 ? (
                <View
                  style={{
                    position: 'absolute',
                    top: -2,
                    right: -6,
                    width: 7,
                    height: 7,
                    borderRadius: 4,
                    backgroundColor: focused ? colors.white : colors.red,
                  }}
                />
              ) : null}
            </View>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.76}
              maxFontSizeMultiplier={1.12}
              style={{
                color: tint,
                fontSize: 10.5,
                fontWeight: focused ? '800' : '600',
                marginTop: 3,
              }}
            >
              {label}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}

function Tabs() {
  const insets = useSafeAreaInsets();
  const { notifications } = useApp();
  const unreadCount = notifications.filter((n) => !n.read).length;
  const bottomPad = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{ headerShown: false }}
      tabBar={(props) => (
        <CustomTabBar {...props} unreadCount={unreadCount} bottomPad={bottomPad} />
      )}
    >
      <Tab.Screen name="Home" component={DashboardScreen} />
      <Tab.Screen name="Bookings" component={BookingsScreen} />
      <Tab.Screen name="Slots" component={SlotsScreen} />
      <Tab.Screen name="Payments" component={PaymentsScreen} />
      <Tab.Screen name="More" component={MoreScreen} />
    </Tab.Navigator>
  );
}

export default function RootNavigator() {
  return (
    <Stack.Navigator screenOptions={{ headerShown: false, animation: 'slide_from_right' }}>
      <Stack.Screen name="Splash" component={SplashScreen} />
      <Stack.Screen name="Login" component={LoginScreen} />
      <Stack.Screen name="ForgotPassword" component={ForgotPasswordScreen} />
      <Stack.Screen name="Main" component={Tabs} options={{ animation: 'fade' }} />
      <Stack.Screen name="BookingDetails" component={BookingDetailsScreen} />
      <Stack.Screen name="AddBooking" component={AddBookingScreen} />
      <Stack.Screen name="Calendar" component={CalendarScreen} />
      <Stack.Screen name="BlockSlot" component={BlockSlotScreen} />
      <Stack.Screen name="PaymentDetails" component={PaymentDetailsScreen} />
      <Stack.Screen name="Customers" component={CustomersScreen} />
      <Stack.Screen name="CustomerDetails" component={CustomerDetailsScreen} />
      <Stack.Screen name="PassDetails" component={PassDetailsScreen} />
      <Stack.Screen name="Notifications" component={NotificationsScreen} />
      <Stack.Screen name="Reports" component={ReportsScreen} />
      <Stack.Screen name="Profile" component={ProfileScreen} />
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}
