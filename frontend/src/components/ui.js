import React, { useState } from 'react';
import {
  ActivityIndicator,
  Image,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Circle, Line, Path, Rect } from 'react-native-svg';
import QRCode from 'qrcode';
import { ArrowLeft, CheckCircle2, Search, X } from 'lucide-react-native';
import { colors, radius, redShadow, shadow } from '../theme';

export function Screen({
  children,
  scroll = true,
  style,
  contentStyle,
  topColor = colors.background,
  edges = ['top'],
  header,
}) {
  const { width } = useWindowDimensions();
  const horizontalPad = width < 365 ? 12 : 16;
  const tabletMaxWidth = width >= 640 ? 680 : undefined;

  return (
    <SafeAreaView style={[styles.safe, { backgroundColor: topColor }, style]} edges={edges}>
      <View style={styles.bodyWrap}>
        {header}
        {scroll ? (
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[
              styles.scrollContent,
              {
                paddingHorizontal: horizontalPad,
                maxWidth: tabletMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
              contentStyle,
            ]}
          >
            {children}
          </ScrollView>
        ) : (
          <View
            style={[
              styles.fixedContent,
              {
                paddingHorizontal: horizontalPad,
                maxWidth: tabletMaxWidth,
                width: '100%',
                alignSelf: 'center',
              },
              contentStyle,
            ]}
          >
            {children}
          </View>
        )}
      </View>
    </SafeAreaView>
  );
}

export function RedHeader({
  title,
  subtitle,
  back = false,
  navigation,
  action,
  overlap = false,
  tone = 'red',
  children,
}) {
  const { width } = useWindowDimensions();
  const isCompact = width < 365;
  const isNavy = tone === 'navy';
  return (
    <View
      style={[
        styles.redHeader,
        isCompact && { paddingHorizontal: 12 },
        isNavy && styles.navyHeader,
        overlap && styles.redHeaderOverlap,
      ]}
    >
      <View style={styles.headerTopRow}>
        {back ? (
          <Pressable
            onPress={() => navigation?.goBack()}
            style={({ pressed }) => [styles.backBtn, pressed && { opacity: 0.78 }]}
            accessibilityLabel="Go back"
          >
            <ArrowLeft size={20} color={colors.white} strokeWidth={2.4} />
          </Pressable>
        ) : null}
        <View style={{ flex: 1, minWidth: 0 }}>
          <Text
            style={[styles.headerTitle, isCompact && { fontSize: 18 }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.8}
            maxFontSizeMultiplier={1.15}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.headerSubtitle} numberOfLines={2} maxFontSizeMultiplier={1.15}>
              {subtitle}
            </Text>
          ) : null}
        </View>
        {action ? <View style={{ flexShrink: 0 }}>{action}</View> : null}
      </View>
      {children}
    </View>
  );
}

export function Card({ children, style, onPress }) {
  if (onPress) {
    return (
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          styles.card,
          pressed && { opacity: 0.92, transform: [{ scale: 0.992 }] },
          style,
        ]}
      >
        {children}
      </Pressable>
    );
  }
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Avatar({
  name = '',
  initials,
  photoUrl,
  size = 46,
  radiusSize,
  tone = 'red',
  style,
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const computedInitials =
    initials ||
    String(name || '')
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') ||
    'PL';

  const palettes = {
    red: { bg: colors.lightRed, fg: colors.red, border: colors.redBorder },
    navy: { bg: '#EEF2FA', fg: colors.navy, border: '#D7E0F2' },
    solidNavy: { bg: colors.navy, fg: colors.white, border: colors.navy },
    solidWhite: { bg: colors.white, fg: colors.red, border: 'rgba(255,255,255,0.45)' },
  };
  const pal = palettes[tone] || palettes.red;
  const br = radiusSize ?? Math.round(size * 0.34);

  if (photoUrl && !imgFailed) {
    return (
      <Image
        source={{ uri: photoUrl }}
        onError={() => setImgFailed(true)}
        style={[
          {
            width: size,
            height: size,
            borderRadius: br,
            backgroundColor: pal.bg,
          },
          style,
        ]}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.avatarBox,
        {
          width: size,
          height: size,
          borderRadius: br,
          backgroundColor: pal.bg,
          borderColor: pal.border,
        },
        style,
      ]}
    >
      <Text
        style={[
          styles.avatarInitials,
          { color: pal.fg, fontSize: Math.max(12, Math.round(size * 0.33)) },
        ]}
      >
        {computedInitials}
      </Text>
    </View>
  );
}

