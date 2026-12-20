import '@/constants/i18nConfig';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedProps,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Txt from '@/components/Txt';
import { darkTheme } from '@/constants/theme';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';

const AnimatedPath = Animated.createAnimatedComponent(Path);

// Bentuk bintang asimetris miring mengikuti referensi
const STAR_PATH =
  'M 132 30 L 122 82 L 178 82 L 128 112 L 138 158 L 96 124 L 34 166 L 78 106 L 54 84 L 100 84 Z';
const STAR_PERIMETER = 720;
const APP_NAME = 'Starflow';

function AnimatedLetter({ char, index }: { char: string; index: number }) {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(14);

  useEffect(() => {
    const delay = 820 + index * 55;
    opacity.value = withDelay(delay, withTiming(1, { duration: 280 }));
    translateY.value = withDelay(delay, withSpring(0, { damping: 15, stiffness: 180 }));
  }, [index, opacity, translateY]);

  const style = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={style}>
      <Txt
        w="extrabold"
        style={{
          fontSize: 32,
          color: '#FFFFFF',
          letterSpacing: 1.5,
        }}
      >
        {char}
      </Txt>
    </Animated.View>
  );
}

function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const strokeProgress = useSharedValue(0);
  const fillOpacity = useSharedValue(0);
  const starScale = useSharedValue(0.85);
  const starRotate = useSharedValue(-12);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    // 1. Bintang menggambar border putih
    strokeProgress.value = withTiming(1, {
      duration: 950,
      easing: Easing.inOut(Easing.cubic),
    });

    // 2. Tengah bintang terisi hitam + efek pop halus
    fillOpacity.value = withDelay(650, withTiming(1, { duration: 400 }));
    starScale.value = withDelay(
      620,
      withSequence(
        withSpring(1.08, { damping: 12, stiffness: 180 }),
        withSpring(1, { damping: 14, stiffness: 150 }),
      ),
    );
    starRotate.value = withTiming(0, { duration: 900, easing: Easing.out(Easing.cubic) });

    // 3. Fade out masuk ke aplikasi
    const t1 = setTimeout(() => {
      screenOpacity.value = withTiming(0, { duration: 350, easing: Easing.out(Easing.quad) });
    }, 2050);
    const t2 = setTimeout(() => {
      onFinish();
    }, 2420);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [fillOpacity, onFinish, screenOpacity, starRotate, starScale, strokeProgress]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: screenOpacity.value,
  }));

  const starWrapStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: starScale.value },
      { rotate: `${starRotate.value}deg` },
    ],
  }));

  const animatedPathProps = useAnimatedProps(() => ({
    strokeDashoffset: STAR_PERIMETER * (1 - strokeProgress.value),
    fillOpacity: fillOpacity.value,
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, containerStyle, { zIndex: 999 }]}>
      <View
        style={{
          flex: 1,
          backgroundColor: '#050608',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Animated.View style={starWrapStyle}>
          <Svg width={190} height={190} viewBox="0 0 210 196">
            <AnimatedPath
              d={STAR_PATH}
              stroke="#FFFFFF"
              strokeWidth={5.5}
              strokeLinejoin="round"
              strokeLinecap="round"
              fill="#000000"
              strokeDasharray={STAR_PERIMETER}
              animatedProps={animatedPathProps}
            />
          </Svg>
        </Animated.View>

        <View style={{ flexDirection: 'row', marginTop: 8 }}>
          {APP_NAME.split('').map((char, idx) => (
            <AnimatedLetter key={`${char}-${idx}`} char={char} index={idx} />
          ))}
        </View>
      </View>
    </Animated.View>
  );
}

function RootNavigator() {
  const { isDark, theme, hydrated, isAuthenticated } = useFinance();
  const segments = useSegments();
  const router = useRouter();
  const [showSplash, setShowSplash] = useState(true);

  useEffect(() => {
    if (!hydrated || showSplash) return;
    const inLogin = segments[0] === 'login';
    if (!isAuthenticated && !inLogin) {
      router.replace('/login');
    } else if (isAuthenticated && inLogin) {
      router.replace('/(tabs)');
    }
  }, [hydrated, showSplash, isAuthenticated, segments, router]);

  if (!hydrated) {
    return (
      <View style={{ flex: 1, backgroundColor: darkTheme.bg }}>
        <StatusBar style="light" />
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: theme.bg },
        }}
      >
        <Stack.Screen name="login" options={{ animation: 'fade' }} />
        <Stack.Screen name="(tabs)" options={{ animation: 'fade' }} />
        <Stack.Screen name="settings" />
        <Stack.Screen name="notifications" />
        <Stack.Screen
          name="add-transaction"
          options={{ presentation: 'modal', animation: 'slide_from_bottom' }}
        />
      </Stack>
      {showSplash && <AnimatedSplash onFinish={() => setShowSplash(false)} />}
    </View>
  );
}

export default function RootLayout() {
  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <FinanceProvider>
          <RootNavigator />
        </FinanceProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}