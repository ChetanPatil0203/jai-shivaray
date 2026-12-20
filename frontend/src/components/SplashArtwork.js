import React from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, {
  Circle,
  Defs,
  Ellipse,
  G,
  Line,
  LinearGradient,
  Path,
  Stop,
} from 'react-native-svg';

export function SmashArtwork({ width = 290, height = 220 }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 300 230" fill="none">
      <Defs>
        <LinearGradient id="saffronSwoosh" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#FF7A00" stopOpacity="0.1" />
          <Stop offset="50%" stopColor="#FF7A00" stopOpacity="0.95" />
          <Stop offset="100%" stopColor="#FFB04D" stopOpacity="1" />
        </LinearGradient>
        <LinearGradient id="shuttleTrail" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor="#FF7A00" stopOpacity="0" />
          <Stop offset="55%" stopColor="#FF8C1A" stopOpacity="0.85" />
          <Stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.95" />
        </LinearGradient>
      </Defs>

      {/* Tapered Saffron Swoosh Arcs around Player */}
      <Path
        d="M54 182 C20 156, 24 102, 68 68 C36 104, 34 150, 62 178 Z"
        fill="url(#saffronSwoosh)"
      />
      <Path
        d="M66 190 C44 172, 44 134, 66 104 C50 134, 52 168, 72 186 Z"
        fill="#FF7A00"
        fillOpacity="0.55"
      />
      <Path
        d="M114 202 C196 198, 250 136, 244 64 C244 132, 190 186, 118 195 Z"
        fill="url(#saffronSwoosh)"
      />
      <Path
        d="M148 205 C214 190, 254 138, 250 78 C248 134, 210 182, 152 199 Z"
        fill="#FFA142"
        fillOpacity="0.65"
      />

      {/* Racket Smash Trajectory Arc */}
      <Path
        d="M126 36 C162 20, 204 24, 224 46"
        stroke="url(#shuttleTrail)"
        strokeWidth="2.8"
        strokeLinecap="round"
        strokeDasharray="6 5"
      />

      {/* Athletic Jumping Badminton Player Silhouette */}
      <G fill="#FFFFFF">
        {/* Head */}
        <Circle cx="144" cy="64" r="10.5" />
        {/* Neck & Athletic Torso */}
        <Path d="M135 75 C145 74, 156 79, 154 91 C152 104, 146 115, 143 125 L121 122 C123 107, 125 90, 129 79 Z" />

        {/* Extended Left Balance Arm */}
        <Path d="M150 81 C166 74, 184 62, 204 47 L213 42 L210 49 L201 55 C184 70, 167 82, 148 90 Z" />

        {/* Cocked Right Smashing Arm */}
        <Path d="M130 81 C118 85, 106 84, 98 76 C91 69, 91 58, 95 49 L102 52 C99 59, 99 66, 105 71 C112 76, 121 76, 131 74 Z" />

        {/* Athletic Shorts */}
        <Path d="M121 121 L144 124 L154 147 L133 150 L128 137 L112 147 L101 136 Z" />

        {/* Front Bent Jump Leg */}
        <Path d="M105 137 C90 144, 79 153, 72 163 L64 175 L73 179 L84 164 C91 155, 100 149, 114 144 Z" />
        {/* Front Shoe */}
        <Path d="M64 174 C57 178, 55 185, 62 188 C69 190, 76 184, 75 178 Z" />

        {/* Trailing Jump Leg */}
        <Path d="M134 148 C134 162, 128 176, 116 187 L124 193 C137 180, 145 164, 146 147 Z" />
        {/* Trailing Shoe */}
        <Path d="M116 186 C110 191, 109 198, 116 200 C123 201, 129 194, 126 189 Z" />
      </G>

      {/* Badminton Racket */}
      <G transform="translate(97, 50) rotate(-24)">
        <Line x1="0" y1="2" x2="2" y2="-4" stroke="#FF7A00" strokeWidth="3.8" strokeLinecap="round" />
        <Line x1="2" y1="-4" x2="10" y2="-22" stroke="#FFFFFF" strokeWidth="2.5" strokeLinecap="round" />
        <Ellipse
          cx="16"
          cy="-36"
          rx="11"
          ry="14.5"
          stroke="#FFFFFF"
          strokeWidth="2.4"
          fill="rgba(255,255,255,0.08)"
        />
        <Line x1="11" y1="-48" x2="11" y2="-24" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
        <Line x1="16" y1="-50" x2="16" y2="-22" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
        <Line x1="21" y1="-48" x2="21" y2="-24" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
        <Line x1="6" y1="-41" x2="26" y2="-41" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
        <Line x1="5" y1="-35" x2="27" y2="-35" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
        <Line x1="6" y1="-29" x2="26" y2="-29" stroke="rgba(255,255,255,0.45)" strokeWidth="0.9" />
      </G>

      {/* Shuttlecock with Motion Trails */}
      <Path
        d="M236 45 C248 60, 250 82, 238 102"
        stroke="url(#shuttleTrail)"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <Path
        d="M245 41 C257 55, 259 75, 249 94"
        stroke="#FF7A00"
        strokeOpacity="0.65"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <G transform="translate(212, 18) rotate(30)">
        <Path
          d="M10 15 L3 0 L9 1.2 L13 0 L17 1.2 L23 0 L16 15 Z"
          fill="#FFFFFF"
          stroke="#0A2351"
          strokeWidth="0.7"
        />
        <Line x1="10.5" y1="15" x2="7" y2="1" stroke="#0A2351" strokeWidth="0.7" />
        <Line x1="13" y1="15" x2="13" y2="0.5" stroke="#0A2351" strokeWidth="0.7" />
        <Line x1="15.5" y1="15" x2="19" y2="1" stroke="#0A2351" strokeWidth="0.7" />
        <Path d="M9.5 14 L16.5 14 L15.8 17.5 L10.2 17.5 Z" fill="#FF7A00" />
        <Circle cx="13" cy="19.5" r="4" fill="#FFFFFF" />
      </G>
    </Svg>
  );
}