export function SafeImage({
  source,
  fallbackColor = colors.navy,
  style,
  resizeMode = 'cover',
  children,
}) {
  const [failed, setFailed] = useState(false);

  if (failed || !source) {
    return <View style={[{ backgroundColor: fallbackColor }, style]}>{children}</View>;
  }

  return (
    <Image
      source={source}
      style={style}
      resizeMode={resizeMode}
      onError={() => setFailed(true)}
    />
  );
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  icon: Icon,
  disabled,
  loading,
  style,
  textStyle,
  small = false,
}) {
  const palette = {
    primary: { bg: colors.red, fg: colors.white, border: colors.red, useRedShadow: true },
    darkRed: { bg: colors.darkRed, fg: colors.white, border: colors.darkRed, useRedShadow: false },
    navy: { bg: colors.navy, fg: colors.white, border: colors.navy, useRedShadow: false },
    success: { bg: colors.success, fg: colors.white, border: colors.success, useRedShadow: false },
    danger: { bg: colors.dangerSoft, fg: colors.danger, border: colors.dangerBorder, useRedShadow: false },
    ghost: { bg: colors.lightRed, fg: colors.red, border: colors.redBorder, useRedShadow: false },
    outline: { bg: colors.white, fg: colors.navy, border: colors.border, useRedShadow: false },
  }[variant] || { bg: colors.red, fg: colors.white, border: colors.red, useRedShadow: true };

  return (
    <Pressable
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        small && styles.buttonSmall,
        {
          backgroundColor: palette.bg,
          borderColor: palette.border,
          borderWidth: 1,
          opacity: disabled ? 0.5 : pressed ? 0.86 : 1,
          transform: pressed && !disabled ? [{ scale: 0.985 }] : [],
        },
        palette.useRedShadow && !disabled ? redShadow : null,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={palette.fg} size="small" />
      ) : (
        <>
          {Icon ? <Icon size={small ? 15 : 18} color={palette.fg} strokeWidth={2.3} /> : null}
          <Text
            maxFontSizeMultiplier={1.15}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.78}
            style={[
              styles.buttonText,
              small && styles.buttonTextSmall,
              { color: palette.fg, flexShrink: 1 },
              textStyle,
            ]}
          >
            {title}
          </Text>
        </>
      )}
    </Pressable>
  );
}

