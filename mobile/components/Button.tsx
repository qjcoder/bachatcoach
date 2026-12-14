import { Pressable, StyleSheet, type ViewStyle } from 'react-native';
import { AppText } from '@/components/AppText';
import { Radius } from '@/constants/theme';
import { useColors } from '@/components/useColorScheme';

type ButtonProps = {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline';
  disabled?: boolean;
  compact?: boolean;
  style?: ViewStyle;
};

export function Button({ title, onPress, variant = 'primary', disabled, compact, style }: ButtonProps) {
  const colors = useColors();
  const flat = StyleSheet.flatten(style) || {};
  const accentOverride = typeof flat.borderColor === 'string' ? flat.borderColor : null;
  // A caller-supplied solid background (e.g. destructive red) keeps white text.
  const customSolid = typeof flat.backgroundColor === 'string';
  const variantStyle =
    variant === 'primary'
      ? { backgroundColor: colors.text }
      : variant === 'secondary'
        ? { backgroundColor: colors.field }
        : [styles.outline, { backgroundColor: 'transparent', borderColor: accentOverride ?? colors.border }];
  const labelColor =
    variant === 'outline'
      ? accentOverride ?? colors.text
      : variant === 'secondary'
        ? colors.text
        : customSolid
          ? '#FFFFFF'
          : colors.background;

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        styles.base,
        compact && styles.compact,
        variantStyle,
        pressed && styles.pressed,
        disabled && styles.disabled,
        style,
      ]}>
      <AppText
        variant="button"
        color={labelColor}
        numberOfLines={1}
        align="center"
        shrink
        style={styles.buttonText}>
        {title}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: Radius.md,
    paddingVertical: 14,
    paddingHorizontal: 20,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 50,
  },
  compact: {
    paddingVertical: 13,
    paddingHorizontal: 16,
    minHeight: 48,
  },
  outline: {
    borderWidth: StyleSheet.hairlineWidth * 2,
  },
  buttonText: { textAlign: 'center' },
  pressed: { opacity: 0.88 },
  disabled: { opacity: 0.5 },
});
