import React, { type ComponentRef, useMemo, useRef, useState } from 'react';
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  type StyleProp,
  Switch,
  View,
  type ViewStyle,
} from 'react-native';
import { useRouter } from 'expo-router';
import { BlurView } from 'expo-blur';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  ArrowDownLeft,
  ArrowUpRight,
  Bell,
  ChevronRight,
  Cloud,
  Eye,
  EyeOff,
  Globe,
  Lock,
  Pencil,
  Settings,
  ShieldCheck,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import EditProfileModal, { type LocalProfile } from '@/components/EditProfileModal';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

function GlassCard({
  children,
  isDark,
  style,
}: {
  children: React.ReactNode;
  isDark: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  return (
    <View
      style={[
        {
          borderRadius: 24,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: isDark ? 'rgba(255,255,255,0.12)' : 'rgba(15,23,42,0.08)',
          shadowColor: '#000',
          shadowOpacity: isDark ? 0.35 : 0.08,
          shadowRadius: 16,
          shadowOffset: { width: 0, height: 8 },
          elevation: 6,
        },
        style,
      ]}
    >
      <BlurView
        intensity={Platform.OS === 'ios' ? 45 : 65}
        tint={isDark ? 'dark' : 'light'}
        style={{
          backgroundColor: isDark
            ? 'rgba(24, 25, 32, 0.72)'
            : 'rgba(255, 255, 255, 0.86)',
        }}
      >
        {children}
      </BlurView>
    </View>
  );
}

export default function ProfileScreen() {
  const {
    theme,
    isDark,
    profile,
    updateProfile,
    transactions,
    wallets,
    totalBalance,
    formatMoney,
    hideBalances,
    setHideBalances,
    appLock,
    cloudSync,
    dailyReminder,
    language,
    setLanguage,
    t,
  } = useFinance();

  const insets = useSafeAreaInsets();
  const router = useRouter();
  const scrollRef = useRef<ComponentRef<typeof ScrollView>>(null);
  const [editProfileOpen, setEditProfileOpen] = useState(false);

  const isEn = language === 'en';

  // Warna aksen hijau disamakan persis dengan CustomTabBar
  const accentColor = isDark ? palette.lime : theme.accentText;
  const onAccentColor = isDark ? palette.onAccent : '#FFFFFF';
  const accentSoftBg = isDark ? 'rgba(181,242,97,0.14)' : theme.accentSoft;
  const accentSoftBorder = isDark
    ? 'rgba(181,242,97,0.28)'
    : 'rgba(22,163,74,0.22)';

  const handleSaveProfile = (next: LocalProfile) => {
    updateProfile(next);
  };

  const monthStats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    let income = 0;
    let expense = 0;
    let txCount = 0;

    for (const tx of transactions) {
      const d = new Date(tx.date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        txCount += 1;
        if (tx.type === 'income') income += tx.amount;
        if (tx.type === 'expense') expense += tx.amount;
      }
    }

    const net = income - expense;
    const savingsRate =
      income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;

    return { income, expense, net, savingsRate, txCount };
  }, [transactions]);

  const budgetLimit = profile.budgetLimit > 0 ? profile.budgetLimit : 3_000_000;
  const rawBudgetPct = Math.round((monthStats.expense / budgetLimit) * 100);
  const budgetPct = Math.min(100, rawBudgetPct);
  const remainingBudget = Math.max(0, budgetLimit - monthStats.expense);

  const budgetColor =
    rawBudgetPct >= 100
      ? theme.dangerText
      : rawBudgetPct >= 80
        ? palette.warning
        : accentColor;

  const walletGroups = useMemo(() => {
    const cash = wallets.filter((w) => w.group === 'cash').length;
    const ewallet = wallets.filter((w) => w.group === 'ewallet').length;
    const bank = wallets.filter((w) => w.group === 'bank').length;
    return { cash, ewallet, bank };
  }, [wallets]);

  const toggleLanguage = () => {
    Haptics.selectionAsync().catch(() => {});
    setLanguage(language === 'id' ? 'en' : 'id');
  };

  const switchTrack = {
    false: isDark ? '#374151' : '#CBD5E1',
    true: accentColor,
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        contentContainerStyle={{
          paddingTop: insets.top + 14,
          paddingBottom: 110,
        }}
        showsVerticalScrollIndicator={false}
      >
        {/* Header */}
        <Animated.View
          entering={FadeInDown.duration(280)}
          style={{
            paddingHorizontal: 20,
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <Txt w="extrabold" style={{ fontSize: 26, color: theme.text }}>
              {t.profileTitle}
            </Txt>
            <Txt style={{ fontSize: 12, color: theme.muted, marginTop: 2 }}>
              {isEn ? 'Account & financial overview' : 'Ringkasan akun & kontrol finansial'}
            </Txt>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/settings');
            }}
            style={({ pressed }) => ({
              height: 44,
              width: 44,
              borderRadius: 22,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: isDark ? 'rgba(255,255,255,0.14)' : 'rgba(15,23,42,0.08)',
              transform: [{ scale: pressed ? 0.92 : 1 }],
            })}
          >
            <BlurView
              intensity={Platform.OS === 'ios' ? 40 : 60}
              tint={isDark ? 'dark' : 'light'}
              style={{
                flex: 1,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: isDark
                  ? 'rgba(24,25,32,0.72)'
                  : 'rgba(255,255,255,0.86)',
              }}
            >
              <Settings size={20} color={theme.text} />
            </BlurView>
          </Pressable>
        </Animated.View>

        {/* Hero Profile Card */}
        <Animated.View
          entering={FadeInDown.delay(50).duration(320)}
          style={{ paddingHorizontal: 20, marginTop: 16 }}
        >
          <LinearGradient
            colors={theme.heroColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 28,
              padding: 20,
              borderWidth: 1,
              borderColor: accentSoftBorder,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {profile.photoUri ? (
                <Image
                  source={{ uri: profile.photoUri }}
                  style={{
                    height: 62,
                    width: 62,
                    borderRadius: 31,
                    borderWidth: 2,
                    borderColor: accentColor,
                  }}
                />
              ) : (
                <View
                  style={{
                    height: 62,
                    width: 62,
                    borderRadius: 31,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: accentColor,
                  }}
                >
                  <Txt
                    w="extrabold"
                    style={{ fontSize: 25, color: onAccentColor }}
                  >
                    {profile.name.charAt(0).toUpperCase()}
                  </Txt>
                </View>
              )}

              <View style={{ marginLeft: 14, flex: 1 }}>
                <Txt
                  w="extrabold"
                  style={{ fontSize: 19, color: theme.heroText }}
                  numberOfLines={1}
                >
                  {profile.name}
                </Txt>
                <Txt
                  style={{ fontSize: 12, color: theme.heroMuted, marginTop: 2 }}
                  numberOfLines={2}
                >
                  {profile.bio}
                </Txt>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 5,
                    marginTop: 6,
                    alignSelf: 'flex-start',
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: accentSoftBg,
                    borderWidth: 1,
                    borderColor: accentSoftBorder,
                  }}
                >
                  <ShieldCheck size={12} color={accentColor} />
                  <Txt w="bold" style={{ fontSize: 10, color: accentColor }}>
                    {isEn ? 'Personal Account' : 'Akun Pribadi Aktif'}
                  </Txt>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setEditProfileOpen(true);
                }}
                style={({ pressed }) => ({
                  height: 38,
                  width: 38,
                  borderRadius: 19,
                  backgroundColor: accentSoftBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  borderWidth: 1,
                  borderColor: accentSoftBorder,
                  transform: [{ scale: pressed ? 0.92 : 1 }],
                })}
              >
                <Pencil size={16} color={accentColor} />
              </Pressable>
            </View>

            {/* Quick Stat Pills */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 18 }}>
              <View
                style={{
                  flex: 1.4,
                  borderRadius: 16,
                  paddingVertical: 10,
                  paddingHorizontal: 12,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <Txt style={{ color: theme.heroMuted, fontSize: 10 }}>
                  {isEn ? 'Total Balance' : 'Total Saldo'}
                </Txt>
                <Txt
                  w="extrabold"
                  style={{ color: accentColor, fontSize: 14, marginTop: 2 }}
                  numberOfLines={1}
                >
                  {formatMoney(totalBalance)}
                </Txt>
              </View>

              <View
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 10,
                  alignItems: 'center',
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <Txt w="extrabold" style={{ color: theme.heroText, fontSize: 15 }}>
                  {wallets.length}
                </Txt>
                <Txt style={{ color: theme.heroMuted, fontSize: 10 }}>
                  {t.wallets}
                </Txt>
              </View>

              <View
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 10,
                  alignItems: 'center',
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <Txt w="extrabold" style={{ color: theme.heroText, fontSize: 15 }}>
                  {transactions.length}
                </Txt>
                <Txt style={{ color: theme.heroMuted, fontSize: 10 }}>
                  {t.transactions}
                </Txt>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Section 1: Kesehatan Finansial Bulan Ini (Glass Card) */}
        <Animated.View
          entering={FadeInDown.delay(90).duration(340)}
          style={{ paddingHorizontal: 20, marginTop: 22 }}
        >
          <Txt
            w="bold"
            style={{
              fontSize: 11,
              color: theme.muted,
              letterSpacing: 0.9,
              marginBottom: 8,
              marginLeft: 4,
            }}
          >
            {isEn ? 'FINANCIAL HEALTH' : 'KESEHATAN FINANSIAL BULAN INI'}
          </Txt>

          <GlassCard isDark={isDark}>
            <View style={{ padding: 16 }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View
                    style={{
                      width: 34,
                      height: 34,
                      borderRadius: 12,
                      backgroundColor: accentSoftBg,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <TrendingUp size={17} color={accentColor} />
                  </View>
                  <View>
                    <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                      {isEn ? 'Savings Rate' : 'Rasio Tabungan'}
                    </Txt>
                    <Txt style={{ fontSize: 11, color: theme.muted }}>
                      {monthStats.txCount}{' '}
                      {isEn ? 'transactions this month' : 'transaksi tercatat bulan ini'}
                    </Txt>
                  </View>
                </View>

                <View
                  style={{
                    paddingHorizontal: 10,
                    paddingVertical: 5,
                    borderRadius: 999,
                    backgroundColor: accentSoftBg,
                    borderWidth: 1,
                    borderColor: accentSoftBorder,
                  }}
                >
                  <Txt w="extrabold" style={{ fontSize: 13, color: accentColor }}>
                    {monthStats.savingsRate}%
                  </Txt>
                </View>
              </View>

              <View style={{ flexDirection: 'row', gap: 10, marginTop: 14 }}>
                <View
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    padding: 12,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(15,23,42,0.04)',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <ArrowDownLeft size={13} color={accentColor} />
                    <Txt style={{ fontSize: 11, color: theme.muted }}>{t.income}</Txt>
                  </View>
                  <Txt
                    w="extrabold"
                    style={{ fontSize: 14, color: theme.text, marginTop: 4 }}
                    numberOfLines={1}
                  >
                    {formatMoney(monthStats.income)}
                  </Txt>
                </View>

                <View
                  style={{
                    flex: 1,
                    borderRadius: 16,
                    padding: 12,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.04)'
                      : 'rgba(15,23,42,0.04)',
                  }}
                >
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
                    <ArrowUpRight size={13} color={theme.dangerText} />
                    <Txt style={{ fontSize: 11, color: theme.muted }}>{t.expense}</Txt>
                  </View>
                  <Txt
                    w="extrabold"
                    style={{ fontSize: 14, color: theme.text, marginTop: 4 }}
                    numberOfLines={1}
                  >
                    {formatMoney(monthStats.expense)}
                  </Txt>
                </View>
              </View>

              {/* Progress Budget Bulanan */}
              <View style={{ marginTop: 14 }}>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <Txt w="semibold" style={{ fontSize: 12, color: theme.text }}>
                    {isEn ? 'Monthly Budget Usage' : 'Pemakaian Budget Bulanan'}
                  </Txt>
                  <Txt w="bold" style={{ fontSize: 12, color: budgetColor }}>
                    {rawBudgetPct}%
                  </Txt>
                </View>
                <View
                  style={{
                    height: 8,
                    borderRadius: 4,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.08)'
                      : 'rgba(15,23,42,0.08)',
                    overflow: 'hidden',
                  }}
                >
                  <View
                    style={{
                      width: `${budgetPct}%`,
                      height: '100%',
                      borderRadius: 4,
                      backgroundColor: budgetColor,
                    }}
                  />
                </View>
                <View
                  style={{
                    flexDirection: 'row',
                    justifyContent: 'space-between',
                    marginTop: 6,
                  }}
                >
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {isEn ? 'Limit:' : 'Batas:'} {formatMoney(budgetLimit)}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {isEn ? 'Left:' : 'Sisa:'} {formatMoney(remainingBudget)}
                  </Txt>
                </View>
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Section 2: Manajemen Keuangan & Privasi (Glass Card) */}
        <Animated.View
          entering={FadeInDown.delay(130).duration(360)}
          style={{ paddingHorizontal: 20, marginTop: 22 }}
        >
          <Txt
            w="bold"
            style={{
              fontSize: 11,
              color: theme.muted,
              letterSpacing: 0.9,
              marginBottom: 8,
              marginLeft: 4,
            }}
          >
            {isEn ? 'FINANCE & PRIVACY' : 'KEUANGAN & PRIVASI'}
          </Txt>

          <GlassCard isDark={isDark}>
            <View style={{ paddingHorizontal: 16 }}>
              {/* Edit Target Budget */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setEditProfileOpen(true);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: accentSoftBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Target size={18} color={accentColor} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'Monthly Budget Target' : 'Target Budget Bulanan'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {formatMoney(budgetLimit)} / {isEn ? 'month' : 'bulan'}
                  </Txt>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>

              {/* Ringkasan Dompet Terhubung */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.push('/(tabs)');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: isDark
                      ? 'rgba(181,164,255,0.14)'
                      : 'rgba(109,40,217,0.10)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Wallet size={18} color={theme.lavenderText} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'Connected Wallets' : 'Dompet & Akun Tersimpan'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {walletGroups.cash} Cash · {walletGroups.ewallet} E-Wallet ·{' '}
                    {walletGroups.bank} Bank
                  </Txt>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>

              {/* Notifikasi & Pengingat */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.push('/notifications');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: isDark
                      ? 'rgba(245,158,11,0.15)'
                      : 'rgba(217,119,6,0.10)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Bell size={18} color={palette.warning} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'Notifications & Alerts' : 'Notifikasi & Pengingat'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {dailyReminder
                      ? isEn
                        ? 'Daily reminder active'
                        : 'Pengingat harian aktif'
                      : isEn
                        ? 'Daily reminder paused'
                        : 'Pengingat harian nonaktif'}
                  </Txt>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>

              {/* Toggle Cepat Sembunyikan Saldo */}
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 12,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(15,23,42,0.06)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  {hideBalances ? (
                    <EyeOff size={18} color={accentColor} />
                  ) : (
                    <Eye size={18} color={theme.muted} />
                  )}
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {t.hideBalances}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {isEn ? 'Mask amounts across screens' : 'Samarkan nominal saldo di layar'}
                  </Txt>
                </View>
                <Switch
                  value={hideBalances}
                  onValueChange={(v) => {
                    Haptics.selectionAsync().catch(() => {});
                    setHideBalances(v);
                  }}
                  trackColor={switchTrack}
                  thumbColor="#FFFFFF"
                />
              </View>
            </View>
          </GlassCard>
        </Animated.View>

        {/* Section 3: Keamanan, Data & Preferensi (Glass Card) */}
        <Animated.View
          entering={FadeInDown.delay(170).duration(380)}
          style={{ paddingHorizontal: 20, marginTop: 22 }}
        >
          <Txt
            w="bold"
            style={{
              fontSize: 11,
              color: theme.muted,
              letterSpacing: 0.9,
              marginBottom: 8,
              marginLeft: 4,
            }}
          >
            {isEn ? 'SECURITY & PREFERENCES' : 'KEAMANAN & PREFERENSI'}
          </Txt>

          <GlassCard isDark={isDark}>
            <View style={{ paddingHorizontal: 16 }}>
              {/* Keamanan Aplikasi */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.push('/settings');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: accentSoftBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Lock size={18} color={accentColor} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {t.appLock}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {appLock
                      ? isEn
                        ? 'Protection enabled'
                        : 'Proteksi aktif'
                      : isEn
                        ? 'Tap Settings to enable'
                        : 'Atur di Pengaturan'}
                  </Txt>
                </View>
                <View
                  style={{
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: appLock
                      ? accentSoftBg
                      : isDark
                        ? 'rgba(255,255,255,0.06)'
                        : 'rgba(15,23,42,0.06)',
                  }}
                >
                  <Txt
                    w="bold"
                    style={{
                      fontSize: 10,
                      color: appLock ? accentColor : theme.muted,
                    }}
                  >
                    {appLock ? (isEn ? 'ON' : 'AKTIF') : 'OFF'}
                  </Txt>
                </View>
              </Pressable>

              {/* Sinkronisasi & Backup */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.push('/settings');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: isDark
                      ? 'rgba(14,165,233,0.14)'
                      : 'rgba(2,132,199,0.10)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Cloud size={18} color="#0284C7" />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'Data Backup & Sync' : 'Backup & Sinkronisasi Data'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {cloudSync
                      ? isEn
                        ? 'Cloud sync enabled'
                        : 'Sinkronisasi cloud aktif'
                      : isEn
                        ? 'Stored locally on device'
                        : 'Tersimpan lokal di perangkat'}
                  </Txt>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>

              {/* Ganti Bahasa Cepat */}
              <Pressable
                onPress={toggleLanguage}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                  borderBottomWidth: 1,
                  borderBottomColor: theme.border,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: isDark
                      ? 'rgba(255,255,255,0.06)'
                      : 'rgba(15,23,42,0.06)',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Globe size={18} color={theme.text} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {t.language}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {language === 'id' ? 'Bahasa Indonesia (IDR)' : 'English (USD)'}
                  </Txt>
                </View>
                <Txt w="bold" style={{ fontSize: 12, color: accentColor }}>
                  {language.toUpperCase()}
                </Txt>
              </Pressable>

              {/* Pengaturan Lengkap */}
              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  router.push('/settings');
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: 14,
                }}
              >
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 12,
                    backgroundColor: accentSoftBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Settings size={18} color={accentColor} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'All Settings' : 'Pengaturan Lengkap'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {isEn
                      ? 'Theme, alerts, reset & app info'
                      : 'Tema, notifikasi, reset data & versi'}
                  </Txt>
                </View>
                <ChevronRight size={18} color={theme.muted} />
              </Pressable>
            </View>
          </GlassCard>
        </Animated.View>

        <ScreenFooter
          onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })}
        />
      </ScrollView>

      <EditProfileModal
        visible={editProfileOpen}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={() => setEditProfileOpen(false)}
      />
    </View>
  );
}