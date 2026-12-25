import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';
import * as Notifications from 'expo-notifications';
import {
  BASE_TIME_SLOTS,
  DEFAULT_ADMIN_PROFILE,
  DEFAULT_COURT_SETTINGS,
  doTimeSlotsOverlap,
  formatHourRange,
  getCoveredSlotTimes,
  parseTimeRangeHours,
} from '../data/mockData';
import {
  api,
  getAuthToken,
  initAuthToken,
  setApiBaseUrlOverride,
  setAuthToken,
} from '../services/api';
import {
  getOfflineCredentials,
  isRemoteToken,
  loadOfflineState,
  saveOfflineState,
  updateOfflineAdminPhone,
} from '../services/localStore';
import {
  extractNotificationPayload,
  handlePushTokenRefresh,
  registerAuthenticatedDeviceForPush,
  unregisterDeviceOnLogout,
} from '../services/pushNotifications';
import { navigateToBookingDetails } from '../navigation/navRef';
import { normalizeDateKey, toDateKey } from '../utils/dates';

function addDaysToDateKey(dateKey, days) {
  const [y, m, d] = String(dateKey).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  dt.setDate(dt.getDate() + days);
  return toDateKey(0, dt);
}

function diffDateDays(fromKey, toKey) {
  const [y1, m1, d1] = String(fromKey).split('-').map(Number);
  const [y2, m2, d2] = String(toKey).split('-').map(Number);
  if (!y1 || !y2) return 0;
  return Math.round((Date.UTC(y2, m2 - 1, d2) - Date.UTC(y1, m1 - 1, d1)) / 86400000);
}

const AppContext = createContext(null);

