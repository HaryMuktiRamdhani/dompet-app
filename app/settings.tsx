import React, { useState } from 'react';
import { Alert, Pressable, ScrollView, Switch, View } from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import {
  Bell,
  BellOff,
  ChevronLeft,
  ChevronRight,
  Cloud,
  EyeOff,
  Globe,
  Info,
  Lock,
  Moon,
  RefreshCw,
  ShieldAlert,
  Sun,
  Trash2,
} from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import ConfirmDialog from '@/components/ConfirmDialog';
import GlassCard from '@/components/GlassCard';
import Txt from '@/components/Txt';
import { palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

export default function SettingsScreen() {
  const {
    theme,
    isDark,
    toggleTheme,
    language,
    setLanguage,
    t,
    cloudSync,
    setCloudSync,
    dailyReminder,
    setDailyReminder,
    budgetAlert,
    setBudgetAlert,
    appLock,
    setAppLock,
    hideBalances,
    setHideBalances,
    resetReadNotifs,
    clearAllTransactions,
  } = useFinance();

  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const switchTrack = {
    false: isDark ? '#374151' : '#CBD5E1',
    true: theme.accent,
  };

  const handleCheckUpdate = () => {
    if (checkingUpdate) return;
    Haptics.selectionAsync().catch(() => {});
    setCheckingUpdate(true);
    setTimeout(() => {
      setCheckingUpdate(false);
      Alert.alert(t.checkUpdate, t.upToDate);
    }, 900);
  };

  const renderSectionTitle = (label: string) => (
    <Txt
      w="bold"
      style={{
        fontSize: 11,
        color: theme.muted,
        letterSpacing: 0.8,
        marginBottom: 8,
        marginLeft: 4,
      }}
    >
      {label}
    </Txt>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View
        style={{
          paddingTop: insets.top + 10,
          paddingHorizontal: 20,
          paddingBottom: 14,
          flexDirection: 'row',
          alignItems: 'center',
          gap: 12,
        }}
      >
        <Pressable
          onPress={() => router.back()}
          style={{
            width: 40,
            height: 40,
            borderRadius: 14,
            backgroundColor: theme.glassBg,
            borderWidth: 1,
            borderColor: theme.glassBorder,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <ChevronLeft size={20} color={theme.text} />
        </Pressable>
        <View style={{ flex: 1 }}>
          <Txt w="extrabold" style={{ fontSize: 20, color: theme.text }}>
            {t.settingsTitle}
          </Txt>
          <Txt style={{ fontSize: 12, color: theme.muted }}>{t.settingsSub}</Txt>
        </View>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingBottom: insets.bottom + 36,
          gap: 20,
        }}
      >
        <View>
          {renderSectionTitle(t.secAppearance)}
          <GlassCard radius={22} contentStyle={{ paddingHorizontal: 14 }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                paddingVertical: 14,
                borderBottomWidth: 1,
                borderBottomColor: theme.border,
              }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                {isDark ? <Moon size={18} color={theme.lavenderText} /> : <Sun size={18} color={palette.warning} />}
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.darkMode}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{isDark ? t.darkModeOn : t.darkModeOff}</Txt>
              </View>
              <Switch
                value={isDark}
                onValueChange={() => {
                  Haptics.selectionAsync().catch(() => {});
                  toggleTheme();
                }}
                trackColor={switchTrack}
                thumbColor="#FFFFFF"
              />
            </View>

            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                setLanguage(language === 'id' ? 'en' : 'id');
              }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Globe size={18} color={theme.accentText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.language}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{language === 'id' ? t.languageSubId : t.languageSubEn}</Txt>
              </View>
              <ChevronRight size={18} color={theme.muted} />
            </Pressable>
          </GlassCard>
        </View>

        <View>
          {renderSectionTitle(t.secNotif)}
          <GlassCard radius={22} contentStyle={{ paddingHorizontal: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Bell size={18} color={theme.accentText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.dailyReminder}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.dailyReminderSub}</Txt>
              </View>
              <Switch value={dailyReminder} onValueChange={setDailyReminder} trackColor={switchTrack} thumbColor="#FFFFFF" />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <ShieldAlert size={18} color={palette.warning} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.budgetAlert}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.budgetAlertSub}</Txt>
              </View>
              <Switch value={budgetAlert} onValueChange={setBudgetAlert} trackColor={switchTrack} thumbColor="#FFFFFF" />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Cloud size={18} color={palette.info} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.cloudSync}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.cloudSyncSub}</Txt>
              </View>
              <Switch value={cloudSync} onValueChange={setCloudSync} trackColor={switchTrack} thumbColor="#FFFFFF" />
            </View>
          </GlassCard>
        </View>

        <View>
          {renderSectionTitle(t.secSecurity)}
          <GlassCard radius={22} contentStyle={{ paddingHorizontal: 14 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Lock size={18} color={theme.lavenderText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.appLock}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.appLockSub}</Txt>
              </View>
              <Switch value={appLock} onValueChange={setAppLock} trackColor={switchTrack} thumbColor="#FFFFFF" />
            </View>

            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <EyeOff size={18} color={theme.muted} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.hideBalances}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.hideBalancesSub}</Txt>
              </View>
              <Switch value={hideBalances} onValueChange={setHideBalances} trackColor={switchTrack} thumbColor="#FFFFFF" />
            </View>
          </GlassCard>
        </View>

        <View>
          {renderSectionTitle(t.secData)}
          <GlassCard radius={22} contentStyle={{ paddingHorizontal: 14 }}>
            <Pressable
              onPress={() => {
                Haptics.selectionAsync().catch(() => {});
                resetReadNotifs();
              }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <BellOff size={18} color={theme.muted} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.resetNotif}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.resetNotifSub}</Txt>
              </View>
              <ChevronRight size={18} color={theme.muted} />
            </Pressable>

            <Pressable
              onPress={() => {
                Haptics.notificationAsync(Haptics.NotificationFeedbackType.Warning).catch(() => {});
                setResetOpen(true);
              }}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: 'rgba(239,68,68,0.12)', alignItems: 'center', justifyContent: 'center' }}>
                <Trash2 size={18} color={theme.dangerText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.dangerText }}>{t.resetData}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.resetDataSub}</Txt>
              </View>
              <ChevronRight size={18} color={theme.muted} />
            </Pressable>

            <Pressable
              onPress={handleCheckUpdate}
              style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.border }}
            >
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <RefreshCw size={18} color={theme.accentText} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.checkUpdate}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>
                  {checkingUpdate ? t.checkingUpdate : `${t.versionPrefix} 1.0.0`}
                </Txt>
              </View>
              <ChevronRight size={18} color={theme.muted} />
            </Pressable>

            <View style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14 }}>
              <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Info size={18} color={theme.muted} />
              </View>
              <View style={{ flex: 1, marginLeft: 12 }}>
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>{t.aboutApp}</Txt>
                <Txt style={{ fontSize: 11, color: theme.muted }}>{t.aboutAppSub}</Txt>
              </View>
            </View>
          </GlassCard>
        </View>
      </ScrollView>

      <ConfirmDialog
        visible={resetOpen}
        title={t.resetData}
        message={t.resetDataSub}
        confirmLabel={t.delete}
        destructive
        onCancel={() => setResetOpen(false)}
        onConfirm={() => {
          clearAllTransactions();
          setResetOpen(false);
        }}
      />
    </View>
  );
}