export function SubtlePatternOverlay({ width = 400, height = 800 }) {
  return (
    <View style={StyleSheet.absoluteFill} pointerEvents="none">
      <Svg width={width} height={height} viewBox="0 0 400 800" fill="none">
        {/* Faint Badminton Court Geometry Lines */}
        <Path
          d="M28 80 L372 80 M28 720 L372 720 M200 40 L200 220"
          stroke="#FFFFFF"
          strokeOpacity="0.045"
          strokeWidth="1.5"
        />
        <Circle cx="200" cy="210" r="135" stroke="#FF7A00" strokeOpacity="0.06" strokeWidth="1.2" strokeDasharray="6 8" />
        <Circle cx="200" cy="210" r="165" stroke="#FFFFFF" strokeOpacity="0.04" strokeWidth="1" />

        {/* Subtle Watermark Shuttlecocks */}
        <G transform="translate(26, 95) rotate(-22)" opacity="0.055">
          <Path d="M12 18 L4 0 L12 2 L20 0 L28 2 L34 0 L24 18 Z" fill="#FFFFFF" />
          <Circle cx="18" cy="24" r="5.5" fill="#FFFFFF" />
        </G>
        <G transform="translate(318, 390) rotate(18)" opacity="0.05">
          <Path d="M12 18 L4 0 L12 2 L20 0 L28 2 L34 0 L24 18 Z" fill="#FFFFFF" />
          <Circle cx="18" cy="24" r="5.5" fill="#FFFFFF" />
        </G>
      </Svg>
    </View>
  );
}

