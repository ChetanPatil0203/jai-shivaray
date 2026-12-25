import React, { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Animated,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  LockKeyhole,
  ShieldCheck,
  UserRound,
} from 'lucide-react-native';
import { SafeImage, ToastBanner } from '../components/ui';
import {
  BottomWaves,
  CardTopWave,
  HeroShuttleBadge,
  HeroSmashRight,
  MiniShuttleMark,
  SmashArtwork,
  SubtlePatternOverlay,
} from '../components/SplashArtwork';
import { useApp } from '../context/AppContext';
import { api, getAuthToken, setAuthToken } from '../services/api';
import { getOrCreateDeviceId } from '../services/pushNotifications';
import { hasPendingBookingNavigation } from '../navigation/navRef';
import {
  LOCAL_OFFLINE_TOKEN,
  requestOfflineOtp,
  resetOfflinePassword,
  verifyOfflineLogin,
} from '../services/localStore';
import { colors } from '../theme';

export function SplashScreen({ navigation }) {
  const { width, height } = useWindowDimensions();
  const { authReady } = useApp();
  const fadeAnim = useRef(new Animated.Value(0)).current;
  const scaleAnim = useRef(new Animated.Value(0.9)).current;
  const slideAnim = useRef(new Animated.Value(18)).current;

  useEffect(() => {
    api.health().catch(() => {});
  }, []);

  useEffect(() => {
    const useNative = Platform.OS !== 'web';
    Animated.parallel([
      Animated.timing(fadeAnim, { toValue: 1, duration: 600, useNativeDriver: useNative }),
      Animated.spring(scaleAnim, { toValue: 1, friction: 6, useNativeDriver: useNative }),
      Animated.timing(slideAnim, { toValue: 0, duration: 600, useNativeDriver: useNative }),
    ]).start();
  }, [fadeAnim, scaleAnim, slideAnim]);

  useEffect(() => {
    if (!authReady) return;
    const targetRoute = getAuthToken() ? 'Main' : 'Login';
    const delay = targetRoute === 'Main' && hasPendingBookingNavigation() ? 50 : 2000;
    const timer = setTimeout(() => navigation.replace(targetRoute), delay);
    return () => clearTimeout(timer);
  }, [authReady, navigation]);

  const artWidth = Math.min(width * 0.72, height * 0.27, 295);
  const artHeight = Math.round(artWidth * (230 / 300));
  const topSpace = Math.max(Math.round(height * 0.05), 24);

  return (
    <Pressable
      style={styles.splash}
      onPress={() => navigation.replace(getAuthToken() ? 'Main' : 'Login')}
    >
      <SafeImage
        source={require('../assets/splash-stadium-navy.jpg')}
        fallbackColor="#071A3D"
        style={[styles.splashBgImage, { width, height }]}
        resizeMode="cover"
      />
      <View style={styles.splashTint}>
        <SubtlePatternOverlay width={width} height={height} />

        <SafeAreaView style={styles.splashSafe} edges={['top', 'bottom']}>
          <Animated.View
            style={[
              styles.splashBrandBlock,
              {
                marginTop: topSpace,
                opacity: fadeAnim,
                transform: [{ scale: scaleAnim }, { translateY: slideAnim }],
              },
            ]}
          >
            <SmashArtwork width={artWidth} height={artHeight} />

            <Text
              style={styles.brandPrimary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.76}
              maxFontSizeMultiplier={1.15}
            >
              Jai Shivaray
            </Text>
            <Text
              style={styles.brandSecondary}
              numberOfLines={1}
              adjustsFontSizeToFit
              minimumFontScale={0.76}
              maxFontSizeMultiplier={1.15}
            >
              Kelivanam
            </Text>

            <View style={styles.courtRow}>
              <View style={styles.saffronSideLine} />
              <View style={styles.courtBanner}>
                <Text
                  style={styles.courtBannerText}
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  minimumFontScale={0.8}
                  maxFontSizeMultiplier={1.15}
                >
                  Badminton Court
                </Text>
              </View>
              <View style={styles.saffronSideLine} />
            </View>
          </Animated.View>
        </SafeAreaView>

        <BottomWaves width={width} />
      </View>
    </Pressable>
  );
}

