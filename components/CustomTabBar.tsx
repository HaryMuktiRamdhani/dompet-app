import React, { useEffect, useState } from 'react';
import { Platform, Pressable, View, type LayoutChangeEvent } from 'react-native';
import { useRouter } from 'expo-router';
import type { BottomTabBarProps } from 'expo-router/js-tabs';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { ArrowLeftRight, ChartCandlestick, House, Plus, User } from 'lucide-react-native';
import Animated, { useAnimatedStyle, useSharedValue, withSpring } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

const TAB_ICONS = {
  index: House,
  transactions: ArrowLeftRight,
  analytics: ChartCandlestick,
  profile: User,
} as const;

type TabName = keyof typeof TAB_ICONS;
const AnimatedPressable = Animated.createAnimatedComponent(Pressable);
const FAB_GAP = 68;
const PILL_PADDING = 6;

export default function CustomTabBar({ state, descriptors, emitter, navigateToTab }: BottomTabBarProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { isDark, theme } = useFinance();
  const [barWidth, setBarWidth] = useState(0);

  const fabScale = useSharedValue(1);
  const indicatorX = useSharedValue(0);

  const tabWidth = barWidth > 0 ? (barWidth - PILL_PADDING * 2 - FAB_GAP) / 4 : 0;

  useEffect(() => {
    if (tabWidth <= 0) return;
    const idx = state.index;
    const x = idx < 2 ? idx * tabWidth : idx * tabWidth + FAB_GAP;
    indicatorX.value = withSpring(x, { damping: 18, stiffness: 220, mass: 0.7 });
  }, [state.index, tabWidth, indicatorX]);

  const indicatorStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: indicatorX.value }],
  }));

  const fabStyle = useAnimatedStyle(() => ({
    transform: [{ scale: fabScale.value }],
  }));

  const onLayoutBar = (e: LayoutChangeEvent) => {
    setBarWidth(e.nativeEvent.layout.width);
  };

  const renderTab = (route: (typeof state.routes)[number], index: number) => {
    const focused = state.index === index;
    const { options } = descriptors[route.key];
    const label = typeof options.title === 'string' ? options.title : route.name;
    const Icon = TAB_ICONS[route.name as TabName] ?? House;
    const color = focused ? theme.accentText : theme.muted;

    return (
      <Pressable
        key={route.key}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
          const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
          if (!focused && !event.defaultPrevented) {
            navigateToTab(route.key);
          }
        }}
        accessibilityRole="button"
        accessibilityLabel={label}
        accessibilityState={{ selected: focused }}
        style={{
          flex: 1,
          alignItems: 'center',
          justifyContent: 'center',
          height: 58,
          zIndex: 2,
        }}
      >
        <Icon size={20} color={color} strokeWidth={focused ? 2.5 : 1.9} />
        <Txt w={focused ? 'bold' : 'medium'} style={{ fontSize: 10, marginTop: 3, color }} numberOfLines={1}>
          {label}
        </Txt>
      </Pressable>
    );
  };

  const routes = state.routes;

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 16, right: 16, bottom: Math.max(insets.bottom, 12) }}
    >
      <View
        onLayout={onLayoutBar}
        style={{
          borderRadius: 34,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: theme.tabBarBorder,
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.5 : 0.12,
          shadowRadius: 22,
          shadowOffset: { width: 0, height: 10 },
          elevation: 16,
        }}
      >
        <BlurView
          intensity={Platform.OS === 'ios' ? 58 : 80}
          tint={isDark ? 'dark' : 'light'}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            height: 68,
            paddingHorizontal: PILL_PADDING,
            backgroundColor: theme.tabBarBg,
          }}
        >
          {tabWidth > 0 && (
            <Animated.View
              style={[
                indicatorStyle,
                {
                  position: 'absolute',
                  left: PILL_PADDING,
                  width: tabWidth - 4,
                  marginLeft: 2,
                  height: 50,
                  borderRadius: 25,
                  backgroundColor: theme.accentSoft,
                  borderWidth: 1,
                  borderColor: isDark ? 'rgba(77,163,30,0.28)' : 'rgba(62,122,18,0.20)',
                },
              ]}
            />
          )}

          {routes.slice(0, 2).map((r, i) => renderTab(r, i))}
          <View style={{ width: FAB_GAP }} />
          {routes.slice(2).map((r, i) => renderTab(r, i + 2))}
        </BlurView>
      </View>

      <AnimatedPressable
        onPressIn={() => {
          fabScale.value = withSpring(0.88, { damping: 14, stiffness: 300 });
        }}
        onPressOut={() => {
          fabScale.value = withSpring(1, { damping: 14, stiffness: 300 });
        }}
        onPress={() => {
          Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});
          router.push('/add-transaction?type=expense');
        }}
        accessibilityRole="button"
        accessibilityLabel="Tambah transaksi"
        style={[
          fabStyle,
          {
            position: 'absolute',
            top: -18,
            alignSelf: 'center',
            width: 58,
            height: 58,
            borderRadius: 29,
            backgroundColor: theme.accent,
            alignItems: 'center',
            justifyContent: 'center',
            borderWidth: 4,
            borderColor: theme.bg,
            shadowColor: theme.accent,
            shadowOpacity: isDark ? 0.45 : 0.30,
            shadowRadius: 14,
            shadowOffset: { width: 0, height: 6 },
            elevation: 14,
          },
        ]}
      >
        <Plus size={27} color="#FFFFFF" strokeWidth={2.8} />
      </AnimatedPressable>
    </View>
  );
}