export function Input({ label, icon: Icon, error, rightElement, containerStyle, editable = true, ...props }) {
  const [focused, setFocused] = useState(false);
  return (
    <View style={[{ marginBottom: 14 }, containerStyle]}>
      {label ? <Text style={styles.label} maxFontSizeMultiplier={1.15}>{label}</Text> : null}
      <View
        style={[
          styles.inputWrap,
          !editable && styles.inputDisabled,
          focused && editable && styles.inputFocused,
          error && styles.inputError,
        ]}
      >
        {Icon ? <Icon size={18} color={focused ? colors.red : colors.muted} /> : null}
        <TextInput
          maxFontSizeMultiplier={1.15}
          placeholderTextColor={colors.subtle}
          style={[styles.input, !editable && { color: colors.muted }]}
          editable={editable}
          onFocus={(e) => {
            setFocused(true);
            props.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            props.onBlur?.(e);
          }}
          {...props}
        />
        {rightElement}
      </View>
      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

export function SearchBox({ value, onChangeText, placeholder = 'Search', style }) {
  return (
    <View style={[styles.searchBox, style]}>
      <Search size={18} color={colors.muted} />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={colors.subtle}
        style={styles.searchInput}
      />
      {value ? (
        <Pressable onPress={() => onChangeText('')} hitSlop={8} style={styles.clearBtn}>
          <X size={15} color={colors.muted} />
        </Pressable>
      ) : null}
    </View>
  );
}

export function Chip({ label, count, active, onPress, style }) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipActive,
        pressed && { opacity: 0.85 },
        style,
      ]}
    >
      <Text
        maxFontSizeMultiplier={1.2}
        numberOfLines={1}
        style={[styles.chipText, active && styles.chipTextActive]}
      >
        {label}
      </Text>
      {typeof count === 'number' ? (
        <View style={[styles.chipCount, active && styles.chipCountActive]}>
          <Text maxFontSizeMultiplier={1.15} style={[styles.chipCountText, active && { color: colors.red }]}>
            {count}
          </Text>
        </View>
      ) : null}
    </Pressable>
  );
}

export function Badge({ value, style }) {
  const map = {
    Confirmed: [colors.successSoft, colors.success, colors.successBorder],
    Active: [colors.successSoft, colors.success, colors.successBorder],
    Paid: [colors.successSoft, colors.success, colors.successBorder],
    Available: [colors.successSoft, colors.success, colors.successBorder],
    WhatsApp: ['#EAF8EF', '#15803D', '#BCE8CB'],
    Pending: [colors.warningSoft, '#B45309', colors.warningBorder],
    Paused: [colors.warningSoft, '#B45309', colors.warningBorder],
    Unpaid: [colors.warningSoft, '#B45309', colors.warningBorder],
    Cancelled: [colors.dangerSoft, colors.danger, colors.dangerBorder],
    Expired: [colors.dangerSoft, colors.danger, colors.dangerBorder],
    Blocked: [colors.warningSoft, '#B45309', colors.warningBorder],
    Booked: [colors.lightRed, colors.red, colors.redBorder],
    Passed: ['#EEF1F6', '#64748B', '#DCE2EC'],
    Manual: ['#EEF2FA', colors.navy, '#D7E0F2'],
    'VIP Player': ['#FEF6E6', '#B45309', '#FDE0A6'],
    Regular: [colors.lightRed, colors.red, colors.redBorder],
    New: ['#EEF2FA', colors.navy, colors.border],
  };
  const palette = map[value] || [colors.lightRed, colors.red, colors.redBorder];
  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: palette[0], borderColor: palette[2] },
        style,
      ]}
    >
      <Text maxFontSizeMultiplier={1.2} numberOfLines={1} style={[styles.badgeText, { color: palette[1] }]}>
        {value}
      </Text>
    </View>
  );
}

export function SectionTitle({ title, rightLabel, onRightPress, style }) {
  return (
    <View style={[styles.sectionHead, style]}>
      <Text style={[styles.sectionTitle, { flexShrink: 1 }]} numberOfLines={1} maxFontSizeMultiplier={1.15}>
        {title}
      </Text>
      {rightLabel ? (
        <Pressable onPress={onRightPress} hitSlop={8}>
          <Text style={styles.sectionLink} maxFontSizeMultiplier={1.15}>{rightLabel}</Text>
        </Pressable>
      ) : null}
    </View>
  );
}

export function TicketDivider({ notchColor = colors.background, style }) {
  return (
    <View style={[styles.ticketRow, style]}>
      <View style={[styles.notchLeft, { backgroundColor: notchColor }]} />
      <View style={styles.dashedLine} />
      <View style={[styles.notchRight, { backgroundColor: notchColor }]} />
    </View>
  );
}

