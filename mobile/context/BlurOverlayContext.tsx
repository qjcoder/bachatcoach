import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react';
import { Platform, StyleSheet, View } from 'react-native';
import { BlurView } from 'expo-blur';
import { useColorScheme } from '@/components/useColorScheme';
import { DarkChrome } from '@/constants/Colors';

const BlurTargetContext = createContext<RefObject<View | null> | null>(null);
const FrostRegistrarContext = createContext<(active: boolean) => void>(() => {});

/** Portal nodes live outside React state so updating an overlay does not re-render the app tree. */
const portalNodes = new Map<string, ReactNode>();
const portalListeners = new Set<() => void>();
let portalSeq = 0;

function emitPortals() {
  portalListeners.forEach((listener) => listener());
}

function PortalHost({
  onCountChange,
  showContent,
}: {
  onCountChange: (count: number) => void;
  showContent: boolean;
}) {
  const [, setTick] = useState(0);
  const countRef = useRef(0);

  useEffect(() => {
    const onChange = () => {
      setTick((n) => n + 1);
      const next = portalNodes.size;
      if (countRef.current !== next) {
        countRef.current = next;
        onCountChange(next);
      }
    };
    portalListeners.add(onChange);
    onChange();
    return () => {
      portalListeners.delete(onChange);
    };
  }, [onCountChange]);

  if (!showContent) return null;

  return (
    <>
      {[...portalNodes.entries()].map(([id, node]) => (
        <View key={id} style={styles.portal} pointerEvents="box-none">
          {node}
        </View>
      ))}
    </>
  );
}

/**
 * Live backdrop behind dialogs and sheets: a real system blur on iOS (so it keeps
 * up with scrolling/animation) and a neutral dim elsewhere. No screenshots.
 */
function Frost({ active, isDark }: { active: boolean; isDark: boolean }) {
  if (!active) return null;

  return (
    <View style={styles.frost} pointerEvents="auto">
      {Platform.OS === 'ios' ? (
        <BlurView
          intensity={isDark ? 30 : 24}
          tint={isDark ? 'systemUltraThinMaterialDark' : 'systemUltraThinMaterialLight'}
          style={StyleSheet.absoluteFill}
        />
      ) : null}
      <View
        style={[
          StyleSheet.absoluteFill,
          {
            backgroundColor: isDark
              ? DarkChrome.frostVeil
              : Platform.OS === 'ios'
                ? 'rgba(0, 0, 0, 0.18)'
                : 'rgba(0, 0, 0, 0.38)',
          },
        ]}
      />
    </View>
  );
}

/**
 * Wraps app content and hosts full-screen portals (dialogs, sheets) above a live blur.
 */
export function BlurOverlayProvider({
  children,
  overlay,
}: {
  children: ReactNode;
  overlay?: ReactNode;
}) {
  const scheme = useColorScheme() ?? 'light';
  const isDark = scheme === 'dark';
  const blurTargetRef = useRef<View | null>(null);
  const frostCountRef = useRef(0);
  const [frosted, setFrosted] = useState(false);
  const [portalCount, setPortalCount] = useState(0);

  const registerFrost = useCallback((active: boolean) => {
    frostCountRef.current = Math.max(0, frostCountRef.current + (active ? 1 : -1));
    setFrosted(frostCountRef.current > 0);
  }, []);

  /** Root frost paints the dim; keep app interactive under it except via the dismiss hit target. */
  const showFrost = frosted || portalCount > 0;

  return (
    <BlurTargetContext.Provider value={blurTargetRef}>
      <FrostRegistrarContext.Provider value={registerFrost}>
        <View style={styles.root}>
          <View ref={blurTargetRef} style={styles.root} collapsable={false}>
            {children}
          </View>
          <Frost active={showFrost} isDark={isDark} />
          <PortalHost onCountChange={setPortalCount} showContent />
          {/* Dialogs must sit above BottomSheet portals or confirms never receive taps. */}
          <View style={styles.dialogHost} pointerEvents="box-none">
            {overlay}
          </View>
        </View>
      </FrostRegistrarContext.Provider>
    </BlurTargetContext.Provider>
  );
}

export function useBlurTarget() {
  return useContext(BlurTargetContext);
}

/** Keep root frost on while a non-portal overlay (e.g. AppDialog) is visible. */
export function useFrostedOverlay(visible: boolean) {
  const register = useContext(FrostRegistrarContext);
  useEffect(() => {
    if (!visible) return;
    register(true);
    return () => register(false);
  }, [visible, register]);
}

/**
 * Renders children into the root overlay host when `visible`.
 * Same-window portal (works with containedModal screens).
 */
export function AppPortal({ visible, children }: { visible: boolean; children: ReactNode }) {
  const idRef = useRef(`portal-${++portalSeq}`);
  const hasPortalContext = useContext(BlurTargetContext) != null;

  useLayoutEffect(() => {
    const id = idRef.current;
    if (!visible) {
      if (portalNodes.delete(id)) emitPortals();
      return;
    }
    portalNodes.set(id, children);
    emitPortals();
    return () => {
      if (portalNodes.delete(id)) emitPortals();
    };
  }, [visible, children]);

  if (!hasPortalContext && visible) {
    return (
      <View style={styles.portal} pointerEvents="box-none">
        {children}
      </View>
    );
  }

  return null;
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  frost: {
    ...StyleSheet.absoluteFill,
    zIndex: 9000,
    elevation: 9000,
  },
  portal: {
    ...StyleSheet.absoluteFill,
    zIndex: 10000,
    elevation: 10000,
  },
  dialogHost: {
    ...StyleSheet.absoluteFill,
    zIndex: 11000,
    elevation: 11000,
  },
});
