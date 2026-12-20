import React, { type ComponentRef, useMemo, useRef, useState } from 'react';
import { Image, Pressable, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import {
  Bell,
  ChevronRight,
  Cloud,
  Eye,
  EyeOff,
  Globe,
  Lock,
  LogOut,
  Pencil,
  Settings,
  ShieldCheck,
  Target,
  TrendingUp,
  Wallet,
} from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import AnimatedNumber from '@/components/AnimatedNumber';
import ConfirmDialog from '@/components/ConfirmDialog';
import EditProfileModal, { type LocalProfile } from '@/components/EditProfileModal';
import GlassCard from '@/components/GlassCard';
import ScreenFooter from '@/components/ScreenFooter';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

export default function ProfileScreen() {
  const {
    theme,
    isDark,
    profile,
    userEmail,
    logout,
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
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const isEn = language === 'en';

  const handleSaveProfile = (next: LocalProfile) => {
    updateProfile(next);
  };

  const monthStats = useMemo(() => {
    const now = new Date();
    const m = now.getMonth();
    const y = now.getFullYear();

    let income = 0;
    let expense = 0;
    for (const tx of transactions) {
      const d = new Date(tx.date);
      if (d.getMonth() === m && d.getFullYear() === y) {
        if (tx.type === 'income') income += tx.amount;
        if (tx.type === 'expense') expense += tx.amount;
      }
    }
    const net = income - expense;
    const savingsRate = income > 0 ? Math.max(0, Math.round((net / income) * 100)) : 0;
    return { income, expense, savingsRate };
  }, [transactions]);

  const budgetLimit = profile.budgetLimit > 0 ? profile.budgetLimit : 3_000_000;
  const rawBudgetPct = Math.round((monthStats.expense / budgetLimit) * 100);
  const budgetPct = Math.min(100, rawBudgetPct);

  const walletGroups = useMemo(
    () => ({
      cash: wallets.filter((w) => w.group === 'cash').length,
      ewallet: wallets.filter((w) => w.group === 'ewallet').length,
      bank: wallets.filter((w) => w.group === 'bank').length,
    }),
    [wallets],
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <LinearGradient
        colors={[theme.orbSecondary, 'transparent']}
        style={{ position: 'absolute', top: -80, right: -80, width: 280, height: 280, borderRadius: 140 }}
      />

      <ScrollView
        ref={scrollRef}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingTop: insets.top + 14, paddingHorizontal: 20, gap: 18 }}
      >
        {/* Header */}
        <Animated.View
          entering={FadeInDown.duration(280)}
          style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}
        >
          <View>
            <Txt w="extrabold" style={{ fontSize: 25, color: theme.text, letterSpacing: -0.4 }}>
              {t.profileTitle}
            </Txt>
            <Txt style={{ fontSize: 12.5, color: theme.muted, marginTop: 2 }}>
              {isEn ? 'Account & preferences' : 'Akun & kontrol finansial'}
            </Txt>
          </View>

          <Pressable
            onPress={() => {
              Haptics.selectionAsync().catch(() => {});
              router.push('/settings');
            }}
            style={({ pressed }) => ({
              height: 42,
              width: 42,
              borderRadius: 14,
              backgroundColor: theme.glassBg,
              borderWidth: 1,
              borderColor: theme.glassBorder,
              alignItems: 'center',
              justifyContent: 'center',
              opacity: pressed ? 0.72 : 1,
            })}
          >
            <Settings size={19} color={theme.text} />
          </Pressable>
        </Animated.View>

        {/* Executive Hero Profile Card */}
        <Animated.View entering={FadeInDown.delay(40).duration(320)}>
          <LinearGradient
            colors={theme.heroColors}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={{
              borderRadius: 28,
              padding: 20,
              borderWidth: 1,
              borderColor: theme.heroBorder,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center' }}>
              {profile.photoUri ? (
                <Image
                  source={{ uri: profile.photoUri }}
                  style={{
                    height: 60,
                    width: 60,
                    borderRadius: 20,
                    borderWidth: 2,
                    borderColor: theme.accent,
                  }}
                />
              ) : (
                <View
                  style={{
                    height: 60,
                    width: 60,
                    borderRadius: 20,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: theme.accent,
                  }}
                >
                  <Txt w="extrabold" style={{ fontSize: 24, color: '#FFFFFF' }}>
                    {profile.name.charAt(0).toUpperCase()}
                  </Txt>
                </View>
              )}

              <View style={{ marginLeft: 14, flex: 1 }}>
                <Txt w="extrabold" style={{ fontSize: 18, color: theme.heroText }} numberOfLines={1}>
                  {profile.name}
                </Txt>
                <Txt style={{ fontSize: 12, color: theme.heroMuted, marginTop: 2 }} numberOfLines={1}>
                  {userEmail || profile.bio}
                </Txt>
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    marginTop: 6,
                    alignSelf: 'flex-start',
                    paddingHorizontal: 9,
                    paddingVertical: 3,
                    borderRadius: 999,
                    backgroundColor: theme.accentSoft,
                  }}
                >
                  <ShieldCheck size={12} color={theme.accentText} />
                  <Txt w="bold" style={{ fontSize: 10, color: theme.accentText }}>
                    {isEn ? 'Verified Local' : 'Akun Aktif'}
                  </Txt>
                </View>
              </View>

              <Pressable
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  setEditProfileOpen(true);
                }}
                style={{
                  height: 38,
                  width: 38,
                  borderRadius: 13,
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Pencil size={16} color={theme.accentText} />
              </Pressable>
            </View>

            {/* Count-Up Stat Row */}
            <View style={{ flexDirection: 'row', gap: 8, marginTop: 18 }}>
              <View
                style={{
                  flex: 1.5,
                  borderRadius: 16,
                  paddingVertical: 11,
                  paddingHorizontal: 12,
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <Txt style={{ color: theme.heroMuted, fontSize: 10.5 }}>Total Saldo</Txt>
                <AnimatedNumber
                  value={totalBalance}
                  formatter={formatMoney}
                  style={{ color: theme.accentText, fontSize: 14.5, marginTop: 2 }}
                  numberOfLines={1}
                />
              </View>

              <View
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 11,
                  alignItems: 'center',
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <AnimatedNumber
                  value={wallets.length}
                  formatter={(n) => String(n)}
                  style={{ color: theme.heroText, fontSize: 16 }}
                />
                <Txt style={{ color: theme.heroMuted, fontSize: 10 }}>{t.wallets}</Txt>
              </View>

              <View
                style={{
                  flex: 1,
                  borderRadius: 16,
                  paddingVertical: 11,
                  alignItems: 'center',
                  backgroundColor: theme.heroBoxBg,
                  borderWidth: 1,
                  borderColor: theme.heroBoxBorder,
                }}
              >
                <AnimatedNumber
                  value={transactions.length}
                  formatter={(n) => String(n)}
                  style={{ color: theme.heroText, fontSize: 16 }}
                />
                <Txt style={{ color: theme.heroMuted, fontSize: 10 }}>{t.transactions}</Txt>
              </View>
            </View>
          </LinearGradient>
        </Animated.View>

        {/* Savings Rate Card */}
        <Animated.View entering={FadeInDown.delay(80).duration(340)}>
          <GlassCard radius={24} contentStyle={{ padding: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View
                  style={{
                    width: 38,
                    height: 38,
                    borderRadius: 13,
                    backgroundColor: theme.accentSoft,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <TrendingUp size={18} color={theme.accentText} />
                </View>
                <View>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {isEn ? 'Savings Rate' : 'Rasio Tabungan'}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>
                    {isEn ? 'Monthly performance' : 'Performa bulan ini'}
                  </Txt>
                </View>
              </View>
              <AnimatedNumber
                value={monthStats.savingsRate}
                formatter={(n) => `${n}%`}
                style={{ fontSize: 20, color: theme.accentText }}
              />
            </View>

            <View
              style={{
                height: 7,
                borderRadius: 999,
                backgroundColor: isDark ? 'rgba(255,255,255,0.08)' : 'rgba(15,23,42,0.08)',
                marginTop: 14,
                overflow: 'hidden',
              }}
            >
              <View
                style={{
                  width: `${budgetPct}%`,
                  height: '100%',
                  borderRadius: 999,
                  backgroundColor: rawBudgetPct >= 100 ? palette.danger : theme.accentText,
                }}
              />
            </View>
            <Txt style={{ fontSize: 11, color: theme.muted, marginTop: 6 }}>
              Budget terpakai {rawBudgetPct}% dari {formatMoney(budgetLimit)}
            </Txt>
          </GlassCard>
        </Animated.View>

        {/* Menu Keuangan & Privasi */}
        <Animated.View entering={FadeInDown.delay(120).duration(340)}>
          <GlassCard radius={24} contentStyle={{ paddingHorizontal: 16 }}>
            {[
              {
                icon: Target,
                color: theme.accentText,
                title: isEn ? 'Monthly Budget Target' : 'Target Budget Bulanan',
                sub: `${formatMoney(budgetLimit)} / bulan`,
                onPress: () => setEditProfileOpen(true),
              },
              {
                icon: Wallet,
                color: theme.lavenderText,
                title: isEn ? 'Connected Wallets' : 'Dompet Tersimpan',
                sub: `${walletGroups.cash} Cash · ${walletGroups.ewallet} E-Wallet · ${walletGroups.bank} Bank`,
                onPress: () => router.push('/(tabs)'),
              },
              {
                icon: Bell,
                color: palette.warning,
                title: isEn ? 'Notifications & Alerts' : 'Notifikasi & Pengingat',
                sub: dailyReminder ? 'Pengingat harian aktif' : 'Pengingat nonaktif',
                onPress: () => router.push('/notifications'),
              },
            ].map((row) => (
              <Pressable
                key={row.title}
                onPress={() => {
                  Haptics.selectionAsync().catch(() => {});
                  row.onPress();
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
                    backgroundColor: `${row.color}1A`,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <row.icon size={18} color={row.color} />
                </View>
                <View style={{ flex: 1, marginLeft: 12 }}>
                  <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                    {row.title}
                  </Txt>
                  <Txt style={{ fontSize: 11, color: theme.muted }}>{row.sub}</Txt>
                </View>
                <ChevronRight size={17} color={theme.muted} />
              </Pressable>
            ))}

            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 12 }}>
              <View
                style={{
                  width: 38,
                  height: 38,
                  borderRadius: 12,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {hideBalances ? <EyeOff size={18} color={theme.accentText} /> : <Eye size={18} color={theme.muted} />}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                  {t.hideBalances}
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  Samarkan nominal saldo di layar
                </Txt>
              </View>
              <Switch
                value={hideBalances}
                onValueChange={(v) => {
                  Haptics.selectionAsync().catch(() => {});
                  setHideBalances(v);
                }}
                trackColor={{ false: isDark ? '#374151' : '#CBD5E1', true: theme.accent }}
                thumbColor="#FFFFFF"
              />
            </View>
          </GlassCard>
        </Animated.View>

        {/* Keamanan & Sistem */}
        <Animated.View entering={FadeInDown.delay(160).duration(340)}>
          <GlassCard radius={24} contentStyle={{ paddingHorizontal: 16 }}>
            <Pressable
              onPress={() => router.push('/settings')}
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
                  backgroundColor: theme.accentSoft,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Lock size={18} color={theme.accentText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                  {t.appLock}
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  {appLock ? 'Proteksi aktif' : 'Atur di Pengaturan'}
                </Txt>
              </View>
              <ChevronRight size={17} color={theme.muted} />
            </Pressable>

            <Pressable
              onPress={() => router.push('/settings')}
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
                  backgroundColor: `${palette.info}1A`,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Cloud size={18} color={palette.info} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                  Backup & Sinkronisasi
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  {cloudSync ? 'Cloud aktif' : 'Tersimpan lokal di perangkat'}
                </Txt>
              </View>
              <ChevronRight size={17} color={theme.muted} />
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setLanguage(language === 'id' ? 'en' : 'id');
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
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : 'rgba(15,23,42,0.06)',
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
              <Txt w="extrabold" style={{ fontSize: 12, color: theme.accentText }}>
                {language.toUpperCase()}
              </Txt>
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                setLogoutConfirmOpen(true);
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
                  backgroundColor: 'rgba(239,68,68,0.14)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <LogOut size={18} color={palette.danger} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: palette.danger }}>
                  Keluar Akun
                </Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  Kembali ke halaman login
                </Txt>
              </View>
              <ChevronRight size={17} color={palette.danger} />
            </Pressable>
          </GlassCard>
        </Animated.View>

        <ScreenFooter onScrollTop={() => scrollRef.current?.scrollTo({ y: 0, animated: true })} />
      </ScrollView>

      <EditProfileModal
        visible={editProfileOpen}
        profile={profile}
        onSave={handleSaveProfile}
        onClose={() => setEditProfileOpen(false)}
      />

      <ConfirmDialog
        visible={logoutConfirmOpen}
        title="Keluar dari akun?"
        message="Data transaksi yang tersimpan di perangkat tidak akan hilang."
        confirmLabel="Keluar"
        destructive
        onCancel={() => setLogoutConfirmOpen(false)}
        onConfirm={() => {
          setLogoutConfirmOpen(false);
          logout();
          router.replace('/login');
        }}
      />
    </View>
  );
}