export function AppProvider({ children }) {
  const [bookings, setBookings] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [blockedByDate, setBlockedByDate] = useState({});
  const [notifications, setNotifications] = useState([]);
  const [memberships, setMemberships] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [adminProfile, setAdminProfile] = useState(DEFAULT_ADMIN_PROFILE);
  const [courtSettings, setCourtSettings] = useState(DEFAULT_COURT_SETTINGS);
  const [notificationPrefs, setNotificationPrefsState] = useState({
    bookingAlerts: true,
    paymentAlerts: true,
    cancellationAlerts: true,
    dailyReport: false,
  });
  const [backendConnected, setBackendConnected] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [pendingSync, setPendingSync] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState(null);
  const [serverUrl, setServerUrl] = useState('');
  const [deletedBlocks, setDeletedBlocks] = useState([]);
  const [deletedMembershipIds, setDeletedMembershipIds] = useState([]);
  const [deletedExpenseIds, setDeletedExpenseIds] = useState([]);
  const [foregroundAlert, setForegroundAlert] = useState(null);

  const [activities, setActivities] = useState([]);
  const hydratedRef = useRef(false);
  const bannerTimerRef = useRef(null);
  const syncTimerRef = useRef(null);
  const syncInFlightRef = useRef(false);
  const latestStateRef = useRef({});

  latestStateRef.current = {
    bookings,
    customers,
    blockedByDate,
    notifications,
    activities,
    memberships,
    expenses,
    adminProfile,
    courtSettings,
    notificationPrefs,
    pendingSync,
    lastSyncedAt,
    serverUrl,
    deletedBlocks,
    deletedMembershipIds,
    deletedExpenseIds,
  };

  const syncWithBackend = useCallback(async ({ silent = false } = {}) => {
    if (syncInFlightRef.current) return { ok: false, busy: true };
    syncInFlightRef.current = true;
    if (!silent) setSyncing(true);

    try {
      let token = getAuthToken();
      if (!isRemoteToken(token)) {
        const creds = await getOfflineCredentials();
        const loginRes = await api.login(creds.username || creds.phone, creds.password);
        if (loginRes?.token) {
          setAuthToken(loginRes.token);
          token = loginRes.token;
        }
      }

      const snap = latestStateRef.current;
      const needsPush =
        Boolean(snap.pendingSync) ||
        snap.deletedBlocks.length > 0 ||
        snap.deletedMembershipIds.length > 0 ||
        snap.deletedExpenseIds.length > 0;

      const syncBody = {
        hasLocalEdits: Boolean(snap.pendingSync),
        adminProfile: snap.adminProfile,
        bookings: snap.bookings,
        customers: snap.customers,
        blockedByDate: snap.blockedByDate,
        memberships: snap.memberships,
        expenses: snap.expenses,
        notifications: snap.notifications,
        activities: snap.activities,
        courtSettings: snap.courtSettings,
        notificationPrefs: snap.notificationPrefs,
        deletedBlocks: snap.deletedBlocks,
        deletedMembershipIds: snap.deletedMembershipIds,
        deletedExpenseIds: snap.deletedExpenseIds,
      };

      const fetchServerState = () => (needsPush ? api.sync(syncBody) : api.bootstrap());

      let res;
      try {
        res = await fetchServerState();
      } catch (err) {
        if (err?.status === 401) {
          const creds = await getOfflineCredentials();
          const loginRes = await api.login(creds.username || creds.phone, creds.password);
          if (loginRes?.token) {
            setAuthToken(loginRes.token);
            res = await fetchServerState();
          }
        } else {
          throw err;
        }
      }

      if (res) {
        if (Array.isArray(res.bookings)) setBookings(res.bookings);
        if (Array.isArray(res.customers)) setCustomers(res.customers);
        if (res.blockedByDate) setBlockedByDate(res.blockedByDate);
        if (Array.isArray(res.notifications)) setNotifications(res.notifications);
        if (Array.isArray(res.activities)) setActivities(res.activities);
        if (Array.isArray(res.memberships)) setMemberships(res.memberships);
        if (Array.isArray(res.expenses)) setExpenses(res.expenses);
        if (res.adminProfile) setAdminProfile(res.adminProfile);
        if (res.courtSettings) setCourtSettings(res.courtSettings);
        if (res.notificationPrefs) setNotificationPrefsState(res.notificationPrefs);
      }

      const stamp = new Date().toLocaleTimeString('en-IN', {
        hour: '2-digit',
        minute: '2-digit',
      });
      setPendingSync(false);
      setDeletedBlocks([]);
      setDeletedMembershipIds([]);
      setDeletedExpenseIds([]);
      setLastSyncedAt(stamp);
      setBackendConnected(true);
      return { ok: true, syncedAt: stamp };
    } catch (err) {
      setBackendConnected(false);
      return {
        ok: false,
        offline: true,
        error: err?.message || 'Cloud server unreachable. Data is saved safely on phone.',
      };
    } finally {
      syncInFlightRef.current = false;
      if (!silent) setSyncing(false);
    }
  }, []);

  const scheduleAutoSync = useCallback(() => {
    setPendingSync(true);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    syncTimerRef.current = setTimeout(() => {
      syncWithBackend({ silent: true });
    }, 350);
  }, [syncWithBackend]);

  const hydrateFromBackend = useCallback(async () => {
    const result = await syncWithBackend({ silent: true });
    return Boolean(result?.ok);
  }, [syncWithBackend]);

  useEffect(() => {
    let mounted = true;
    (async () => {
      const saved = await loadOfflineState();
      if (mounted && saved) {
        setBookings(saved.bookings);
        setCustomers(saved.customers);
        setBlockedByDate(saved.blockedByDate);
        setNotifications(saved.notifications);
        setActivities(saved.activities);
        setMemberships(saved.memberships);
        setExpenses(saved.expenses);
        setAdminProfile(saved.adminProfile);
        setCourtSettings(saved.courtSettings);
        setNotificationPrefsState(saved.notificationPrefs);
        setPendingSync(Boolean(saved.pendingSync));
        setLastSyncedAt(saved.lastSyncedAt || null);
        const savedServer = String(saved.serverUrl || '').trim();
        const isStaleLanUrl = /^(https?:\/\/)?(192\.168\.|10\.|127\.0\.0\.1|localhost)/i.test(savedServer);
        const effectiveSavedServer = isStaleLanUrl ? '' : savedServer;
        setServerUrl(effectiveSavedServer);
        setDeletedBlocks(saved.deletedBlocks || []);
        setDeletedMembershipIds(saved.deletedMembershipIds || []);
        setDeletedExpenseIds(saved.deletedExpenseIds || []);
        if (effectiveSavedServer) {
          setApiBaseUrlOverride(effectiveSavedServer);
        }
      }
      hydratedRef.current = true;
      const token = await initAuthToken();
      if (mounted) setAuthReady(true);
      if (token) {
        syncWithBackend({ silent: true });
        if (isRemoteToken(token)) {
          registerAuthenticatedDeviceForPush().catch(() => {});
        }
      }
    })();
    return () => {
      mounted = false;
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [syncWithBackend]);

  const dismissForegroundAlert = useCallback(() => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setForegroundAlert(null);
  }, []);

  const showForegroundAlert = useCallback((payload) => {
    if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    setForegroundAlert(payload);
    bannerTimerRef.current = setTimeout(() => {
      setForegroundAlert(null);
    }, 6500);
  }, []);

  const registerPushDevice = useCallback(async () => {
    return registerAuthenticatedDeviceForPush();
  }, []);

  const logoutAdmin = useCallback(async () => {
    if (syncTimerRef.current) {
      clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    dismissForegroundAlert();
    await unregisterDeviceOnLogout();
    setAuthToken('');
  }, [dismissForegroundAlert]);

  const refreshBookingById = useCallback(async (bookingId) => {
    const cleanId = String(bookingId || '').trim();
    if (!cleanId || !isRemoteToken(getAuthToken())) return null;
    try {
      const res = await api.getBookingById(cleanId);
      if (res?.booking) {
        setBookings((current) => {
          const exists = current.some((b) => b.id === res.booking.id);
          if (exists) {
            return current.map((b) => (b.id === res.booking.id ? res.booking : b));
          }
          return [res.booking, ...current];
        });
        return res.booking;
      }
    } catch {
      // ignore fetch error; caller falls back to existing list or bootstrap
    }
    return null;
  }, []);

  useEffect(() => {
    if (Platform.OS === 'web') return undefined;

    const tokenSub = Notifications.addPushTokenListener((event) => {
      if (event?.data) {
        handlePushTokenRefresh(event.data);
      }
    });

    const receivedSub = Notifications.addNotificationReceivedListener((notification) => {
      if (!getAuthToken()) return;
      const payload = extractNotificationPayload(notification);
      showForegroundAlert(payload);
      syncWithBackend({ silent: true });
      if (payload.bookingId) {
        refreshBookingById(payload.bookingId);
      }
    });

    const responseSub = Notifications.addNotificationResponseReceivedListener((response) => {
      if (!getAuthToken()) return;
      const payload = extractNotificationPayload(response);
      syncWithBackend({ silent: true });
      if (payload.bookingId) {
        refreshBookingById(payload.bookingId);
        navigateToBookingDetails(payload.bookingId, `tap:${payload.notificationId}`);
      }
    });

    return () => {
      tokenSub?.remove?.();
      receivedSub?.remove?.();
      responseSub?.remove?.();
    };
  }, [refreshBookingById, showForegroundAlert, syncWithBackend]);

  useEffect(() => {
    if (Platform.OS === 'web' || !authReady || !getAuthToken()) return;
    let active = true;
    Notifications.getLastNotificationResponseAsync()
      .then((response) => {
        if (!active || !response) return;
        const payload = extractNotificationPayload(response);
        if (payload.bookingId) {
          syncWithBackend({ silent: true });
          refreshBookingById(payload.bookingId);
          navigateToBookingDetails(payload.bookingId, `cold:${payload.notificationId}`);
        }
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, [authReady, refreshBookingById, syncWithBackend]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active' && hydratedRef.current && getAuthToken()) {
        syncWithBackend({ silent: true });
      }
    });
    return () => sub?.remove?.();
  }, [syncWithBackend]);

  useEffect(() => {
    if (!authReady) return undefined;
    const poll = setInterval(() => {
      if (AppState.currentState === 'active' && hydratedRef.current && getAuthToken()) {
        syncWithBackend({ silent: true });
      }
    }, 20000);
    return () => clearInterval(poll);
  }, [authReady, syncWithBackend]);

  useEffect(() => {
    if (!hydratedRef.current) return;
    saveOfflineState({
      bookings,
      customers,
      blockedByDate,
      notifications,
      activities,
      memberships,
      expenses,
      adminProfile,
      courtSettings,
      notificationPrefs,
      pendingSync,
      lastSyncedAt,
      serverUrl,
      deletedBlocks,
      deletedMembershipIds,
      deletedExpenseIds,
    });
  }, [
    bookings,
    customers,
    blockedByDate,
    notifications,
    activities,
    memberships,
    expenses,
    adminProfile,
    courtSettings,
    notificationPrefs,
    pendingSync,
    lastSyncedAt,
    serverUrl,
    deletedBlocks,
    deletedMembershipIds,
    deletedExpenseIds,
  ]);

  const pushActivity = useCallback((title, detail, tone = 'primary') => {
    setActivities((prev) => [
      { id: `A-${Date.now()}`, title, detail, time: 'Just now', tone },
      ...prev.slice(0, 14),
    ]);
  }, []);

  const pushNotification = useCallback((title, body, type = 'booking', bookingId = null) => {
    setNotifications((prev) => [
      {
        id: `N-${Date.now()}`,
        title,
        body,
        time: 'Just now',
        read: false,
        type,
        bookingId,
      },
      ...prev,
    ]);
  }, []);

  const getSlotsForDate = useCallback(
    (dateInput) => {
      const now = new Date();
      const todayKey = toDateKey(0, now);
      const currentHour = now.getHours();
      const dateKey = normalizeDateKey(dateInput || todayKey);
      const dateBlocks = blockedByDate[dateKey] || {};
      return BASE_TIME_SLOTS.map((base) => {
        const activeBooking = bookings.find(
          (b) => b.date === dateKey && b.status !== 'Cancelled' && doTimeSlotsOverlap(b.time, base.time),
        );
        const blockReason = dateBlocks[base.time];
        const activePass = memberships.find(
          (m) =>
            m.status === 'Active' &&
            m.startDate <= dateKey &&
            m.endDate >= dateKey &&
            doTimeSlotsOverlap(m.timeSlot, base.time),
        );
        const isPast = dateKey < todayKey || (dateKey === todayKey && base.hour <= currentHour);

        let status = 'Available';
        let effectiveBlockReason = blockReason || '';
        if (activeBooking) {
          status = 'Booked';
        } else if (blockReason) {
          status = 'Blocked';
        } else if (activePass) {
          status = 'Blocked';
          effectiveBlockReason = `Monthly Pass · ${activePass.customer}`;
        } else if (isPast) {
          status = 'Passed';
        }

        return {
          ...base,
          id: `${dateKey}__${base.time}`,
          date: dateKey,
          court: 'Court 1',
          status,
          isPast,
          booking: activeBooking || null,
          membership: !activeBooking && !blockReason ? activePass || null : null,
          blockReason: effectiveBlockReason,
        };
      });
    },
    [bookings, blockedByDate, memberships],
  );

  const addBatchBookings = useCallback(
    async (data) => {
      const targetDates = (
        Array.isArray(data.dates) && data.dates.length
          ? data.dates
          : [data.date || toDateKey(0)]
      ).map(normalizeDateKey);
      const parsedRange = parseTimeRangeHours(data.time);
      const durationHours = Math.max(
        1,
        Math.min(6, Number(data.durationHours || parsedRange?.durationHours || 1) || 1),
      );
      const timeSlot = parsedRange
        ? formatHourRange(parsedRange.startHour, durationHours)
        : data.time;
      const coveredTimes = getCoveredSlotTimes(timeSlot, durationHours);
      const cleanPhone = data.phone.trim();
      const cleanName = data.customer.trim();
      const baseFee = Number(
        data.courtFee ?? data.amount ?? (courtSettings.pricePerHour || 300) * durationHours,
      );
      const cleanAddons = Array.isArray(data.addons) ? data.addons.filter((a) => Number(a.qty) > 0) : [];
      const addonsTotal = cleanAddons.reduce((s, a) => s + Number(a.qty) * Number(a.price), 0);
      const amount = baseFee + addonsTotal;
      const isPaid = data.payment === 'Paid';

      // Online-First for Multi-Staff: attempt direct MySQL booking in 1 fast round-trip
      try {
        if (!isRemoteToken(getAuthToken())) {
          const creds = await getOfflineCredentials();
          const loginRes = await api.login(creds.username || creds.phone, creds.password);
          if (loginRes?.token) setAuthToken(loginRes.token);
        }
        const bookingPayload = {
          customer: cleanName,
          phone: cleanPhone,
          dates: targetDates,
          time: timeSlot,
          durationHours,
          source: data.source || 'Manual',
          payment: isPaid ? 'Paid' : 'Unpaid',
          method: data.method || 'Cash',
          courtFee: baseFee,
          addons: cleanAddons,
          amount,
        };
        let res;
        try {
          res = await api.createBookings(bookingPayload);
        } catch (innerErr) {
          if (innerErr?.status === 401) {
            const creds = await getOfflineCredentials();
            const loginRes = await api.login(creds.username || creds.phone, creds.password);
            if (loginRes?.token) {
              setAuthToken(loginRes.token);
              res = await api.createBookings(bookingPayload);
            } else {
              throw innerErr;
            }
          } else {
            throw innerErr;
          }
        }
        if (Array.isArray(res?.createdBookings) && res.createdBookings.length) {
          setBookings((current) => {
            const existingIds = new Set(current.map((b) => b.id));
            const fresh = res.createdBookings.filter((b) => !existingIds.has(b.id));
            return [...fresh, ...current];
          });
        }
        setBackendConnected(true);
        setPendingSync(false);
        setLastSyncedAt(
          new Date().toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }),
        );
        // Refresh full server stats cleanly in background without blocking the UI transition
        syncWithBackend({ silent: true });
        return res;
      } catch (err) {
        if (err?.status && err.status < 500) {
          if (err.status === 409) {
            syncWithBackend({ silent: true });
          }
          return { error: err.message, skippedDates: err.data?.skippedDates };
        }
        // Server unreachable -> fall through seamlessly to offline local creation
      }

      const createdBookings = [];
      const skippedDates = [];
      const offlineStamp = Date.now().toString().slice(-6);

      targetDates.forEach((dateKey) => {
        const duplicate = bookings.some(
          (b) => b.date === dateKey && b.status !== 'Cancelled' && doTimeSlotsOverlap(b.time, timeSlot),
        );
        const checkSlots = coveredTimes.length ? coveredTimes : [timeSlot];
        const isBlocked = checkSlots.some((slotStr) => Boolean(blockedByDate[dateKey]?.[slotStr]));
        const isMonthlyReserved = memberships.some(
          (m) =>
            m.status === 'Active' &&
            m.startDate <= dateKey &&
            m.endDate >= dateKey &&
            doTimeSlotsOverlap(m.timeSlot, timeSlot),
        );

        if (duplicate) {
          skippedDates.push({ date: dateKey, reason: 'Already booked' });
          return;
        }
        if (isBlocked || isMonthlyReserved) {
          skippedDates.push({
            date: dateKey,
            reason: isMonthlyReserved ? 'Monthly pass reserved' : 'Slot blocked',
          });
          return;
        }

        const newId = `JSK-OFF-${offlineStamp}${createdBookings.length + 1}`;
        createdBookings.push({
          id: newId,
          customer: cleanName,
          phone: cleanPhone,
          date: dateKey,
          time: timeSlot,
          durationHours,
          court: 'Court 1',
          status: 'Confirmed',
          source: data.source || 'WhatsApp',
          courtFee: baseFee,
          addons: cleanAddons,
          addonsTotal,
          amount,
          payment: isPaid ? 'Paid' : 'Unpaid',
          method: data.method || 'Cash',
          createdAt: 'Just now',
          paidAt: isPaid ? 'Just now' : undefined,
        });
      });

      if (createdBookings.length === 0) {
        return { error: 'Selected date & slot is already booked or blocked.', skippedDates };
      }

      setBookings((current) => [...createdBookings.slice().reverse(), ...current]);

      const phoneDigits = cleanPhone.replace(/\D/g, '');
      const totalPaidDelta = isPaid ? amount * createdBookings.length : 0;
      setCustomers((current) => {
        const existingIdx = current.findIndex((c) => c.phone.replace(/\D/g, '') === phoneDigits);
        if (existingIdx >= 0) {
          return current.map((c, idx) => {
            if (idx !== existingIdx) return c;
            const nextCount = Number(c.bookings || 0) + createdBookings.length;
            const nextSpent = Number(c.spent || 0) + totalPaidDelta;
            const nextTier = nextCount >= 20 ? 'VIP' : nextCount >= 5 ? 'Regular' : c.tier || 'New';
            return {
              ...c,
              name: cleanName || c.name,
              bookings: nextCount,
              spent: nextSpent,
              lastVisit: createdBookings[0].date,
              favoriteSlot: timeSlot,
              tier: nextTier,
            };
          });
        }
        let maxCust = 208;
        current.forEach((c) => {
          const n = Number(String(c.id).replace(/\D/g, ''));
          if (!Number.isNaN(n) && n > maxCust) maxCust = n;
        });
        const nextCount = createdBookings.length;
        return [
          {
            id: `C-${maxCust + 1}`,
            name: cleanName,
            phone: cleanPhone,
            bookings: nextCount,
            spent: totalPaidDelta,
            lastVisit: createdBookings[0].date,
            favoriteSlot: timeSlot,
            tier: nextCount >= 5 ? 'Regular' : 'New',
          },
          ...current,
        ];
      });

      const first = createdBookings[0];
      pushActivity('New booking', `${cleanName} · ${first.date}, ${timeSlot}`, 'primary');
      if (notificationPrefs.bookingAlerts) {
        pushNotification('New booking', `${cleanName} booked ${first.date}, ${timeSlot}.`, 'booking', first.id);
      }
      scheduleAutoSync();
      return { booking: first, createdBookings, skippedDates };
    },
    [
      bookings,
      blockedByDate,
      memberships,
      courtSettings.pricePerHour,
      notificationPrefs.bookingAlerts,
      syncWithBackend,
      scheduleAutoSync,
      pushActivity,
      pushNotification,
    ],
  );

  const addBooking = useCallback(
    (data) => addBatchBookings({ ...data, dates: [data.date || toDateKey(0)] }),
    [addBatchBookings],
  );

  const updateBooking = useCallback((id, updates) => {
    setBookings((current) =>
      current.map((item) => (item.id === id ? { ...item, ...updates } : item)),
    );
  }, []);

  const updateBookingAddons = useCallback(
    async (id, addons = []) => {
      const cleanAddons = addons.filter((a) => Number(a.qty) > 0);
      const addonsTotal = cleanAddons.reduce((s, a) => s + Number(a.qty) * Number(a.price), 0);
      const targetBooking = bookings.find((item) => item.id === id);
      const nextAmount = Number(targetBooking?.courtFee ?? targetBooking?.amount ?? 0) + addonsTotal;
      if (targetBooking && targetBooking.payment === 'Paid') {
        const spentDelta = nextAmount - Number(targetBooking.amount || 0);
        if (spentDelta !== 0) {
          const digits = targetBooking.phone.replace(/\D/g, '');
          setCustomers((current) =>
            current.map((c) =>
              c.phone.replace(/\D/g, '') === digits
                ? { ...c, spent: Math.max(0, Number(c.spent || 0) + spentDelta) }
                : c,
            ),
          );
        }
      }
      setBookings((current) =>
        current.map((item) =>
          item.id === id
            ? {
                ...item,
                addons: cleanAddons,
                addonsTotal,
                amount: Number(item.courtFee ?? item.amount) + addonsTotal,
              }
            : item,
        ),
      );
      scheduleAutoSync();
      return { updated: true };
    },
    [bookings, scheduleAutoSync],
  );

  const confirmBooking = useCallback(
    (id) => {
      const target = bookings.find((b) => b.id === id);
      if (!target || target.status === 'Confirmed') return;
      updateBooking(id, { status: 'Confirmed' });
      pushActivity('Booking confirmed', `${target.customer} · ${target.id}`, 'success');
      if (notificationPrefs.bookingAlerts) {
        pushNotification(
          'Booking confirmed',
          `${target.id} (${target.customer} · ${target.time}) is now Confirmed.`,
          'booking',
          id,
        );
      }
      scheduleAutoSync();
    },
    [bookings, updateBooking, notificationPrefs.bookingAlerts, pushActivity, pushNotification, scheduleAutoSync],
  );

  const verifyWebsitePayment = useCallback(
    (id) => {
      const target = bookings.find((b) => b.id === id);
      if (!target) return;
      const wasPaid = target.payment === 'Paid';
      const nextAmount = Number(target.amount || 0);
      updateBooking(id, {
        status: 'Confirmed',
        payment: 'Paid',
        method: 'Online / QR',
        paymentNote: target.paymentNote
          ? `${target.paymentNote} · Verified by Admin`
          : 'UPI QR payment verified by Admin',
        paidAt: target.paidAt || 'Just now',
      });
      if (!wasPaid && nextAmount > 0) {
        const normalized = target.phone.replace(/\D/g, '');
        setCustomers((current) =>
          current.map((c) =>
            c.phone.replace(/\D/g, '') === normalized
              ? { ...c, spent: Math.max(0, Number(c.spent || 0) + nextAmount) }
              : c,
          ),
        );
      }
      pushActivity('UPI payment verified', `₹${nextAmount} · ${target.customer} (${target.id})`, 'success');
      if (notificationPrefs.paymentAlerts || notificationPrefs.bookingAlerts) {
        pushNotification(
          'Payment verified & Confirmed',
          `₹${nextAmount} Online / QR verified for ${target.customer} (${target.id}).`,
          'payment',
          id,
        );
      }
      scheduleAutoSync();
    },
    [
      bookings,
      updateBooking,
      notificationPrefs.paymentAlerts,
      notificationPrefs.bookingAlerts,
      pushActivity,
      pushNotification,
      scheduleAutoSync,
    ],
  );

  const cancelBooking = useCallback(
    (id) => {
      const target = bookings.find((b) => b.id === id);
      if (!target || target.status === 'Cancelled') return;
      updateBooking(id, { status: 'Cancelled' });
      pushActivity('Booking cancelled', `${target.customer} · ${target.id}`, 'danger');
      if (notificationPrefs.cancellationAlerts) {
        pushNotification(
          'Booking cancelled',
          `${target.id} (${target.customer} · ${target.time}) was cancelled. Slot is now open.`,
          'cancellation',
          id,
        );
      }
      scheduleAutoSync();
    },
    [bookings, updateBooking, notificationPrefs.cancellationAlerts, pushActivity, pushNotification, scheduleAutoSync],
  );

  const updatePayment = useCallback(
    (id, { payment, method, amount, note }) => {
      const target = bookings.find((b) => b.id === id);
      if (!target) return;
      const wasPaid = target.payment === 'Paid';
      const nowPaid = payment === 'Paid';
      const nextAmount = amount !== undefined ? Math.max(0, Number(amount) || target.amount) : target.amount;
      const prevPaidAmount = wasPaid ? target.amount : 0;
      const nextPaidAmount = nowPaid ? nextAmount : 0;
      const delta = nextPaidAmount - prevPaidAmount;

      updateBooking(id, {
        payment,
        method,
        amount: nextAmount,
        paymentNote: note !== undefined ? note : target.paymentNote,
        paidAt: nowPaid ? 'Just now' : undefined,
      });

      if (delta !== 0) {
        const normalized = target.phone.replace(/\D/g, '');
        setCustomers((current) =>
          current.map((c) =>
            c.phone.replace(/\D/g, '') === normalized
              ? { ...c, spent: Math.max(0, c.spent + delta) }
              : c,
          ),
        );
      }

      pushActivity(
        nowPaid ? `${method} payment collected` : 'Payment marked unpaid',
        `₹${nextAmount} · ${target.customer} (${target.id})`,
        nowPaid ? 'success' : 'warning',
      );
      if (notificationPrefs.paymentAlerts) {
        pushNotification(
          nowPaid ? 'Payment updated to Paid' : 'Payment marked Unpaid',
          `₹${nextAmount} (${method}) for ${target.customer} (${target.id}).`,
          'payment',
          id,
        );
      }

      scheduleAutoSync();
    },
    [bookings, updateBooking, notificationPrefs.paymentAlerts, pushActivity, pushNotification, scheduleAutoSync],
  );

  const blockSlot = useCallback(
    (dateInput, time, reason = 'Court maintenance') => {
      const dateKey = normalizeDateKey(dateInput);
      const hasBooking = bookings.some(
        (b) => b.date === dateKey && b.status !== 'Cancelled' && doTimeSlotsOverlap(b.time, time),
      );
      if (hasBooking) return false;
      const cleanReason = reason.trim() || 'Court maintenance';
      setBlockedByDate((current) => ({
        ...current,
        [dateKey]: {
          ...(current[dateKey] || {}),
          [time]: cleanReason,
        },
      }));
      setDeletedBlocks((prev) => prev.filter((item) => !(item.date === dateKey && item.time === time)));
      pushActivity('Slot blocked', `${dateKey} · ${time} (${cleanReason})`, 'warning');
      scheduleAutoSync();
      return true;
    },
    [bookings, pushActivity, scheduleAutoSync],
  );

  const unblockSlot = useCallback(
    (dateInput, time) => {
      const dateKey = normalizeDateKey(dateInput);
      setBlockedByDate((current) => {
        const nextDateMap = { ...(current[dateKey] || {}) };
        delete nextDateMap[time];
        return { ...current, [dateKey]: nextDateMap };
      });
      setDeletedBlocks((prev) => [...prev, { date: dateKey, time }]);
      pushActivity('Slot unblocked', `${dateKey} · ${time} is open for booking`, 'success');
      scheduleAutoSync();
    },
    [pushActivity, scheduleAutoSync],
  );

  const blockSlotsBulk = useCallback(
    async (dateInput, times = [], reason = 'Court Maintenance') => {
      const dateKey = normalizeDateKey(dateInput);
      const cleanReason = reason.trim() || 'Court Maintenance';
      const validTimes = times.filter(
        (t) =>
          !bookings.some(
            (b) => b.date === dateKey && b.status !== 'Cancelled' && doTimeSlotsOverlap(b.time, t),
          ),
      );
      if (!validTimes.length) {
        return { error: 'All selected slots already have active bookings.' };
      }

      setBlockedByDate((current) => {
        const nextDateMap = { ...(current[dateKey] || {}) };
        validTimes.forEach((t) => {
          nextDateMap[t] = cleanReason;
        });
        return { ...current, [dateKey]: nextDateMap };
      });
      setDeletedBlocks((prev) =>
        prev.filter((item) => !(item.date === dateKey && validTimes.includes(item.time))),
      );
      scheduleAutoSync();
      return { blocked: validTimes, date: dateKey, reason: cleanReason };
    },
    [bookings, scheduleAutoSync],
  );

  const unblockSlotsBulk = useCallback(
    async (dateInput, times = []) => {
      const dateKey = normalizeDateKey(dateInput);
      const validTimes = times.filter(Boolean);
      if (!validTimes.length) return { error: 'Select at least one blocked slot.' };

      setBlockedByDate((current) => {
        const nextDateMap = { ...(current[dateKey] || {}) };
        validTimes.forEach((t) => delete nextDateMap[t]);
        return { ...current, [dateKey]: nextDateMap };
      });
      setDeletedBlocks((prev) => [
        ...prev,
        ...validTimes.map((t) => ({ date: dateKey, time: t })),
      ]);
      scheduleAutoSync();
      return { unblocked: validTimes, date: dateKey };
    },
    [scheduleAutoSync],
  );

  const createMembership = useCallback(
    async (payload) => {
      const cleanName = String(payload.customer || '').trim();
      const cleanPhone = String(payload.phone || '').trim();
      const digits = cleanPhone.replace(/\D/g, '');
      if (!cleanName || digits.length < 10 || !payload.timeSlot) {
        return { error: 'Player name, 10-digit mobile number, and slot time are required.' };
      }

      const startKey = normalizeDateKey(payload.startDate || toDateKey(0));
      const days = Math.max(1, Number(payload.durationDays || 30));
      const endKey = payload.endDate
        ? normalizeDateKey(payload.endDate)
        : addDaysToDateKey(startKey, days);
      const fee = Math.max(0, Number(payload.monthlyFee || 2500));

      // Online-First: create directly in MySQL so slots immediately block across Website & Admin Apps
      try {
        if (!isRemoteToken(getAuthToken())) {
          const creds = await getOfflineCredentials();
          const loginRes = await api.login(creds.username || creds.phone, creds.password);
          if (loginRes?.token) setAuthToken(loginRes.token);
        }
        const res = await api.createMembership({
          customer: cleanName,
          phone: cleanPhone,
          timeSlot: payload.timeSlot,
          planName: String(payload.planName || 'Monthly Pass').trim(),
          monthlyFee: fee,
          startDate: startKey,
          endDate: endKey,
          durationDays: days,
          payment: payload.payment === 'Unpaid' ? 'Unpaid' : 'Paid',
          method: payload.method === 'Cash' ? 'Cash' : 'Online / QR',
        });
        if (res?.membership) {
          setMemberships((current) => {
            const exists = current.some((m) => m.id === res.membership.id);
            return exists
              ? current.map((m) => (m.id === res.membership.id ? res.membership : m))
              : [res.membership, ...current];
          });
          setPendingSync(false);
          syncWithBackend({ silent: true });
          return { membership: res.membership };
        }
      } catch (err) {
        if (err?.status && err.status < 500) {
          return { error: err.message };
        }
      }

      // Offline conflict guard + local creation
      const passConflict = memberships.find(
        (m) =>
          m.status === 'Active' &&
          m.startDate <= endKey &&
          m.endDate >= startKey &&
          doTimeSlotsOverlap(m.timeSlot, payload.timeSlot),
      );
      if (passConflict) {
        return {
          error: `${payload.timeSlot} already has an active Monthly Pass (${passConflict.customer}: ${passConflict.startDate} to ${passConflict.endDate}).`,
        };
      }

      let maxNum = 102;
      memberships.forEach((m) => {
        const n = Number(String(m.id).replace(/\D/g, ''));
        if (!Number.isNaN(n) && n > maxNum) maxNum = n;
      });
      const newPass = {
        id: `MEM-${maxNum + 1}`,
        customer: cleanName,
        phone: cleanPhone,
        timeSlot: payload.timeSlot,
        planName: String(payload.planName || 'Monthly Pass').trim(),
        monthlyFee: fee,
        startDate: startKey,
        endDate: endKey,
        daysRemaining: diffDateDays(toDateKey(0), endKey),
        status: 'Active',
        payment: payload.payment === 'Unpaid' ? 'Unpaid' : 'Paid',
        method: payload.method === 'Cash' ? 'Cash' : 'Online / QR',
      };
      setMemberships((current) => [newPass, ...current]);
      pushActivity('Monthly pass added', `${cleanName} · ${payload.timeSlot} (₹${fee})`, 'success');
      scheduleAutoSync();
      return { membership: newPass };
    },
    [memberships, scheduleAutoSync, pushActivity, syncWithBackend],
  );

  const renewMembership = useCallback(
    async (id, payload = {}) => {
      const target = memberships.find((m) => m.id === id);
      if (!target) return { error: 'Membership not found.' };
      try {
        if (isRemoteToken(getAuthToken())) {
          const res = await api.renewMembership(id, {
            durationDays: Number(payload.durationDays || 30),
            payment: payload.payment === 'Unpaid' ? 'Unpaid' : 'Paid',
            method: payload.method === 'Cash' ? 'Cash' : 'Online / QR',
          });
          if (res?.membership) {
            setMemberships((current) => current.map((m) => (m.id === id ? res.membership : m)));
            setPendingSync(false);
            syncWithBackend({ silent: true });
            return { membership: res.membership };
          }
        }
      } catch (err) {
        if (err?.status && err.status < 500) {
          return { error: err.message };
        }
      }
      const todayKey = toDateKey(0);
      const baseDate = target.endDate >= todayKey ? target.endDate : todayKey;
      const nextEnd = addDaysToDateKey(baseDate, Math.max(1, Number(payload.durationDays || 30)));
      const updatedPass = {
        ...target,
        endDate: nextEnd,
        daysRemaining: diffDateDays(todayKey, nextEnd),
        status: 'Active',
        payment: payload.payment === 'Unpaid' ? 'Unpaid' : 'Paid',
        method: payload.method === 'Cash' ? 'Cash' : 'Online / QR',
      };
      setMemberships((current) => current.map((m) => (m.id === id ? updatedPass : m)));
      pushActivity('Membership renewed', `${target.customer} · Valid till ${nextEnd}`, 'success');
      scheduleAutoSync();
      return { membership: updatedPass };
    },
    [memberships, scheduleAutoSync, pushActivity, syncWithBackend],
  );

  const updateMembershipStatus = useCallback(
    async (id, payload = {}) => {
      setMemberships((current) =>
        current.map((m) =>
          m.id === id
            ? {
                ...m,
                status: payload.status || m.status,
                payment: payload.payment || m.payment,
                method: payload.method || m.method,
              }
            : m,
        ),
      );
      scheduleAutoSync();
      return { updated: true };
    },
    [scheduleAutoSync],
  );

  const deleteMembership = useCallback(
    async (id) => {
      setMemberships((current) => current.filter((m) => m.id !== id));
      try {
        if (isRemoteToken(getAuthToken())) {
          await api.deleteMembership(id);
          setPendingSync(false);
          syncWithBackend({ silent: true });
          return { deleted: true };
        }
      } catch (err) {
        if (err?.status && err.status < 500) {
          return { error: err.message };
        }
      }
      setDeletedMembershipIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      scheduleAutoSync();
      return { deleted: true };
    },
    [scheduleAutoSync, syncWithBackend],
  );

  const createExpense = useCallback(
    async (payload = {}) => {
      const cleanTitle = String(payload.title || '').trim();
      const parsedAmount = Number(payload.amount);
      if (!cleanTitle || Number.isNaN(parsedAmount) || parsedAmount <= 0) {
        return { error: 'Expense title and a valid positive amount are required.' };
      }

      const newExpense = {
        id: `EXP-${Date.now()}`,
        title: cleanTitle,
        category: String(payload.category || 'Other').trim() || 'Other',
        amount: Math.round(parsedAmount),
        date: normalizeDateKey(payload.date || toDateKey(0)),
        note: String(payload.note || '').trim(),
      };
      setExpenses((current) => [newExpense, ...current]);
      pushActivity('Expense logged', `${cleanTitle} · ₹${newExpense.amount}`, 'warning');
      scheduleAutoSync();
      return { expense: newExpense };
    },
    [scheduleAutoSync, pushActivity],
  );

  const deleteExpense = useCallback(
    async (id) => {
      setExpenses((current) => current.filter((e) => e.id !== id));
      setDeletedExpenseIds((prev) => (prev.includes(id) ? prev : [...prev, id]));
      scheduleAutoSync();
      return { deleted: true };
    },
    [scheduleAutoSync],
  );

  const markNotification = useCallback(
    (id) => {
      setNotifications((current) =>
        current.map((item) => (item.id === id ? { ...item, read: true } : item)),
      );
      if (isRemoteToken(getAuthToken())) {
        api.markNotificationRead(id).catch(() => {});
      }
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const markAllNotifications = useCallback(() => {
    setNotifications((current) => current.map((item) => ({ ...item, read: true })));
    if (isRemoteToken(getAuthToken())) {
      api.markAllNotificationsRead().catch(() => {});
    }
    scheduleAutoSync();
  }, [scheduleAutoSync]);

  const updateAdminProfile = useCallback(
    async (updates = {}) => {
      const current = latestStateRef.current.adminProfile || DEFAULT_ADMIN_PROFILE;
      const nextName = String(updates.name ?? current.name ?? '').trim() || current.name;
      const nextPhone = String(updates.phone ?? current.phone ?? '').trim();
      const computeIni = (full) =>
        full
          .split(' ')
          .filter(Boolean)
          .slice(0, 2)
          .map((p) => p[0].toUpperCase())
          .join('');

      if (isRemoteToken(getAuthToken())) {
        try {
          const res = await api.updateProfile({ name: nextName, phone: nextPhone });
          if (res?.admin) {
            setAdminProfile((prev) => ({
              ...prev,
              ...res.admin,
              initials: res.admin.initials || computeIni(res.admin.name || nextName) || prev.initials,
            }));
            if (res.admin.phone) {
              updateOfflineAdminPhone(res.admin.phone);
            }
            setPendingSync(false);
            return { admin: res.admin };
          }
        } catch (err) {
          if (err?.status && err.status < 500) {
            return { error: err.message };
          }
        }
      }

      const initials = computeIni(nextName) || current.initials;
      const nextLocal = {
        ...current,
        ...updates,
        name: nextName,
        phone: nextPhone,
        initials,
      };
      setAdminProfile(nextLocal);
      if (nextPhone) {
        updateOfflineAdminPhone(nextPhone);
      }
      scheduleAutoSync();
      return { admin: nextLocal };
    },
    [scheduleAutoSync],
  );

  const updateCourtSettings = useCallback(
    (updates) => {
      setCourtSettings((current) => ({
        ...current,
        ...updates,
        pricePerHour: Number(updates.pricePerHour ?? current.pricePerHour) || 300,
      }));
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const setNotificationPrefs = useCallback(
    (updater) => {
      setNotificationPrefsState((prev) =>
        typeof updater === 'function' ? updater(prev) : updater,
      );
      scheduleAutoSync();
    },
    [scheduleAutoSync],
  );

  const updateServerUrl = useCallback(
    (nextUrl) => {
      const clean = String(nextUrl || '').trim();
      setServerUrl(clean);
      setApiBaseUrlOverride(clean);
    },
    [],
  );

  const value = useMemo(
    () => ({
      bookings,
      customers,
      blockedByDate,
      notifications,
      activities,
      memberships,
      expenses,
      adminProfile,
      courtSettings,
      notificationPrefs,
      backendConnected,
      pendingSync,
      syncing,
      lastSyncedAt,
      serverUrl,
      authReady,
      foregroundAlert,
      dismissForegroundAlert,
      registerPushDevice,
      logoutAdmin,
      refreshBookingById,
      syncWithBackend,
      updateServerUrl,
      hydrateFromBackend,
      setNotificationPrefs,
      getSlotsForDate,
      addBooking,
      addBatchBookings,
      updateBooking,
      updateBookingAddons,
      confirmBooking,
      verifyWebsitePayment,
      cancelBooking,
      updatePayment,
      blockSlot,
      unblockSlot,
      blockSlotsBulk,
      unblockSlotsBulk,
      createMembership,
      renewMembership,
      updateMembershipStatus,
      deleteMembership,
      createExpense,
      deleteExpense,
      markNotification,
      markAllNotifications,
      updateAdminProfile,
      updateCourtSettings,
    }),
    [
      bookings,
      customers,
      blockedByDate,
      notifications,
      activities,
      memberships,
      expenses,
      adminProfile,
      courtSettings,
      notificationPrefs,
      backendConnected,
      pendingSync,
      syncing,
      lastSyncedAt,
      serverUrl,
      authReady,
      foregroundAlert,
      dismissForegroundAlert,
      registerPushDevice,
      logoutAdmin,
      refreshBookingById,
      syncWithBackend,
      updateServerUrl,
      hydrateFromBackend,
      setNotificationPrefs,
      getSlotsForDate,
      addBooking,
      addBatchBookings,
      updateBooking,
      updateBookingAddons,
      confirmBooking,
      verifyWebsitePayment,
      cancelBooking,
      updatePayment,
      blockSlot,
      unblockSlot,
      blockSlotsBulk,
      unblockSlotsBulk,
      createMembership,
      renewMembership,
      updateMembershipStatus,
      deleteMembership,
      createExpense,
      deleteExpense,
      markNotification,
      markAllNotifications,
      updateAdminProfile,
      updateCourtSettings,
    ],
  );

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
}

export const useApp = () => useContext(AppContext);