function AuthInputField({
  label,
  icon: Icon,
  value,
  onChangeText,
  placeholder,
  keyboardType,
  maxLength,
  secureTextEntry,
  rightElement,
  hasError,
}) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.fieldGroup}>
      {label ? <Text style={styles.fieldLabel}>{label}</Text> : null}
      <View
        style={[
          styles.fieldInputWrap,
          focused && styles.fieldInputFocused,
          hasError && styles.fieldInputError,
        ]}
      >
        {Icon ? (
          <Icon
            size={18}
            color={focused ? '#FF7A00' : '#1E293B'}
            strokeWidth={2.2}
          />
        ) : null}
        <TextInput
          value={value}
          onChangeText={onChangeText}
          placeholder={placeholder}
          placeholderTextColor="#94A3B8"
          keyboardType={keyboardType}
          maxLength={maxLength}
          secureTextEntry={secureTextEntry}
          style={styles.fieldInputText}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
        />
        {rightElement}
      </View>
    </View>
  );
}

function SaffronArrowButton({ title, onPress, loading, style }) {
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.saffronBtn,
        pressed && !loading && { opacity: 0.9, transform: [{ scale: 0.99 }] },
        loading && { opacity: 0.78 },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color="#FFFFFF" size="small" />
      ) : (
        <>
          <Text style={styles.saffronBtnText}>{title}</Text>
          <View style={styles.saffronBtnCircle}>
            <ArrowRight size={16} color="#FF7A00" strokeWidth={2.8} />
          </View>
        </>
      )}
    </Pressable>
  );
}

function AuthStadiumHero({ width, height, back = false, onBack }) {
  const isSmall = width < 365;
  const isShort = height < 680;
  const heroHeight = isShort
    ? Math.min(Math.max(height * 0.3, 195), 245)
    : Math.min(Math.max(height * 0.34, 230), 295);
  const smashWidth = Math.min(width * 0.44, isShort ? 168 : 194);
  const smashHeight = Math.round(smashWidth * (200 / 210));
  const shuttleSize = isSmall || isShort ? 62 : 82;

  return (
    <View style={[styles.authHero, { height: heroHeight }]}>
      <SafeImage
        source={require('../assets/splash-stadium-navy.jpg')}
        fallbackColor="#071A3D"
        style={[styles.authHeroBg, { width, height: heroHeight + 24 }]}
        resizeMode="cover"
      />
      <View style={styles.authHeroOverlay} />

      <View style={styles.authHeroTopRow}>
        {back ? (
          <Pressable
            onPress={onBack}
            hitSlop={10}
            style={({ pressed }) => [
              styles.authBackBtn,
              pressed && { opacity: 0.78 },
            ]}
            accessibilityLabel="Back to Login"
          >
            <ArrowLeft size={20} color="#FFFFFF" strokeWidth={2.4} />
          </Pressable>
        ) : (
          <View style={styles.heroShuttleWrap}>
            <HeroShuttleBadge size={shuttleSize} navy="#071A3D" />
          </View>
        )}
      </View>

      <View style={styles.heroSmashPos} pointerEvents="none">
        <HeroSmashRight width={smashWidth} height={smashHeight} />
      </View>

      <View style={[styles.authHeroTitleBlock, { maxWidth: isSmall ? '68%' : '64%' }]}>
        <Text
          style={styles.authBrandPrimary}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          Jai Shivaray
        </Text>
        <Text
          style={styles.authBrandSecondary}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.72}
        >
          Kelivanam
        </Text>
        <View style={styles.authCourtRow}>
          <View style={styles.authCourtLine} />
          <Text
            style={styles.authCourtSubtitle}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
          >
            Badminton Court
          </Text>
          <View style={styles.authCourtLine} />
        </View>
      </View>
    </View>
  );
}

