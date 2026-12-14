import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * Eases 0 → 1 once on mount (and again when `key` changes). Drives chart
 * entrance animations without needing native-driver support for SVG props.
 */
export function useSweep(key: unknown = 0, duration = 650, delay = 0): number {
  const value = useRef(new Animated.Value(0)).current;
  const [t, setT] = useState(0);

  useEffect(() => {
    value.setValue(0);
    const id = value.addListener(({ value: v }) => setT(v));
    const anim = Animated.timing(value, {
      toValue: 1,
      duration,
      delay,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    anim.start();
    return () => {
      anim.stop();
      value.removeListener(id);
    };
  }, [key, duration, delay, value]);

  return t;
}
