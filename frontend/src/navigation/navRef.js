import { createNavigationContainerRef } from '@react-navigation/native';
import { getAuthToken } from '../services/api';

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
