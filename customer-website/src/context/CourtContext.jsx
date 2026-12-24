import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { getCustomerSession, publicApi, setCustomerSession } from '../services/api';

const DEFAULT_COURT_INFO = {
  courtName: 'Jai Shivaray Kelivanam Badminton Court',
  shortName: 'Jai Shivaray Kelivanam',
  courtCount: 1,
  courtLabel: 'Court 1 · Wooden Pro Surface',
  openingTime: '5:00 AM',
  closingTime: '11:00 PM',
  slotDuration: '1 Hour',
  pricePerHour: 300,
  address: 'Service Road, beside Jain Mandir and behind Gujral Petrol Pump, Dadawadi, Jalgaon',
  contactPhone: '8956320427',
  upiId: 'Getepay.jjtsblqr1088776@axisbank',
  paymentMode: 'Online UPI QR (Screenshot Verification Required)',
};

const CourtContext = createContext(null);

export function CourtProvider({ children }) {
  const [courtInfo, setCourtInfo] = useState(DEFAULT_COURT_INFO);
  const [infoLoaded, setInfoLoaded] = useState(false);
  const [selectedSlot, setSelectedSlot] = useState(null);
  const [lastConfirmedBooking, setLastConfirmedBooking] = useState(null);
  const [customerSession, setCustomerSessionState] = useState(() => getCustomerSession());

  const refreshCourtInfo = useCallback(async () => {
    try {
      const data = await publicApi.getInfo();
      if (data?.courtName) {
        setCourtInfo((prev) => ({ ...prev, ...data }));
      }
    } catch {
      // keep safe court rule defaults if backend is waking up
    } finally {
      setInfoLoaded(true);
    }
  }, []);

  useEffect(() => {
    refreshCourtInfo();
  }, [refreshCourtInfo]);

  const updateCustomerAuth = useCallback((token, phone, name = '', email = '') => {
    setCustomerSession(token, phone, name, email);
    setCustomerSessionState(
      token ? { token, phone, name, email } : { token: '', phone: '', name: '', email: '' },
    );
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomerSession('', '', '', '');
    setCustomerSessionState({ token: '', phone: '', name: '', email: '' });
  }, []);

  const value = useMemo(
    () => ({
      courtInfo,
      infoLoaded,
      refreshCourtInfo,
      selectedSlot,
      setSelectedSlot,
      lastConfirmedBooking,
      setLastConfirmedBooking,
      customerSession,
      updateCustomerAuth,
      logoutCustomer,
    }),
    [
      courtInfo,
      infoLoaded,
      refreshCourtInfo,
      selectedSlot,
      lastConfirmedBooking,
      customerSession,
      updateCustomerAuth,
      logoutCustomer,
    ],
  );

  return <CourtContext.Provider value={value}>{children}</CourtContext.Provider>;
}

export const useCourt = () => useContext(CourtContext);