export function ProgressBar({ percent, color = colors.red, height = 8, trackColor = '#EAEDF3' }) {
  const safePercent = Math.max(0, Math.min(100, percent));
  return (
    <View style={[styles.track, { height, backgroundColor: trackColor }]}>
      <View style={[styles.fill, { width: `${safePercent}%`, height, backgroundColor: color }]} />
    </View>
  );
}

export function ToastBanner({ message, tone = 'success', onDismiss }) {
  if (!message) return null;
  const isSuccess = tone === 'success';
  return (
    <Pressable
      onPress={onDismiss}
      style={[
        styles.toast,
        {
          backgroundColor: isSuccess ? colors.successSoft : colors.dangerSoft,
          borderColor: isSuccess ? colors.successBorder : colors.dangerBorder,
        },
      ]}
    >
      <CheckCircle2 size={18} color={isSuccess ? colors.success : colors.danger} />
      <Text
        maxFontSizeMultiplier={1.15}
        style={[styles.toastText, { color: isSuccess ? colors.success : colors.danger }]}
      >
        {message}
      </Text>
    </Pressable>
  );
}

export function EmptyState({ title, body, actionLabel, onAction }) {
  return (
    <Card style={styles.emptyCard}>
      <View style={styles.emptyIcon}>
        <Search size={24} color={colors.red} />
      </View>
      <Text style={styles.emptyTitle}>{title}</Text>
      <Text style={styles.emptyBody}>{body}</Text>
      {actionLabel && onAction ? (
        <Button title={actionLabel} onPress={onAction} variant="ghost" small style={{ marginTop: 12 }} />
      ) : null}
    </Card>
  );
}

export function ShuttleIcon({ size = 34, color = colors.white }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 40 40" fill="none">
      <Path
        d="M27.5 7.5L32.5 12.5L22 26L14 18L27.5 7.5Z"
        stroke={color}
        strokeWidth="2.3"
        strokeLinejoin="round"
      />
      <Line x1="23" y1="11" x2="29" y2="17" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Line x1="18.5" y1="14.5" x2="25.5" y2="21.5" stroke={color} strokeWidth="2" strokeLinecap="round" />
      <Path
        d="M14 18L10.2 21.8C8.6 23.4 8.6 26 10.2 27.6L12.4 29.8C14 31.4 16.6 31.4 18.2 29.8L22 26"
        stroke={color}
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <Circle cx="12.5" cy="27.5" r="1.5" fill={color} />
    </Svg>
  );
}

export function MiniCourtGraphic({
  width = 110,
  height = 56,
  strokeColor = 'rgba(255,255,255,0.45)',
  accentColor = 'rgba(255,255,255,0.75)',
}) {
  return (
    <Svg width={width} height={height} viewBox="0 0 110 56" fill="none">
      <Rect x="2" y="2" width="106" height="52" rx="6" stroke={strokeColor} strokeWidth="2" />
      <Line x1="55" y1="2" x2="55" y2="54" stroke={accentColor} strokeWidth="2" strokeDasharray="3 3" />
      <Line x1="12" y1="2" x2="12" y2="54" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="98" y1="2" x2="98" y2="54" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="2" y1="9" x2="108" y2="9" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="2" y1="47" x2="108" y2="47" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="39" y1="9" x2="39" y2="47" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="71" y1="9" x2="71" y2="47" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="2" y1="28" x2="39" y2="28" stroke={strokeColor} strokeWidth="1.4" />
      <Line x1="71" y1="28" x2="108" y2="28" stroke={strokeColor} strokeWidth="1.4" />
    </Svg>
  );
}