export function BottomWaves({ width = 400, accent = '#FF7A00', navy = '#071A3D' }) {
  return (
    <View style={styles.wavesWrap} pointerEvents="none">
      <Svg width={width} height={116} viewBox="0 0 400 116" preserveAspectRatio="none" fill="none">
        {/* Outer Accent Curve */}
        <Path
          d="M0 112 C125 96, 265 62, 400 8 L400 116 L0 116 Z"
          fill={accent}
        />
        {/* Crisp White Inner Curve */}
        <Path
          d="M0 116 C145 104, 280 76, 400 30 L400 116 Z"
          fill="#FFFFFF"
        />
        {/* Deep Navy Bottom Corner Wave */}
        <Path
          d="M92 116 C215 104, 322 82, 400 46 L400 116 Z"
          fill={navy}
        />
        {/* Subtle Shuttlecock Watermark in Bottom-Right Navy Corner */}
        <G transform="translate(324, 62) rotate(-24)" opacity="0.14">
          <Path d="M14 22 L4 0 L12 2 L19 0 L26 2 L34 0 L24 22 Z" fill="#FFFFFF" />
          <Circle cx="19" cy="28" r="6" fill="#FFFFFF" />
        </G>
      </Svg>
    </View>
  );
}

export function CardTopWave({ width = 400 }) {
  return (
    <Svg width={width} height={38} viewBox="0 0 400 38" preserveAspectRatio="none" fill="none">
      <Path
        d="M0 24 C88 2, 200 0, 294 18 C342 27, 376 31, 400 28 L400 38 L0 38 Z"
        fill="#FFFFFF"
      />
    </Svg>
  );
}

export function HeroShuttleBadge({ size = 86, accent = '#FF7A00', navy = '#14213D' }) {
  return (
    <Svg width={size} height={size * 0.78} viewBox="0 0 110 86" fill="none">
      <Defs>
        <LinearGradient id="heroShuttleSwoosh" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.95" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0.22" />
        </LinearGradient>
      </Defs>
      {/* Sweeping Accent Orbit */}
      <Path
        d="M16 42 C8 62, 34 72, 92 52 C42 66, 20 56, 24 38 Z"
        fill="url(#heroShuttleSwoosh)"
      />
      <Path
        d="M20 52 C24 68, 52 74, 98 62 C54 70, 30 64, 26 48 Z"
        fill={accent}
        fillOpacity="0.65"
      />
      {/* Crisp White Shuttlecock */}
      <G transform="translate(34, 8) rotate(28)">
        <Path
          d="M12 26 L2 0 L9 2 L15 0 L21 2 L28 0 L18 26 Z"
          fill="#FFFFFF"
          stroke={navy}
          strokeWidth="0.9"
        />
        <Line x1="12" y1="26" x2="7.5" y2="2" stroke={navy} strokeWidth="1" />
        <Line x1="15" y1="26" x2="15" y2="1" stroke={navy} strokeWidth="1" />
        <Line x1="18" y1="26" x2="22.5" y2="2" stroke={navy} strokeWidth="1" />
        <Path d="M11 24 L19 24 L18 28.5 L12 28.5 Z" fill={accent} />
        <Circle cx="15" cy="32" r="5.5" fill="#FFFFFF" />
      </G>
    </Svg>
  );
}

