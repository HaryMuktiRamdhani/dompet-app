import React from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  ArrowLeft,
  ArrowLeftRight,
  Bell,
  ChartPie,
  PlusCircle,
  TrendingUp,
  User,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

export default function MoreScreen() {
  const { theme } = useFinance();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const items = [
    {
      title: 'Catat Pengeluaran',
      desc: 'Tambah transaksi keluar baru',
      icon: PlusCircle,
      color: palette.lime,
      onPress: () => router.push('/add-transaction?type=expense'),
    },
    {
      title: 'Catat Pemasukan',
      desc: 'Tambah gaji atau pemasukan lain',
      icon: TrendingUp,
      color: palette.lime,
      onPress: () => router.push('/add-transaction?type=income'),
    },
    {
      title: 'Transfer Saldo',
      desc: 'Pindahkan saldo antar dompet',
      icon: ArrowLeftRight,
      color: palette.lavender,
      onPress: () => router.push('/add-transaction?type=transfer'),
    },
    {
      title: 'Analitik Keuangan',
      desc: 'Grafik arus kas & top kategori',
      icon: ChartPie,
      color: palette.lavender,
      onPress: () => router.push('/analytics'),
    },
    {
      title: 'Pusat Notifikasi',
      desc: 'Peringatan budget & saldo rendah',
      icon: Bell,
      color: palette.lime,
      onPress: () => router.push('/notifications'),
    },
    {
      title: 'Profil & Kategori',
      desc: 'Edit profil, foto, dan kategori',
      icon: User,
      color: palette.lavender,
      onPress: () => router.push('/profile'),
    },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingBottom: 12,
          paddingHorizontal: 20,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
          borderBottomWidth: 1,
          borderBottomColor: theme.border,
        }}
      >
        <Pressable
          onPress={() => router.back()}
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
        <Txt w="extrabold" style={{ fontSize: 20 }}>
          Menu Lainnya
        </Txt>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 12 }}
      >
        {items.map((item, idx) => {
          const Icon = item.icon;
          return (
            <Animated.View key={item.title} entering={FadeInDown.delay(idx * 45).duration(300)}>
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  item.onPress();
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  padding: 16,
                  borderRadius: 22,
                  backgroundColor: theme.surface,
                  borderWidth: 1,
                  borderColor: theme.border,
                  gap: 14,
                }}
              >
                <View
                  style={{
                    width: 46,
                    height: 46,
                    borderRadius: 23,
                    backgroundColor: theme.bg,
                    borderWidth: 1,
                    borderColor: theme.border,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon size={21} color={item.color} />
                </View>
                <View style={{ flex: 1 }}>
                  <Txt w="bold" style={{ fontSize: 15 }}>
                    {item.title}
                  </Txt>
                  <Txt tone="muted" style={{ fontSize: 12, marginTop: 2 }}>
                    {item.desc}
                  </Txt>
                </View>
              </Pressable>
            </Animated.View>
          );
        })}

        <ScreenFooter />
      </ScrollView>
    </View>
  );
}