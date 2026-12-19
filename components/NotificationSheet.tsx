import React, { useMemo, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import {
  AlertTriangle,
  Bell,
  CheckCheck,
  Sparkles,
  TrendingDown,
  Wallet as WalletIcon,
  X,
} from 'lucide-react-native';
import Animated, { FadeIn, FadeInDown, SlideInDown } from 'react-native-reanimated';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import { monthKey } from '@/utils/date';
import { formatCurrency } from '@/utils/formatCurrency';
import Txt from './Txt';

export interface AppNotification {
  id: string;
  title: string;
  message: string;
  time: string;
  kind: 'warning' | 'info' | 'success';
}

export function buildNotifications(
  transactions: ReturnType<typeof useFinance>['transactions'],
  wallets: ReturnType<typeof useFinance>['wallets'],
  budgetLimit: number,
): AppNotification[] {
  const list: AppNotification[] = [];
  const now = new Date();
  const currentMonth = monthKey(now);

  const monthExpense = transactions
    .filter((t) => t.type === 'expense' && monthKey(new Date(t.date)) === currentMonth)
    .reduce((sum, t) => sum + t.amount, 0);

  const ratio = budgetLimit > 0 ? monthExpense / budgetLimit : 0;
  if (ratio >= 0.85) {
    list.push({
      id: `budget-high-${currentMonth}`,
      title: 'Peringatan Budget!',
      message: `Pengeluaran bulan ini sudah mencapai ${Math.round(ratio * 100)}% dari batas ${formatCurrency(budgetLimit)}.`,
      time: 'Baru saja',
      kind: 'warning',
    });
  } else if (ratio >= 0.5) {
    list.push({
      id: `budget-mid-${currentMonth}`,
      title: 'Pantau Pengeluaran',
      message: `Kamu sudah menggunakan ${Math.round(ratio * 100)}% budget bulan ini (${formatCurrency(monthExpense)}).`,
      time: 'Hari ini',
      kind: 'info',
    });
  }

  for (const w of wallets) {
    if (w.balance < 100_000) {
      list.push({
        id: `low-wallet-${w.id}`,
        title: `Saldo ${w.name} menipis`,
        message: `Sisa saldo tersisa ${formatCurrency(w.balance)}. Pertimbangkan untuk mengisi ulang.`,
        time: 'Perlu cek',
        kind: 'warning',
      });
    }
  }

  const latest = transactions[0];
  if (latest) {
    list.push({
      id: `latest-tx-${latest.id}`,
      title:
        latest.type === 'income'
          ? 'Pemasukan tercatat'
          : latest.type === 'expense'
            ? 'Pengeluaran tercatat'
            : 'Transfer tercatat',
      message: `${latest.note?.trim() || 'Transaksi'} sebesar ${formatCurrency(latest.amount)}.`,
      time: 'Terakhir',
      kind: 'success',
    });
  }

  list.push({
    id: `daily-tip-${now.toDateString()}`,
    title: 'Tips Keuangan Harian',
    message: 'Jangan lupa catat transaksi kecil seperti kopi atau parkir agar laporan bulanan akurat.',
    time: 'Pengingat',
    kind: 'info',
  });

  return list;
}

interface Props {
  visible: boolean;
  notifications: AppNotification[];
  readIds: string[];
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
  onClose: () => void;
}

export default function NotificationSheet({
  visible,
  notifications,
  readIds,
  onMarkRead,
  onMarkAllRead,
  onClose,
}: Props) {
  const { theme } = useFinance();
  const [filter, setFilter] = useState<'all' | 'unread'>('all');

  const items = useMemo(
    () =>
      filter === 'unread'
        ? notifications.filter((n) => !readIds.includes(n.id))
        : notifications,
    [notifications, readIds, filter],
  );

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;

  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <Animated.View
        entering={FadeIn.duration(200)}
        style={{ flex: 1, backgroundColor: 'rgba(0,0,0,0.6)', justifyContent: 'flex-end' }}
      >
        <Pressable style={{ flex: 1 }} onPress={onClose} />
        <Animated.View
          entering={SlideInDown.springify().damping(20).stiffness(220)}
          style={{
            backgroundColor: theme.surface,
            borderTopLeftRadius: 30,
            borderTopRightRadius: 30,
            paddingHorizontal: 20,
            paddingTop: 14,
            paddingBottom: 28,
            maxHeight: '78%',
            borderTopWidth: 1,
            borderColor: theme.border,
          }}
        >
          <View style={{ alignItems: 'center', marginBottom: 14 }}>
            <View style={{ width: 42, height: 4, borderRadius: 2, backgroundColor: theme.border }} />
          </View>

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 19,
                  backgroundColor: 'rgba(181,242,97,0.16)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Bell size={18} color={palette.lime} />
              </View>
              <View>
                <Txt w="extrabold" style={{ fontSize: 18 }}>
                  Notifikasi
                </Txt>
                <Txt tone="muted" style={{ fontSize: 12 }}>
                  {unreadCount > 0 ? `${unreadCount} belum dibaca` : 'Semua sudah dibaca'}
                </Txt>
              </View>
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
              {unreadCount > 0 && (
                <Pressable
                  onPress={() => {
                    Haptics.selectionAsync().catch(() => {});
                    onMarkAllRead();
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: 12,
                    paddingVertical: 6,
                    borderRadius: 999,
                    backgroundColor: theme.bg,
                  }}
                >
                  <CheckCheck size={14} color={palette.lime} />
                  <Txt w="semibold" tone="lime" style={{ fontSize: 11 }}>
                    Baca semua
                  </Txt>
                </Pressable>
              )}
              <Pressable
                onPress={onClose}
                style={{
                  width: 34,
                  height: 34,
                  borderRadius: 17,
                  backgroundColor: theme.bg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <X size={18} color={theme.text} />
              </Pressable>
            </View>
          </View>

          {/* Filter pills */}
          <View style={{ flexDirection: 'row', gap: 8, marginTop: 14, marginBottom: 12 }}>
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
                    paddingHorizontal: 14,
                    paddingVertical: 7,
                    borderRadius: 999,
                    backgroundColor: active ? palette.lime : theme.bg,
                  }}
                >
                  <Txt w="bold" tone={active ? 'onAccent' : 'muted'} style={{ fontSize: 12 }}>
                    {f === 'all' ? 'Semua' : `Belum dibaca (${unreadCount})`}
                  </Txt>
                </Pressable>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
            {items.length === 0 ? (
              <View style={{ paddingVertical: 40, alignItems: 'center' }}>
                <Sparkles size={28} color={theme.muted} />
                <Txt tone="muted" style={{ marginTop: 8, fontSize: 13 }}>
                  Tidak ada notifikasi di tab ini.
                </Txt>
              </View>
            ) : (
              items.map((n, idx) => {
                const unread = !readIds.includes(n.id);
                const Icon =
                  n.kind === 'warning'
                    ? AlertTriangle
                    : n.kind === 'success'
                      ? TrendingDown
                      : WalletIcon;
                const iconBg =
                  n.kind === 'warning'
                    ? 'rgba(239,68,68,0.16)'
                    : n.kind === 'success'
                      ? 'rgba(181,242,97,0.16)'
                      : 'rgba(168,177,250,0.16)';
                const iconColor =
                  n.kind === 'warning'
                    ? palette.danger
                    : n.kind === 'success'
                      ? palette.lime
                      : palette.lavender;

                return (
                  <Animated.View key={n.id} entering={FadeInDown.delay(idx * 40).duration(250)}>
                    <Pressable
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        onMarkRead(n.id);
                      }}
                      style={{
                        flexDirection: 'row',
                        padding: 14,
                        borderRadius: 20,
                        backgroundColor: theme.bg,
                        borderWidth: 1,
                        borderColor: unread ? palette.lime : theme.border,
                        gap: 12,
                      }}
                    >
                      <View
                        style={{
                          width: 40,
                          height: 40,
                          borderRadius: 20,
                          backgroundColor: iconBg,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Icon size={18} color={iconColor} />
                      </View>
                      <View style={{ flex: 1 }}>
                        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
                          <Txt w="bold" style={{ fontSize: 14, flex: 1 }} numberOfLines={1}>
                            {n.title}
                          </Txt>
                          <Txt tone="muted" style={{ fontSize: 11, marginLeft: 8 }}>
                            {n.time}
                          </Txt>
                        </View>
                        <Txt tone="muted" style={{ fontSize: 12, marginTop: 3, lineHeight: 17 }}>
                          {n.message}
                        </Txt>
                      </View>
                      {unread && (
                        <View
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: 4,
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
          </ScrollView>
        </Animated.View>
      </Animated.View>
    </Modal>
  );
}