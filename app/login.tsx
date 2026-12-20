import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { ArrowRight, Eye, EyeOff, Lock, Mail, User, Wallet } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import GlassCard from '@/components/GlassCard';
import Txt from '@/components/Txt';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

function GoogleMark() {
  return (
    <Svg width={18} height={18} viewBox="0 0 24 24">
      <Path
        fill="#EA4335"
        d="M12 5c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 1.79 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84C6.71 7.31 9.14 5 12 5z"
      />
      <Path
        fill="#4285F4"
        d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58l3.71 2.88c2.16-1.99 3.71-4.93 3.71-8.7z"
      />
      <Path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z"
      />
      <Path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.71-2.88c-.98.66-2.23 1.06-3.57 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
    </Svg>
  );
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen() {
  const { theme, isDark, login } = useFinance();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = () => {
    setErrorMsg('');
    const cleanEmail = email.trim();

    if (mode === 'register' && name.trim().length < 2) {
      setErrorMsg('Nama lengkap minimal 2 karakter.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    if (!cleanEmail || !EMAIL_REGEX.test(cleanEmail)) {
      setErrorMsg('Masukkan alamat email yang valid.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    if (password.length < 6) {
      setErrorMsg('Password minimal 6 karakter.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }
    if (mode === 'register' && password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    login(cleanEmail, mode === 'register' ? name.trim() : undefined);
    router.replace('/(tabs)');
  };

  const handleGooglePress = () => {
    Haptics.selectionAsync().catch(() => {});
    Alert.alert(
      'Google Sign-In',
      'Slot tombol Google sudah siap. Hubungkan dengan Supabase Auth / Firebase OAuth saat backend sudah aktif.',
      [{ text: 'Mengerti' }],
    );
  };

  const inputWrap = {
    height: 52,
    borderRadius: 16,
    paddingHorizontal: 14,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 10,
    backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.04)',
    borderWidth: 1,
    borderColor: theme.border,
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      {/* Ambient Orbs */}
      <LinearGradient
        colors={[theme.orbPrimary, 'transparent']}
        style={{
          position: 'absolute',
          top: -80,
          right: -60,
          width: 300,
          height: 300,
          borderRadius: 150,
        }}
      />
      <LinearGradient
        colors={[theme.orbSecondary, 'transparent']}
        style={{
          position: 'absolute',
          bottom: -100,
          left: -80,
          width: 320,
          height: 320,
          borderRadius: 160,
        }}
      />

      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: 20,
            paddingTop: insets.top + 24,
            paddingBottom: insets.bottom + 28,
          }}
        >
          <Animated.View entering={FadeInDown.duration(360)} style={{ alignItems: 'center', marginBottom: 26 }}>
            <View
              style={{
                width: 66,
                height: 66,
                borderRadius: 22,
                backgroundColor: theme.accent,
                alignItems: 'center',
                justifyContent: 'center',
                shadowColor: theme.accent,
                shadowOpacity: 0.35,
                shadowRadius: 18,
                shadowOffset: { width: 0, height: 8 },
                elevation: 12,
              }}
            >
              <Wallet size={30} color="#FFFFFF" strokeWidth={2.2} />
            </View>
            <Txt w="extrabold" style={{ fontSize: 28, color: theme.text, marginTop: 14, letterSpacing: -0.5 }}>
              {mode === 'login' ? 'Selamat Datang' : 'Buat Akun Baru'}
            </Txt>
            <Txt style={{ fontSize: 13.5, color: theme.muted, marginTop: 4, textAlign: 'center' }}>
              {mode === 'login'
                ? 'Masuk untuk memantau saldo & arus kas kamu'
                : 'Mulai catat keuangan dengan rapi dan aman'}
            </Txt>
          </Animated.View>

          <Animated.View entering={FadeInDown.delay(70).duration(380)}>
            <GlassCard radius={28} contentStyle={{ padding: 20 }}>
              {/* Mode Switch */}
              <View
                style={{
                  flexDirection: 'row',
                  borderRadius: 14,
                  padding: 4,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(15,23,42,0.05)',
                  marginBottom: 18,
                }}
              >
                {(['login', 'register'] as const).map((m) => {
                  const active = mode === m;
                  return (
                    <Pressable
                      key={m}
                      onPress={() => {
                        Haptics.selectionAsync().catch(() => {});
                        setMode(m);
                        setErrorMsg('');
                      }}
                      style={{
                        flex: 1,
                        height: 38,
                        borderRadius: 11,
                        backgroundColor: active ? theme.accent : 'transparent',
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Txt w="bold" style={{ fontSize: 13, color: active ? '#FFFFFF' : theme.muted }}>
                        {m === 'login' ? 'Masuk' : 'Daftar'}
                      </Txt>
                    </Pressable>
                  );
                })}
              </View>

              <View style={{ gap: 12 }}>
                {mode === 'register' && (
                  <View style={inputWrap}>
                    <User size={18} color={theme.muted} />
                    <TextInput
                      value={name}
                      onChangeText={setName}
                      placeholder="Nama lengkap"
                      placeholderTextColor={theme.muted}
                      style={{
                        flex: 1,
                        fontFamily: fonts.medium,
                        fontSize: 14,
                        color: theme.text,
                      }}
                    />
                  </View>
                )}

                <View style={inputWrap}>
                  <Mail size={18} color={theme.muted} />
                  <TextInput
                    value={email}
                    onChangeText={setEmail}
                    placeholder="Alamat email"
                    placeholderTextColor={theme.muted}
                    autoCapitalize="none"
                    keyboardType="email-address"
                    style={{
                      flex: 1,
                      fontFamily: fonts.medium,
                      fontSize: 14,
                      color: theme.text,
                    }}
                  />
                </View>

                <View style={inputWrap}>
                  <Lock size={18} color={theme.muted} />
                  <TextInput
                    value={password}
                    onChangeText={setPassword}
                    placeholder="Password (min. 6 karakter)"
                    placeholderTextColor={theme.muted}
                    secureTextEntry={!showPass}
                    style={{
                      flex: 1,
                      fontFamily: fonts.medium,
                      fontSize: 14,
                      color: theme.text,
                    }}
                  />
                  <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={8}>
                    {showPass ? (
                      <EyeOff size={18} color={theme.muted} />
                    ) : (
                      <Eye size={18} color={theme.muted} />
                    )}
                  </Pressable>
                </View>

                {mode === 'register' && (
                  <View style={inputWrap}>
                    <Lock size={18} color={theme.muted} />
                    <TextInput
                      value={confirmPassword}
                      onChangeText={setConfirmPassword}
                      placeholder="Ulangi password"
                      placeholderTextColor={theme.muted}
                      secureTextEntry={!showPass}
                      style={{
                        flex: 1,
                        fontFamily: fonts.medium,
                        fontSize: 14,
                        color: theme.text,
                      }}
                    />
                  </View>
                )}
              </View>

              {errorMsg ? (
                <View
                  style={{
                    marginTop: 12,
                    paddingHorizontal: 12,
                    paddingVertical: 9,
                    borderRadius: 12,
                    backgroundColor: 'rgba(239,68,68,0.12)',
                    borderWidth: 1,
                    borderColor: 'rgba(239,68,68,0.30)',
                  }}
                >
                  <Txt w="semibold" style={{ fontSize: 12, color: palette.danger }}>
                    {errorMsg}
                  </Txt>
                </View>
              ) : null}

              <Pressable
                onPress={handleSubmit}
                style={({ pressed }) => ({
                  marginTop: 18,
                  height: 52,
                  borderRadius: 16,
                  backgroundColor: theme.accent,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: pressed ? 0.88 : 1,
                })}
              >
                <Txt w="extrabold" style={{ fontSize: 15, color: '#FFFFFF' }}>
                  {mode === 'login' ? 'Masuk Sekarang' : 'Buat Akun'}
                </Txt>
                <ArrowRight size={18} color="#FFFFFF" strokeWidth={2.5} />
              </Pressable>

              {/* Divider */}
              <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 18, gap: 10 }}>
                <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
                <Txt style={{ fontSize: 11.5, color: theme.muted }}>atau lanjutkan dengan</Txt>
                <View style={{ flex: 1, height: 1, backgroundColor: theme.border }} />
              </View>

              {/* Slot Tombol Google */}
              <Pressable
                onPress={handleGooglePress}
                style={({ pressed }) => ({
                  height: 50,
                  borderRadius: 16,
                  backgroundColor: isDark ? 'rgba(255,255,255,0.06)' : '#FFFFFF',
                  borderWidth: 1,
                  borderColor: theme.border,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 10,
                  opacity: pressed ? 0.78 : 1,
                })}
              >
                <GoogleMark />
                <Txt w="bold" style={{ fontSize: 14, color: theme.text }}>
                  Lanjutkan dengan Google
                </Txt>
              </Pressable>
            </GlassCard>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}