export function UpiQrCode({ value = 'upi://pay?pa=jaishivaray@upi', size = 180 }) {
  let matrix = [];
  let moduleCount = 21;
  try {
    const qr = QRCode.create(String(value || 'jaishivaray@upi'), { errorCorrectionLevel: 'M' });
    moduleCount = qr.modules.size;
    const data = qr.modules.data;
    for (let r = 0; r < moduleCount; r += 1) {
      for (let c = 0; c < moduleCount; c += 1) {
        if (data[r * moduleCount + c]) {
          matrix.push([c, r]);
        }
      }
    }
  } catch {
    matrix = [];
  }

  return (
    <View style={{ padding: 12, backgroundColor: colors.white, borderRadius: 16, borderWidth: 1, borderColor: colors.border }}>
      <Svg width={size} height={size} viewBox={`0 0 ${moduleCount} ${moduleCount}`}>
        <Rect x={0} y={0} width={moduleCount} height={moduleCount} fill="#FFFFFF" />
        {matrix.map(([x, y], idx) => (
          <Rect key={idx} x={x} y={y} width={1} height={1} fill="#14213D" />
        ))}
      </Svg>
    </View>
  );
}

export function RevenueBarChart({ data, dark = false, formatValue }) {
  const max = Math.max(...data.map((d) => d.amount), 1);
  return (
    <View style={styles.chartWrap}>
      {data.map((item, idx) => {
        const ratio = item.amount / max;
        const barHeight = Math.max(18, Math.round(ratio * 104));
        const isPeak = item.amount === max;
        return (
          <View key={item.label + idx} style={styles.chartCol}>
            <Text style={[styles.chartTopVal, dark && { color: 'rgba(255,255,255,0.86)' }]}>
              {formatValue ? formatValue(item.amount) : `₹${(item.amount / 1000).toFixed(1)}k`}
            </Text>
            <View style={[styles.chartTrack, dark && { backgroundColor: 'rgba(255,255,255,0.14)' }]}>
              <View
                style={[
                  styles.chartFill,
                  {
                    height: barHeight,
                    backgroundColor: dark
                      ? isPeak
                        ? colors.red
                        : 'rgba(255,255,255,0.82)'
                      : isPeak
                        ? colors.red
                        : '#F18B8F',
                  },
                ]}
              />
            </View>
            <Text style={[styles.chartDay, dark && { color: 'rgba(255,255,255,0.86)' }]}>
              {item.label}
            </Text>
          </View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  bodyWrap: { flex: 1, backgroundColor: colors.background },
  scrollContent: { paddingHorizontal: 16, paddingTop: 16, paddingBottom: 32 },
  fixedContent: { flex: 1, paddingHorizontal: 16, paddingTop: 14 },

  redHeader: {
    backgroundColor: colors.red,
    paddingHorizontal: 16,
    paddingTop: 14,
    paddingBottom: 18,
    borderBottomLeftRadius: 22,
    borderBottomRightRadius: 22,
  },
  navyHeader: {
    backgroundColor: colors.navy,
  },
  redHeaderOverlap: {
    paddingBottom: 46,
  },
  headerTopRow: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 13,
    backgroundColor: 'rgba(255,255,255,0.18)',
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.28)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    color: colors.white,
    fontSize: 20,
    fontWeight: '900',
    letterSpacing: -0.3,
  },
  headerSubtitle: {
    color: 'rgba(255,255,255,0.88)',
    fontSize: 12,
    fontWeight: '500',
    marginTop: 2,
  },

  card: {
    backgroundColor: colors.white,
    borderRadius: radius.lg,
    padding: 16,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },

  avatarBox: {
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarInitials: {
    fontWeight: '900',
    letterSpacing: 0.2,
  },

  button: {
    minHeight: 50,
    borderRadius: 14,
    paddingHorizontal: 18,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  buttonSmall: {
    minHeight: 38,
    paddingHorizontal: 13,
    borderRadius: 12,
  },
  buttonText: { fontSize: 15, fontWeight: '800' },
  buttonTextSmall: { fontSize: 12, fontWeight: '800' },

  label: {
    color: colors.navy,
    fontSize: 12.5,
    fontWeight: '700',
    marginBottom: 6,
    letterSpacing: 0.1,
  },
  inputWrap: {
    minHeight: 50,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1.2,
    borderColor: colors.border,
    borderRadius: 14,
    paddingHorizontal: 14,
    backgroundColor: colors.white,
  },
  inputDisabled: {
    backgroundColor: '#F3F5F9',
  },
  inputFocused: {
    borderColor: colors.red,
    backgroundColor: colors.white,
  },
  inputError: {
    borderColor: colors.danger,
  },
  input: {
    flex: 1,
    fontSize: 14.5,
    color: colors.navy,
    paddingVertical: 11,
    fontWeight: '600',
  },
  errorText: {
    color: colors.danger,
    fontSize: 12,
    fontWeight: '600',
    marginTop: 5,
  },

  searchBox: {
    minHeight: 46,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 4,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
    ...shadow,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: colors.navy,
    fontWeight: '600',
    paddingVertical: 6,
  },
  clearBtn: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },

  chip: {
    minHeight: 36,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: radius.pill,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.white,
    borderWidth: 1,
    borderColor: colors.border,
  },
  chipActive: {
    backgroundColor: colors.red,
    borderColor: colors.red,
  },
  chipText: { color: colors.muted, fontSize: 12, fontWeight: '700' },
  chipTextActive: { color: colors.white },
  chipCount: {
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    paddingHorizontal: 5,
    backgroundColor: colors.surfaceAlt,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chipCountActive: {
    backgroundColor: colors.white,
  },
  chipCountText: { fontSize: 10, fontWeight: '800', color: colors.navy },

  badge: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignSelf: 'flex-start',
  },
  badgeText: { fontSize: 10.5, fontWeight: '800' },

  sectionHead: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 20,
    marginBottom: 10,
  },
  sectionTitle: {
    color: colors.navy,
    fontSize: 16.5,
    fontWeight: '900',
    letterSpacing: -0.2,
  },
  sectionLink: {
    color: colors.red,
    fontSize: 13,
    fontWeight: '800',
  },

  ticketRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginVertical: 12,
    marginHorizontal: -16,
  },
  notchLeft: {
    width: 12,
    height: 22,
    borderTopRightRadius: 11,
    borderBottomRightRadius: 11,
    borderWidth: 1,
    borderLeftWidth: 0,
    borderColor: colors.border,
  },
  notchRight: {
    width: 12,
    height: 22,
    borderTopLeftRadius: 11,
    borderBottomLeftRadius: 11,
    borderWidth: 1,
    borderRightWidth: 0,
    borderColor: colors.border,
  },
  dashedLine: {
    flex: 1,
    height: 1,
    borderStyle: 'dashed',
    borderWidth: 1,
    borderColor: colors.border,
    marginHorizontal: 6,
  },

  track: { borderRadius: 99, overflow: 'hidden' },
  fill: { borderRadius: 99 },

  toast: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    padding: 12,
    borderRadius: 14,
    borderWidth: 1,
    marginBottom: 14,
  },
  toastText: { flex: 1, fontSize: 12.5, fontWeight: '700' },

  emptyCard: { alignItems: 'center', paddingVertical: 30 },
  emptyIcon: {
    width: 52,
    height: 52,
    borderRadius: 18,
    backgroundColor: colors.lightRed,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 10,
  },
  emptyTitle: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  emptyBody: { color: colors.muted, fontSize: 13, marginTop: 4, textAlign: 'center' },

  chartWrap: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
    paddingTop: 10,
    gap: 6,
  },
  chartCol: { flex: 1, alignItems: 'center', gap: 6 },
  chartTopVal: { fontSize: 9.5, fontWeight: '700', color: colors.muted },
  chartTrack: {
    width: '68%',
    minWidth: 14,
    maxWidth: 24,
    height: 108,
    borderRadius: 9,
    backgroundColor: colors.surfaceAlt,
    justifyContent: 'flex-end',
    overflow: 'hidden',
  },
  chartFill: { width: '100%', borderRadius: 9 },
  chartDay: { fontSize: 11, fontWeight: '700', color: colors.muted },
});
