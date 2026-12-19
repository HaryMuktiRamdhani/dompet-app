import React, { createContext, useCallback, useContext, useRef } from 'react';
import {
  Dimensions,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  StyleSheet,
  View,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { darkTheme, lightTheme } from '@/constants/theme';
import { useFinance } from './FinanceContext';

interface ThemeRevealContextValue {
  triggerThemeTransition: (event?: GestureResponderEvent) => void;
}

const ThemeRevealContext = createContext<ThemeRevealContextValue>({
  triggerThemeTransition: () => {},
});

export function useThemeReveal() {
  return useContext(ThemeRevealContext);
}

const CIRCLE_SIZE = 96;
const ANIM_DURATION = 480;
const FALLBACK_W = Dimensions.get('window').width;
const FALLBACK_H = Dimensions.get('window').height;

export function ThemeRevealProvider({ children }: { children: React.ReactNode }) {
  const { isDark, toggleTheme } = useFinance();

  // Gunakan ref & sharedValue (TANPA useState) agar tidak memicu re-render children
  const sizeRef = useRef({ width: FALLBACK_W, height: FALLBACK_H });
  const busyRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const originX = useSharedValue(FALLBACK_W - 76);
  const originY = useSharedValue(60);
  const waveColor = useSharedValue<string>(lightTheme.bg);
  const scale = useSharedValue(0);
  const opacity = useSharedValue(0);

  const handleLayout = useCallback((e: LayoutChangeEvent) => {
    const { width, height } = e.nativeEvent.layout;
    if (width > 0 && height > 0) {
      sizeRef.current = { width, height };
    }
  }, []);

  const triggerThemeTransition = useCallback(
    (event?: GestureResponderEvent) => {
      if (busyRef.current) return;
      busyRef.current = true;

      const { width, height } = sizeRef.current;
      const x = event?.nativeEvent?.pageX ?? width - 76;
      const y = event?.nativeEvent?.pageY ?? 60;

      const maxX = Math.max(x, width - x);
      const maxY = Math.max(y, height - y);
      const targetScale = ((Math.hypot(maxX, maxY) + 32) * 2) / CIRCLE_SIZE;

      // Update langsung di UI thread (0ms, tanpa React setState)
      originX.value = x;
      originY.value = y;
      waveColor.value = isDark ? lightTheme.bg : darkTheme.bg;
      scale.value = 0.05;
      opacity.value = 0.35;

      scale.value = withTiming(targetScale, {
        duration: ANIM_DURATION,
        easing: Easing.out(Easing.cubic),
      });
      opacity.value = withTiming(0, {
        duration: ANIM_DURATION,
        easing: Easing.out(Easing.quad),
      });

      // Langsung ganti theme tanpa ditunda requestAnimationFrame
      toggleTheme();
      Haptics.selectionAsync().catch(() => {});

      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => {
        busyRef.current = false;
      }, ANIM_DURATION);
    },
    [isDark, toggleTheme, originX, originY, waveColor, scale, opacity],
  );

  const circleStyle = useAnimatedStyle(() => ({
    backgroundColor: waveColor.value,
    left: originX.value - CIRCLE_SIZE / 2,
    top: originY.value - CIRCLE_SIZE / 2,
    opacity: opacity.value,
    transform: [{ scale: scale.value }],
  }));

  return (
    <ThemeRevealContext.Provider value={{ triggerThemeTransition }}>
      <View style={styles.root} onLayout={handleLayout}>
        {children}

        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          <Animated.View style={[styles.circle, circleStyle]} />
        </View>
      </View>
    </ThemeRevealContext.Provider>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  circle: {
    position: 'absolute',
    width: CIRCLE_SIZE,
    height: CIRCLE_SIZE,
    borderRadius: CIRCLE_SIZE / 2,
  },
});