export function LoginScreen({ navigation }) {
  const { width, height } = useWindowDimensions();
  const { syncWithBackend, registerPushDevice } = useApp();
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [syncHint, setSyncHint] = useState('');
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  // Pre-warm cloud server while user enters credentials
  useEffect(() => {
    api.health().catch(() => {});
  }, []);

  const handleLogin = async () => {
    const cleanUsername = username.trim();
    if (!cleanUsername) {
      setError('Enter your admin username.');
      return;
    }
    if (!password) {
      setError('Enter your admin password.');
      return;
    }

    setError('');
    setSyncHint('');
    setLoading(true);
    const hintTimer = setTimeout(() => {
      setSyncHint('Waking cloud server & syncing bookings (first open may take 20–40s)...');
    }, 1500);

    try {
      const deviceId = await getOrCreateDeviceId();
      const remoteRes = await api.login(cleanUsername, password, deviceId);
      if (remoteRes?.token) {
        setAuthToken(remoteRes.token);
        clearTimeout(hintTimer);
        setSyncHint('');
        setLoading(false);
        // Register active session FCM token & sync bookings in background
        registerPushDevice().catch(() => {});
        syncWithBackend({ silent: true });
        navigation.replace('Main');
        return;
      }
    } catch (err) {
      if (err?.status === 400 || err?.status === 401) {
        clearTimeout(hintTimer);
        setSyncHint('');
        setLoading(false);
        setError(err.message || 'Invalid username or password.');
        return;
      }
    }

    const localRes = await verifyOfflineLogin(cleanUsername, password);
    clearTimeout(hintTimer);
    setSyncHint('');
    if (localRes?.ok) {
      setAuthToken(LOCAL_OFFLINE_TOKEN);
      syncWithBackend({ silent: true });
      setLoading(false);
      navigation.replace('Main');
      return;
    }

    setLoading(false);
    setError(localRes?.error || 'Invalid username or password.');
  };

  const cardWidth = Math.min(Math.max(width - 28, 280), 460);

  return (
    <SafeAreaView style={styles.authSafe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: '#F4F7FB' }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.authScrollContent}
        >
          <AuthStadiumHero width={width} height={height} />

          <View style={styles.authLowerStage}>
            <View style={[styles.authCardOuter, { width: cardWidth }]}>
              <CardTopWave width={cardWidth} />
              <View style={[styles.authCardBody, width < 365 && { paddingHorizontal: 16 }]}>
                <Text
                  style={[styles.cardHeading, width < 365 && { fontSize: 23 }]}
                  maxFontSizeMultiplier={1.15}
                >
                  Welcome Back
                </Text>
                <Text style={styles.cardHelper} maxFontSizeMultiplier={1.15}>
                  Sign in to manage your court bookings
                </Text>

                <View style={styles.formStack}>
                  <AuthInputField
                    label="Username"
                    icon={UserRound}
                    value={username}
                    onChangeText={(t) => {
                      setUsername(t);
                      setError('');
                    }}
                    placeholder="Enter username"
                    autoCapitalize="none"
                    hasError={Boolean(error)}
                  />

                  <AuthInputField
                    label="Password"
                    icon={LockKeyhole}
                    value={password}
                    onChangeText={(t) => {
                      setPassword(t);
                      setError('');
                    }}
                    placeholder="Enter password"
                    secureTextEntry={!showPassword}
                    hasError={Boolean(error)}
                    rightElement={
                      <Pressable
                        onPress={() => setShowPassword((v) => !v)}
                        hitSlop={10}
                        style={{ padding: 4 }}
                        accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
                      >
                        {showPassword ? (
                          <Eye size={18} color="#475569" />
                        ) : (
                          <EyeOff size={18} color="#475569" />
                        )}
                      </Pressable>
                    }
                  />

                  <View style={styles.forgotAlignRow}>
                    <Pressable
                      onPress={() => navigation.navigate('ForgotPassword')}
                      hitSlop={8}
                    >
                      <Text style={styles.forgot}>Forgot Password?</Text>
                    </Pressable>
                  </View>

                  {error ? <Text style={styles.authErrorText}>{error}</Text> : null}

                  <SaffronArrowButton
                    title="Login"
                    onPress={handleLogin}
                    loading={loading}
                    style={{ marginTop: 14 }}
                  />

                  {syncHint ? <Text style={styles.authSyncHint}>{syncHint}</Text> : null}
                </View>

                <View style={styles.cardFooterWrap}>
                  <View style={styles.cardFooterDividerRow}>
                    <View style={styles.cardFooterHairline} />
                    <Text style={styles.cardFooterText}>
                      Jai Shivaray Kelivanam Badminton Court
                    </Text>
                    <View style={styles.cardFooterHairline} />
                  </View>
                  <View style={styles.cardFooterShuttle}>
                    <MiniShuttleMark navy="#071A3D" />
                  </View>
                </View>
              </View>
            </View>

            <View style={styles.authWavesSpacer} />
            <BottomWaves width={width} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export function ForgotPasswordScreen({ navigation }) {
  const { width, height } = useWindowDimensions();
  const [identifier, setIdentifier] = useState('');
  const [otp, setOtp] = useState('');
  const [devOtpHint, setDevOtpHint] = useState('');
  const [newPass, setNewPass] = useState('');
  const [showNewPass, setShowNewPass] = useState(false);
  const [step, setStep] = useState(1);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const cleanIdentifier = identifier.trim();

  const sendOtp = async () => {
    if (!cleanIdentifier) {
      setError('Enter your registered admin username.');
      return;
    }
    setError('');
    setLoading(true);
    const res = await requestOfflineOtp(cleanIdentifier);
    setLoading(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setDevOtpHint(res?.devOtp ? `Code: ${res.devOtp}` : 'Code generated');
    setStep(2);
  };

  const resetPassword = async () => {
    if (otp.trim().length !== 4) {
      setError('Enter the 4-digit OTP.');
      return;
    }
    if (newPass.length < 6) {
      setError('New password must be at least 6 characters.');
      return;
    }
    setError('');
    setLoading(true);
    const res = await resetOfflinePassword(cleanIdentifier, otp.trim(), newPass);
    setLoading(false);
    if (res?.error) {
      setError(res.error);
      return;
    }
    setStep(3);
  };

  const cardWidth = Math.min(Math.max(width - 28, 280), 460);

  return (
    <SafeAreaView style={styles.authSafe} edges={['top']}>
      <KeyboardAvoidingView
        style={{ flex: 1, backgroundColor: '#F4F7FB' }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.authScrollContent}
        >
          <AuthStadiumHero
            width={width}
            height={height}
            back
            onBack={() => navigation.goBack()}
          />

          <View style={styles.authLowerStage}>
            <View style={[styles.authCardOuter, { width: cardWidth }]}>
              <CardTopWave width={cardWidth} />
              <View style={styles.authCardBody}>
                {step === 1 ? (
                  <>
                    <Text style={styles.cardHeading}>Forgot Password?</Text>
                    <Text style={styles.cardHelper}>
                      Enter your registered admin username to reset your password.
                    </Text>

                    <View style={styles.formStack}>
                      <AuthInputField
                        label="Username"
                        icon={UserRound}
                        value={identifier}
                        onChangeText={(v) => {
                          setIdentifier(v);
                          setError('');
                        }}
                        placeholder="Enter username"
                        hasError={Boolean(error)}
                      />

                      {error ? <Text style={styles.authErrorText}>{error}</Text> : null}

                      <SaffronArrowButton
                        title="Send Reset OTP"
                        onPress={sendOtp}
                        loading={loading}
                        style={{ marginTop: 10 }}
                      />
                    </View>

                    <View style={styles.cardFooterWrap}>
                      <View style={styles.cardFooterDividerRow}>
                        <View style={styles.cardFooterHairline} />
                        <Text style={styles.cardFooterHelp}>
                          Use your registered admin username or mobile.
                        </Text>
                        <View style={styles.cardFooterHairline} />
                      </View>
                      <View style={styles.cardFooterShuttle}>
                        <MiniShuttleMark navy="#071A3D" />
                      </View>
                    </View>
                  </>
                ) : null}

                {step === 2 ? (
                  <>
                    <ToastBanner
                      message={`OTP generated for ${cleanIdentifier}${devOtpHint ? ` (${devOtpHint})` : ''}`}
                    />
                    <Text style={styles.cardHeading}>Verify & Reset</Text>
                    <Text style={styles.cardHelper}>
                      Enter the 4-digit OTP and set a new password.
                    </Text>

                    <View style={styles.formStack}>
                      <AuthInputField
                        label="4-Digit OTP"
                        icon={ShieldCheck}
                        value={otp}
                        onChangeText={(v) => {
                          setOtp(v);
                          setError('');
                        }}
                        placeholder="Enter 4-digit OTP"
                        keyboardType="number-pad"
                        maxLength={4}
                        hasError={Boolean(error)}
                      />

                      <AuthInputField
                        label="New Password"
                        icon={LockKeyhole}
                        value={newPass}
                        onChangeText={(v) => {
                          setNewPass(v);
                          setError('');
                        }}
                        placeholder="Minimum 6 characters"
                        secureTextEntry={!showNewPass}
                        hasError={Boolean(error)}
                        rightElement={
                          <Pressable
                            onPress={() => setShowNewPass((v) => !v)}
                            hitSlop={10}
                            style={{ padding: 4 }}
                          >
                            {showNewPass ? (
                              <Eye size={18} color="#475569" />
                            ) : (
                              <EyeOff size={18} color="#475569" />
                            )}
                          </Pressable>
                        }
                      />

                      {error ? <Text style={styles.authErrorText}>{error}</Text> : null}

                      <SaffronArrowButton
                        title="Verify & Reset"
                        onPress={resetPassword}
                        loading={loading}
                        style={{ marginTop: 8 }}
                      />

                      <Pressable
                        onPress={() => {
                          setStep(1);
                          setError('');
                        }}
                        style={styles.changeMobileLink}
                      >
                        <Text style={styles.forgot}>Change Mobile Number</Text>
                      </Pressable>
                    </View>
                  </>
                ) : null}

                {step === 3 ? (
                  <View style={styles.resetDone}>
                    <View style={styles.doneIcon}>
                      <CheckCircle2 size={34} color={colors.success} />
                    </View>
                    <Text style={styles.cardHeading}>Password Updated</Text>
                    <Text style={[styles.cardHelper, { textAlign: 'center', marginTop: 6 }]}>
                      Your admin password has been reset. You can now sign in to manage court bookings.
                    </Text>
                    <SaffronArrowButton
                      title="Back to Login"
                      onPress={() => navigation.replace('Login')}
                      style={{ marginTop: 22, width: '100%' }}
                    />
                  </View>
                ) : null}
              </View>
            </View>

            <View style={styles.authWavesSpacer} />
            <BottomWaves width={width} />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  splash: { flex: 1, backgroundColor: '#071A3D', overflow: 'hidden' },
  splashBgImage: {
    position: 'absolute',
    top: 0,
    left: 0,
  },
  splashTint: {
    flex: 1,
    backgroundColor: 'rgba(7, 26, 61, 0.08)',
  },
  splashSafe: {
    flex: 1,
    alignItems: 'center',
    paddingHorizontal: 22,
  },
  splashBrandBlock: {
    alignItems: 'center',
  },
  brandPrimary: {
    color: '#FFFFFF',
    fontSize: 34,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.4,
    marginTop: -6,
    textShadowColor: 'rgba(4, 12, 30, 0.7)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  brandSecondary: {
    color: '#FF7A00',
    fontSize: 38,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0.4,
    marginTop: -4,
    textShadowColor: 'rgba(4, 12, 30, 0.65)',
    textShadowOffset: { width: 0, height: 3 },
    textShadowRadius: 8,
  },
  courtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginTop: 10,
  },
  saffronSideLine: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: '#FF7A00',
  },
  courtBanner: {
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 6,
    borderRadius: 10,
    transform: [{ skewX: '-8deg' }],
    shadowColor: '#040C1E',
    shadowOpacity: 0.35,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  },
  courtBannerText: {
    color: '#071A3D',
    fontSize: 16,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0.3,
    transform: [{ skewX: '8deg' }],
  },

  authSafe: { flex: 1, backgroundColor: '#071A3D' },
  authScrollContent: {
    flexGrow: 1,
    backgroundColor: '#F4F7FB',
  },
  authHero: {
    height: 295,
    backgroundColor: '#071A3D',
    overflow: 'hidden',
    paddingHorizontal: 18,
    paddingTop: 12,
    justifyContent: 'space-between',
    paddingBottom: 62,
  },
  authHeroBg: {
    position: 'absolute',
    top: -12,
    left: 0,
  },
  authHeroOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(6, 20, 48, 0.16)',
  },
  authHeroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    zIndex: 2,
  },
  heroShuttleWrap: {
    marginTop: 4,
    marginLeft: 14,
  },
  authBackBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.22)',
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 4,
  },
  heroSmashPos: {
    position: 'absolute',
    right: 6,
    top: 22,
    zIndex: 2,
  },
  authHeroTitleBlock: {
    maxWidth: '64%',
    zIndex: 3,
    marginBottom: 8,
  },
  authBrandPrimary: {
    color: '#FFFFFF',
    fontSize: 27,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: -0.4,
    textShadowColor: 'rgba(4, 12, 30, 0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  authBrandSecondary: {
    color: '#FF7A00',
    fontSize: 32,
    fontWeight: '900',
    fontStyle: 'italic',
    letterSpacing: 0.2,
    marginTop: -4,
    textShadowColor: 'rgba(4, 12, 30, 0.7)',
    textShadowOffset: { width: 0, height: 2 },
    textShadowRadius: 6,
  },
  authCourtRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginTop: 4,
  },
  authCourtLine: {
    width: 22,
    height: 2,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.85)',
  },
  authCourtSubtitle: {
    color: '#FFFFFF',
    fontSize: 15,
    fontWeight: '800',
    fontStyle: 'italic',
    letterSpacing: 0.2,
  },

  authLowerStage: {
    flex: 1,
    backgroundColor: '#F4F7FB',
    alignItems: 'center',
    paddingBottom: 32,
  },
  authCardOuter: {
    marginTop: -44,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    shadowColor: '#071A3D',
    shadowOpacity: 0.14,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 10 },
    elevation: 7,
  },
  authCardBody: {
    marginTop: -1,
    backgroundColor: '#FFFFFF',
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    paddingHorizontal: 22,
    paddingTop: 10,
    paddingBottom: 22,
  },
  cardHeading: {
    fontSize: 26,
    fontWeight: '900',
    color: '#071A3D',
    letterSpacing: -0.5,
  },
  cardHelper: {
    fontSize: 13.5,
    color: '#64748B',
    lineHeight: 19,
    marginTop: 4,
  },
  formStack: {
    marginTop: 18,
  },
  fieldGroup: {
    marginBottom: 14,
  },
  fieldLabel: {
    fontSize: 13,
    fontWeight: '700',
    color: '#0B1E46',
    marginBottom: 7,
  },
  fieldInputWrap: {
    height: 50,
    borderRadius: 14,
    backgroundColor: '#F1F4F9',
    borderWidth: 1.5,
    borderColor: '#E6ECF4',
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 11,
  },
  fieldInputFocused: {
    borderColor: '#FF7A00',
    backgroundColor: '#FFFFFF',
  },
  fieldInputError: {
    borderColor: colors.danger,
  },
  fieldInputText: {
    flex: 1,
    fontSize: 14.5,
    fontWeight: '600',
    color: '#071A3D',
    paddingVertical: 8,
  },
  forgotAlignRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginTop: -2,
  },
  forgot: {
    color: '#FF7A00',
    fontSize: 13,
    fontWeight: '700',
  },
  authErrorText: {
    color: colors.danger,
    fontSize: 12.5,
    fontWeight: '600',
    marginTop: 10,
  },
  authSyncHint: {
    color: '#071A3D',
    fontSize: 12,
    fontWeight: '600',
    textAlign: 'center',
    marginTop: 10,
  },
  saffronBtn: {
    height: 52,
    borderRadius: 16,
    backgroundColor: '#FF7A00',
    alignItems: 'center',
    justifyContent: 'center',
    flexDirection: 'row',
    shadowColor: '#FF7A00',
    shadowOpacity: 0.32,
    shadowRadius: 10,
    shadowOffset: { width: 0, height: 5 },
    elevation: 5,
  },
  saffronBtnText: {
    color: '#FFFFFF',
    fontSize: 17,
    fontWeight: '800',
    letterSpacing: 0.2,
  },
  saffronBtnCircle: {
    position: 'absolute',
    right: 12,
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  cardFooterWrap: {
    marginTop: 18,
    alignItems: 'center',
  },
  cardFooterDividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    width: '100%',
  },
  cardFooterHairline: {
    flex: 1,
    height: 1,
    backgroundColor: '#E2E8F0',
  },
  cardFooterText: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#0B1E46',
    textAlign: 'center',
  },
  cardFooterHelp: {
    fontSize: 11.5,
    fontWeight: '600',
    color: '#64748B',
    textAlign: 'center',
  },
  cardFooterShuttle: {
    marginTop: 8,
  },
  changeMobileLink: {
    alignItems: 'center',
    marginTop: 14,
  },
  authWavesSpacer: {
    height: 28,
  },

  resetDone: { alignItems: 'center', paddingVertical: 14 },
  doneIcon: {
    width: 68,
    height: 68,
    borderRadius: 24,
    backgroundColor: colors.successSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
  },
});
