import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { InkGradient3 } from '@/constants/theme';
import { useColors } from '@/components/useColorScheme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
  compact?: boolean;
  /** Optional leading icon. */
  icon?: keyof typeof Ionicons.glyphMap;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = 'primary', disabled, compact, icon, style }: ButtonProps) {
  const colors = useColors();
  const flat = StyleSheet.flatten(style) || {};
  const accentOverride = typeof flat.borderColor === 'string' ? flat.borderColor : null;
  // A caller-supplied solid background (e.g. destructive red) keeps white text and skips the gradient.
  const customSolid = typeof flat.backgroundColor === 'string';
  const gradient = variant === 'primary' && !customSolid;

  const variantStyle =
    variant === 'primary'
      ? customSolid
        ? null
        : styles.primaryShadow
      : variant === 'secondary'
        ? { backgroundColor: colors.field }
        : [styles.outline, { backgroundColor: 'transparent', borderColor: accentOverride ?? colors.border }];

  const labelColor =
    variant === 'outline'
      ? accentOverride ?? colors.text
      : variant === 'secondary'
        ? colors.text
        : '#FFFFFF';

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        variantStyle,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      {gradient ? (
        <View style={styles.clip} pointerEvents="none">
          <LinearGradient
            colors={[...InkGradient3]}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={StyleSheet.absoluteFill}
          />
        </View>
      ) : null}
      <View style={styles.content}>
        {icon ? <Ionicons name={icon} size={18} color={labelColor} /> : null}
        <AppText
          variant="button"
          color={labelColor}
          numberOfLines={1}
          align="center"
          shrink
          style={styles.buttonText}>
          {title}
        </AppText>
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: 18,
    paddingVertical: 14,
    paddingHorizontal: 22,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 52,
  },
  clip: { ...StyleSheet.absoluteFill, borderRadius: 18, overflow: 'hidden' },
  pressed: { opacity: 0.9, transform: [{ scale: 0.98 }] },
  compact: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    minHeight: 46,
  },
  primaryShadow: {
    shadowColor: '#04261C',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.28,
    shadowRadius: 14,
    elevation: 5,
  },
  outline: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  content: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  buttonText: { textAlign: 'center' },
  disabled: { opacity: 0.5 },
});
