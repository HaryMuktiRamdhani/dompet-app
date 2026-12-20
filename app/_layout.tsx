import '@/constants/i18nConfig';
import React, { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Stack, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Wallet } from 'lucide-react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import Txt from '@/components/Txt';
import { darkTheme } from '@/constants/theme';
import { FinanceProvider, useFinance } from '@/context/FinanceContext';

function AnimatedSplash({ onFinish }: { onFinish: () => void }) {
  const scale = useSharedValue(0.65);
  const logoOpacity = useSharedValue(0);
  const ringScale = useSharedValue(0.9);
  const ringOpacity = useSharedValue(0.6);
  const textY = useSharedValue(16);
  const textOpacity = useSharedValue(0);
  const barProgress = useSharedValue(0);
  const screenOpacity = useSharedValue(1);

  useEffect(() => {
    logoOpacity.value = withTiming(1, { duration: 400 });
    scale.value = withSpring(1, { damping: 14, stiffness: 150 });
    ringScale.value = withRepeat(
      withSequence(
        withTiming(1.36, { duration: 950, easing: Easing.out(Easing.quad) }),
        withTiming(0.9, { duration: 0 }),
      ),
      -1,
      false,
    );
    ringOpacity.value = withRepeat(
      withSequence(
        withTiming(0, { duration: 950, easing: Easing.out(Easing.quad) }),
        withTiming(0.55, { duration: 0 }),
      ),
      -1,
      false,
    );
    textOpacity.value = withDelay(200, withTiming(1, { duration: 380 }));
    textY.value = withDelay(200, withSpring(0, { damping: 16 }));
    barProgress.value = withDelay(
      150,
      withTiming(1, { duration: 1200, easing: Easing.inOut(Easing.cubic) }),
    );

    const t1 = setTimeout(() => {
      screenOpacity.value = withTiming(0, { duration: 340, easing: Easing.out(Easing.quad) });
    }, 1480);
    const t2 = setTimeout(() => {
      onFinish();
    }, 1840);

    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [barProgress, logoOpacity, onFinish, ringOpacity, ringScale, scale, screenOpacity, textOpacity, textY]);

  const containerStyle = useAnimatedStyle(() => ({ opacity: screenOpacity.value }));
  const logoStyle = useAnimatedStyle(() => ({
    opacity: logoOpacity.value,
    transform: [{ scale: scale.value }],
  }));
  const ringStyle = useAnimatedStyle(() => ({
    opacity: ringOpacity.value,
    transform: [{ scale: ringScale.value }],
  }));
  const textStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textY.value }],
  }));
  const barStyle = useAnimatedStyle(() => ({
    transform: [{ scaleX: barProgress.value }],
  }));

  return (
    <Animated.View style={[StyleSheet.absoluteFill, containerStyle, { zIndex: 999 }]}>
      <LinearGradient
        colors={['#0B120C', '#090B0E', '#0F1220']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}
      >
        <View style={{ alignItems: 'center', justifyContent: 'center' }}>
          <Animated.View
            style={[
              ringStyle,
              {
                position: 'absolute',
                width: 108,
                height: 108,
                borderRadius: 54,
                borderWidth: 2,
                borderColor: '#4DA31E',
              },
            ]}
          />
          <Animated.View
            style={[
              logoStyle,
              {
                width: 86,
                height: 86,
                borderRadius: 43,
                backgroundColor: '#3E7A12',
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: '#4DA31E',
                shadowOpacity: 0.45,
                shadowRadius: 22,
                shadowOffset: { width: 0, height: 10 },
                elevation: 16,
              },
            ]}
          >
            <Wallet size={38} color="#FFFFFF" strokeWidth={2.2} />
          </Animated.View>
        </View>

        <Animated.View style={[textStyle, { alignItems: 'center', marginTop: 26 }]}>
          <Txt w="extrabold" style={{ fontSize: 28, color: '#FFFFFF', letterSpacing: -0.5 }}>
            Dompet
          </Txt>
          <Txt style={{ fontSize: 13, color: '#94A3B8', marginTop: 4 }}>
            Kendali keuangan modern
          </Txt>
        </Animated.View>

        <View
          style={{
            position: 'absolute',
            bottom: 84,
            width: 160,
            height: 4,
            borderRadius: 999,
            backgroundColor: 'rgba(255,255,255,0.10)',
            overflow: 'hidden',
          }}
        >
          <Animated.View
            style={[
              barStyle,
              {
                width: '100%',
                height: '100%',
                borderRadius: 999,
                backgroundColor: '#4DA31E',
                transformOrigin: 'left',
              },
            ]}
          />
        </View>
      </LinearGradient>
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