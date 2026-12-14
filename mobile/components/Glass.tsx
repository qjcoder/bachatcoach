import { type ReactNode } from 'react';
import { Platform, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { BlurView } from 'expo-blur';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { useColorScheme } from '@/components/useColorScheme';

/**
 * One surface for every floating control (tab bar, sheets, dialogs, pills).
 *
 *  - iOS 26+ build  → native Liquid Glass (UIGlassEffect)
 *  - older iOS      → system blur material
 *  - Android / web  → quiet translucent solid (no fake blur)
 *
 * Screens never branch on platform — they just render <Glass>.
 * Use it for things that float over content, not for ordinary cards.
 */
export const hasLiquidGlass = Platform.OS === 'ios' && safeLiquidGlass();

function safeLiquidGlass() {
  try {
    return isLiquidGlassAvailable();
  } catch {
    return false;
  }
}

type GlassProps = {
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
  /** 'regular' is legible over content; 'clear' is more transparent. */
  variant?: 'regular' | 'clear';
  /** Reacts to touches (iOS 26 only). */
  interactive?: boolean;
  /** Subtle tint for the glass, e.g. an accent button. Keep it rare. */
  tintColor?: string;
  pointerEvents?: ViewStyle['pointerEvents'];
};

export function Glass({
  children,
  style,
  variant = 'regular',
  interactive,
  tintColor,
  pointerEvents,
}: GlassProps) {
  const dark = useColorScheme() === 'dark';

  if (hasLiquidGlass) {
    return (
      <GlassView
        glassEffectStyle={variant}
        // The app has its own light/dark toggle, so don't rely on the system scheme.
        colorScheme={dark ? 'dark' : 'light'}
        isInteractive={interactive}
        tintColor={tintColor}
        pointerEvents={pointerEvents}
        style={style}>
        {children}
      </GlassView>
    );
  }

  if (Platform.OS === 'ios') {
    return (
      <BlurView
        intensity={variant === 'clear' ? 35 : 70}
        tint={dark ? 'systemChromeMaterialDark' : 'systemChromeMaterialLight'}
        pointerEvents={pointerEvents}
        style={[styles.clip, dark ? styles.edgeDark : styles.edgeLight, style]}>
        {children}
      </BlurView>
    );
  }

  return (
    <View
      pointerEvents={pointerEvents}
      style={[styles.clip, dark ? styles.solidDark : styles.solidLight, style]}>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  clip: { overflow: 'hidden' },
  edgeLight: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(0,0,0,0.08)' },
  edgeDark: { borderWidth: StyleSheet.hairlineWidth, borderColor: 'rgba(255,255,255,0.14)' },
  solidLight: {
    backgroundColor: 'rgba(247,246,243,0.97)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(0,0,0,0.08)',
  },
  solidDark: {
    backgroundColor: 'rgba(27,28,31,0.97)',
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: 'rgba(255,255,255,0.12)',
  },
});
