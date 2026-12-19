import React, { useMemo, useState } from 'react';
import { Pressable, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  ArrowLeft,
  Bell,
  CheckCheck,
  Sparkles,
  TrendingDown,
} from 'lucide-react-native';
import Animated, {
  FadeInDown,
  interpolate,
  useAnimatedScrollHandler,
  useAnimatedStyle,
  useSharedValue,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { buildNotifications } from '@/components/NotificationSheet';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

export default function NotificationsScreen() {
  const {
    transactions,
    wallets,
    profile,
    readNotifIds,
    markNotifRead,
    markAllNotifsRead,
    theme,
  } = useFinance();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const scrollY = useSharedValue(0);
  const onScroll = useAnimatedScrollHandler({
    onScroll: (e) => {
      scrollY.value = e.contentOffset.y;
    },
  });

  const headerTitleStyle = useAnimatedStyle(() => ({
    opacity: interpolate(scrollY.value, [0, 60], [1, 0.85], 'clamp'),
    transform: [{ translateY: interpolate(scrollY.value, [0, 60], [0, -2], 'clamp') }],
  }));

  const budgetLimit = profile.budgetLimit || 3_000_000;

  const notifications = useMemo(
    () => buildNotifications(transactions, wallets, budgetLimit),
    [transactions, wallets, budgetLimit],
  );

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readNotifIds.includes(n.id)).length,
    [notifications, readNotifIds],
  );

  const items = useMemo(
    () =>
      filter === 'unread'
        ? notifications.filter((n) => !readNotifIds.includes(n.id))
        : notifications,
    [notifications, readNotifIds, filter],
  );

  const handleMarkRead = (id: string) => {
    if (readNotifIds.includes(id)) return;
    Haptics.selectionAsync().catch(() => {});
    markNotifRead(id);
  };

  const handleMarkAllRead = () => {
    Haptics.selectionAsync().catch(() => {});
    markAllNotifsRead(notifications.map((n) => n.id));
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Header */}
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
          backgroundColor: theme.bg,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.back();
            }}
            style={{
              height: 40,
              width: 40,
              borderRadius: 20,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <ArrowLeft size={20} color={theme.text} />
          </Pressable>
          <Animated.View style={headerTitleStyle}>
            <Txt w="extrabold" style={{ fontSize: 20 }}>
              Notifikasi
            </Txt>
            <Txt tone="muted" style={{ fontSize: 12 }}>
              {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
            </Txt>
          </Animated.View>
        </View>

        {unreadCount > 0 && (
          <Pressable
            onPress={handleMarkAllRead}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: 999,
              backgroundColor: theme.surface,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <CheckCheck size={14} color={palette.lime} />
            <Txt w="semibold" tone="lime" style={{ fontSize: 12 }}>
              Baca semua
            </Txt>
          </Pressable>
        )}
      </View>

      {/* Filter Pills */}
      <View style={{ flexDirection: 'row', gap: 8, paddingHorizontal: 20, paddingTop: 14, paddingBottom: 8 }}>
        {(['all', 'unread'] as const).map((f) => {
          const active = filter === f;
          return (
            <Pressable
              key={f}
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setFilter(f);
              }}
              style={{
                paddingHorizontal: 16,
                paddingVertical: 8,
                borderRadius: 999,
                backgroundColor: active ? palette.lime : theme.surface,
                borderWidth: 1,
                borderColor: active ? palette.lime : theme.border,
              }}
            >
              <Txt w="bold" tone={active ? 'onAccent' : 'muted'} style={{ fontSize: 12 }}>
                {f === 'all' ? 'Semua' : `Belum dibaca (${unreadCount})`}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {/* Daftar Notifikasi */}
      <Animated.ScrollView
        onScroll={onScroll}
        scrollEventThrottle={16}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 8, gap: 12 }}
      >
        {items.length === 0 ? (
          <View
            style={{
              marginTop: 40,
              paddingVertical: 48,
              alignItems: 'center',
              backgroundColor: theme.surface,
              borderRadius: 24,
              borderWidth: 1,
              borderColor: theme.border,
            }}
          >
            <Sparkles size={30} color={theme.muted} />
            <Txt w="bold" style={{ marginTop: 10, fontSize: 15 }}>
              Tidak ada notifikasi
            </Txt>
            <Txt tone="muted" style={{ marginTop: 4, fontSize: 13 }}>
              Semua pemberitahuan sudah kamu baca.
            </Txt>
          </View>
        ) : (
          items.map((n, idx) => {
            const unread = !readNotifIds.includes(n.id);
            const Icon =
              n.kind === 'warning'
                ? AlertTriangle
                : n.kind === 'success'
                  ? TrendingDown
                  : Bell;
            const iconBg =
              n.kind === 'warning'
                ? 'rgba(239,68,68,0.16)'
                : n.kind === 'success'
                  ? 'rgba(62,122,18,0.16)'
                  : 'rgba(168,177,250,0.16)';
            const iconColor =
              n.kind === 'warning'
                ? palette.danger
                : n.kind === 'success'
                  ? palette.lime
                  : palette.lavender;

            return (
              <Animated.View key={n.id} entering={FadeInDown.delay(idx * 55).duration(320)}>
                <Pressable
                  onPress={() => handleMarkRead(n.id)}
                  style={{
                    flexDirection: 'row',
                    padding: 16,
                    borderRadius: 22,
                    backgroundColor: theme.surface,
                    borderWidth: 1,
                    borderColor: unread ? palette.lime : theme.border,
                    gap: 12,
                  }}
                >
                  <View
                    style={{
                      width: 44,
                      height: 44,
                      borderRadius: 22,
                      backgroundColor: iconBg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Icon size={20} color={iconColor} />
                  </View>
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                      <Txt w="bold" style={{ fontSize: 15, flex: 1 }} numberOfLines={1}>
                        {n.title}
                      </Txt>
                      <Txt tone="muted" style={{ fontSize: 11, marginLeft: 8 }}>
                        {n.time}
                      </Txt>
                    </View>
                    <Txt tone="muted" style={{ fontSize: 13, marginTop: 4, lineHeight: 19 }}>
                      {n.message}
                    </Txt>
                  </View>
                  {unread && (
                    <View
                      style={{
                        width: 9,
                        height: 9,
                        borderRadius: 5,
                        backgroundColor: palette.lime,
                        marginTop: 6,
                      }}
                    />
                  )}
                </Pressable>
              </Animated.View>
            );
          })
        )}

        <ScreenFooter />
      </Animated.ScrollView>
    </View>
  );
}