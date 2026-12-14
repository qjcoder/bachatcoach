import { useEffect } from 'react';
import { BackHandler, Pressable, StyleSheet, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { AppText } from '@/components/AppText';
import { Button } from '@/components/Button';
import { ModalBackdrop } from '@/components/ModalBackdrop';
import { useFrostedOverlay } from '@/context/BlurOverlayContext';
import { Brand, Radius } from '@/constants/theme';
import { Glass } from '@/components/Glass';
import { useColors } from '@/components/useColorScheme';

export type AppDialogTone = 'success' | 'error' | 'info' | 'warning';

type AppDialogProps = {
  visible: boolean;
  title: string;
  message?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: AppDialogTone;
  destructive?: boolean;
  /** Make Cancel the solid primary action (safer path emphasized). */
  safePrimary?: boolean;
  onConfirm?: () => void;
  onClose: () => void;
};

const TONE_ICON: Record<AppDialogTone, keyof typeof Ionicons.glyphMap> = {
  success: 'checkmark',
  error: 'alert-circle-outline',
  info: 'information-circle-outline',
  warning: 'warning-outline',
};

const TONE_COLOR: Record<AppDialogTone, string> = {
  success: Brand.primary,
  error: Brand.danger,
  info: Brand.primaryDark,
  warning: Brand.secondary,
};

/**
 * Branded center dialog in the root overlay host (same window as the navigator).
 * Avoid RN Modal here — nesting it above Expo `presentation: 'modal'` freezes touches.
 */
export function AppDialog({
  visible,
  title,
  message,
  confirmLabel = 'OK',
  cancelLabel,
  tone = 'info',
  destructive = false,
  safePrimary = false,
  onConfirm,
  onClose,
}: AppDialogProps) {
  const colors = useColors();
  const color = TONE_COLOR[tone];
  const hasCancel = Boolean(cancelLabel);
  const isSuccess = tone === 'success';

  useFrostedOverlay(visible);

  const handleConfirm = () => {
    if (onConfirm) {
      onConfirm();
      return;
    }
    onClose();
  };

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      onClose();
      return true;
    });
    return () => sub.remove();
  }, [visible, onClose]);

  if (!visible) return null;

  return (
    <View style={styles.overlay} pointerEvents="box-none">
      <ModalBackdrop onPress={onClose} />

      <Glass style={styles.card}>
        <Pressable
          onPress={onClose}
          hitSlop={12}
          accessibilityLabel="Close"
          accessibilityRole="button"
          style={[styles.closeBtn, { backgroundColor: colors.field, borderColor: colors.border }]}>
          <Ionicons name="close" size={18} color={colors.muted} />
        </Pressable>

        <View style={styles.iconBlock}>
          {isSuccess ? (
            <View style={[styles.successIcon, { backgroundColor: colors.text }]}>
              <Ionicons name="checkmark" size={30} color={colors.background} />
            </View>
          ) : (
            <View style={[styles.iconWrap, { backgroundColor: colors.field }]}>
              <Ionicons name={TONE_ICON[tone]} size={28} color={color} />
            </View>
          )}
        </View>

        <AppText variant="h2" color={colors.text} style={styles.title}>
          {title}
        </AppText>
        {message ? (
          <AppText variant="bodySmall" color={colors.muted} style={styles.message}>
            {message}
          </AppText>
        ) : (
          <View style={styles.messageSpacer} />
        )}

        {hasCancel ? (
          <View style={styles.actionsRow}>
            {safePrimary ? (
              <>
                <Button
                  title={confirmLabel}
                  onPress={handleConfirm}
                  variant="outline"
                  compact
                  style={{
                    ...styles.actionHalf,
                    ...(destructive ? { borderColor: Brand.danger } : null),
                  }}
                />
                <Button title={cancelLabel!} onPress={onClose} compact style={styles.actionHalf} />
              </>
            ) : (
              <>
                <Button
                  title={cancelLabel!}
                  onPress={onClose}
                  variant="outline"
                  compact
                  style={styles.actionHalf}
                />
                <Button
                  title={confirmLabel}
                  onPress={handleConfirm}
                  compact
                  style={destructive ? styles.actionHalfDestructive : styles.actionHalf}
                />
              </>
            )}
          </View>
        ) : isSuccess ? (
          <Pressable
            onPress={handleConfirm}
            style={({ pressed }) => [styles.donePress, pressed && styles.pressed]}>
            <View style={[styles.doneBtn, { backgroundColor: colors.text }]}>
              <AppText variant="button" color={colors.background}>
                {confirmLabel}
              </AppText>
            </View>
          </Pressable>
        ) : (
          <Button
            title={confirmLabel}
            onPress={handleConfirm}
            compact
            style={destructive ? styles.buttonDestructive : styles.button}
          />
        )}
      </Glass>
    </View>
  );
}

const styles = StyleSheet.create({
  overlay: {
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 28,
    zIndex: 10000,
    elevation: 10000,
  },
  card: {
    width: '100%',
    maxWidth: 340,
    borderRadius: 32,
    paddingHorizontal: 22,
    paddingTop: 26,
    paddingBottom: 20,
    alignItems: 'center',
    zIndex: 2,
  },
  closeBtn: {
    position: 'absolute',
    top: 12,
    end: 12,
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 3,
  },
  iconBlock: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 14,
    minHeight: 72,
  },
  iconWrap: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  successIcon: {
    width: 60,
    height: 60,
    borderRadius: 30,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    textAlign: 'center',
    marginBottom: 8,
    fontSize: 22,
    paddingHorizontal: 20,
  },
  message: {
    textAlign: 'center',
    lineHeight: 20,
    marginBottom: 22,
    paddingHorizontal: 4,
  },
  messageSpacer: { height: 12 },
  button: {
    width: '100%',
    borderRadius: Radius.md,
  },
  buttonDestructive: {
    width: '100%',
    borderRadius: Radius.md,
    backgroundColor: Brand.danger,
  },
  donePress: {
    width: '100%',
    borderRadius: Radius.md,
    overflow: 'hidden',
  },
  doneBtn: {
    minHeight: 50,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    width: '100%',
  },
  actionHalf: {
    flex: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
  },
  actionHalfDestructive: {
    flex: 1,
    borderRadius: Radius.md,
    paddingHorizontal: 10,
    backgroundColor: Brand.danger,
  },
  pressed: { opacity: 0.88 },
});