export function HeroSmashRight({ width = 188, height = 180, accent = '#FF7A00' }) {
  return (
    <Svg width={width} height={height} viewBox="0 0 210 200" fill="none">
      <Defs>
        <LinearGradient id="heroRightSwoosh" x1="0%" y1="100%" x2="100%" y2="0%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.15" />
          <Stop offset="60%" stopColor={accent} stopOpacity="0.95" />
          <Stop offset="100%" stopColor={accent} stopOpacity="1" />
        </LinearGradient>
      </Defs>

      {/* Dynamic Smash Arcs */}
      <Path
        d="M16 184 C118 164, 196 106, 186 24 C188 96, 114 152, 16 176 Z"
        fill="url(#heroRightSwoosh)"
      />
      <Path
        d="M52 190 C138 168, 202 114, 194 42 C194 106, 134 158, 54 182 Z"
        fill={accent}
        fillOpacity="0.6"
      />
      <Path
        d="M96 14 C122 8, 152 14, 168 32"
        stroke="#FFFFFF"
        strokeOpacity="0.45"
        strokeWidth="2"
        strokeLinecap="round"
        strokeDasharray="4 4"
      />

      {/* Top Mini Shuttlecock */}
      <G transform="translate(66, 2) rotate(26)">
        <Path d="M7 11 L2 0 L6 1 L9 0 L12 1 L16 0 L11 11 Z" fill="#FFFFFF" />
        <Path d="M6.5 10.5 L11.5 10.5 L11 12.8 L7 12.8 Z" fill={accent} />
        <Circle cx="9" cy="14.5" r="2.8" fill="#FFFFFF" />
      </G>

      {/* Dynamic Jump-Smash Player Silhouette */}
      <G fill="#FFFFFF">
        <Circle cx="102" cy="48" r="9.2" />
        <Path d="M94 58 C103 57, 112 62, 110 72 C108 84, 102 94, 99 102 L80 100 C82 86, 84 71, 88 61 Z" />
        {/* Balance Arm reaching Left-Up */}
        <Path d="M88 64 C74 66, 62 63, 52 57 L45 53 L48 59 L56 64 C66 70, 77 73, 90 71 Z" />
        {/* Smashing Arm reaching Right-Up */}
        <Path d="M108 63 C121 61, 134 55, 142 44 L147 47 C139 60, 125 68, 108 71 Z" />
        {/* Shorts */}
        <Path d="M80 99 L100 101 L109 122 L91 124 L86 113 L73 122 L63 112 Z" />
        {/* Bent Forward Leg */}
        <Path d="M94 121 C106 128, 118 136, 128 147 L137 154 L129 159 L118 148 C109 139, 98 132, 86 125 Z" />
        <Path d="M129 156 C134 159, 139 156, 141 151 C142 146, 136 144, 131 148 Z" />
        {/* Trailing Leg */}
        <Path d="M68 114 C64 128, 68 142, 78 154 L71 160 C59 146, 54 130, 58 114 Z" />
        <Path d="M71 157 C66 161, 66 167, 72 168 C78 169, 82 163, 79 158 Z" />
      </G>

      {/* Badminton Racket */}
      <G transform="translate(144, 45) rotate(24)">
        <Line x1="0" y1="2" x2="0" y2="-5" stroke={accent} strokeWidth="3.4" strokeLinecap="round" />
        <Line x1="0" y1="-5" x2="0" y2="-22" stroke="#FFFFFF" strokeWidth="2.3" strokeLinecap="round" />
        <Ellipse
          cx="0"
          cy="-36"
          rx="10"
          ry="13.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          fill="rgba(255,255,255,0.08)"
        />
        <Line x1="-4" y1="-47" x2="-4" y2="-25" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
        <Line x1="0" y1="-49" x2="0" y2="-23" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
        <Line x1="4" y1="-47" x2="4" y2="-25" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
        <Line x1="-9" y1="-36" x2="9" y2="-36" stroke="rgba(255,255,255,0.45)" strokeWidth="0.8" />
      </G>
    </Svg>
  );
}

export function MiniShuttleMark({ accent = '#FF7A00', navy = '#14213D' }) {
  return (
    <Svg width={44} height={24} viewBox="0 0 44 24" fill="none">
      <Path d="M4 21 C11 19, 17 15, 23 11" stroke={accent} strokeWidth="2" strokeLinecap="round" />
      <Path d="M8 22 C14 20, 19 17, 24 13" stroke={accent} strokeOpacity="0.55" strokeWidth="1.3" strokeLinecap="round" />
      <G transform="translate(22, 2) rotate(32)">
        <Path d="M6 11 L1 0 L5 1 L7.5 0 L10 1 L14 0 L9 11 Z" fill={navy} />
        <Path d="M5.6 10.5 L9.4 10.5 L9 12.5 L6 12.5 Z" fill={accent} />
        <Circle cx="7.5" cy="14" r="2.5" fill={navy} />
      </G>
    </Svg>
  );
}

const styles = StyleSheet.create({
  wavesWrap: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
  },
});
