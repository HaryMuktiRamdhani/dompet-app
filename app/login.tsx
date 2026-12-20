import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { useRouter } from 'expo-router';
import * as Haptics from 'expo-haptics';
import { Eye, EyeOff, Lock, Mail, User } from 'lucide-react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';
import Txt from '@/components/Txt';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';

const STARFLOW_ICON = require('@/assets/icon.jpeg');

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
  const { theme, isDark, signInWithEmail, signUpWithEmail, signInWithGoogle } = useFinance();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPass, setShowPass] = useState(false);
  const [focusedField, setFocusedField] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);

  const isRegister = mode === 'register';
  const busy = loading || googleLoading;

  const handleSubmit = async () => {
    if (busy) return;
    setErrorMsg('');
    const cleanEmail = email.trim();

    if (isRegister && name.trim().length < 2) {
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
    if (isRegister && password !== confirmPassword) {
      setErrorMsg('Konfirmasi password tidak cocok.');
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    setLoading(true);
    const res = isRegister
      ? await signUpWithEmail(name, cleanEmail, password)
      : await signInWithEmail(cleanEmail, password);
    setLoading(false);

    if (res.error) {
      setErrorMsg(res.error);
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error).catch(() => {});
      return;
    }

    if (res.needsEmailConfirm) {
      Alert.alert(
        'Cek Email Kamu',
        'Link verifikasi sudah dikirim ke email tersebut. Konfirmasi dulu lalu masuk kembali.',
        [{ text: 'Oke', onPress: () => setMode('login') }],
      );
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.replace('/(tabs)');
  };

  const handleGooglePress = async () => {
    if (busy) return;
    setErrorMsg('');
    setGoogleLoading(true);
    const res = await signInWithGoogle();
    setGoogleLoading(false);

    if (res.error) {
      if (res.error !== 'Login Google dibatalkan.') setErrorMsg(res.error);
      return;
    }

    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    router.replace('/(tabs)');
  };

  const screenBg = isDark ? '#050608' : '#FFFFFF';
  const inputBg = isDark ? '#11141B' : '#F4F5F7';
  const subtleBorder = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)';
  const focusBorder = isDark ? '#FFFFFF' : '#050608';
  const primaryBg = isDark ? '#FFFFFF' : '#050608';
  const primaryText = isDark ? '#050608' : '#FFFFFF';

  const getInputStyle = (field: string) => ({
    height: 54,
    borderRadius: 16,
    paddingHorizontal: 16,
    flexDirection: 'row' as const,
    alignItems: 'center' as const,
    gap: 12,
    backgroundColor: inputBg,
    borderWidth: 1.5,
    borderColor: focusedField === field ? focusBorder : 'transparent',
  });

  return (
    <View style={{ flex: 1, backgroundColor: screenBg }}>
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
            paddingHorizontal: 26,
            paddingTop: insets.top + 20,
            paddingBottom: insets.bottom + 24,
          }}
        >
          {/* LOGO & TITLE */}
          <Animated.View
            entering={FadeInDown.duration(320)}
            style={{ alignItems: 'center', marginBottom: 32 }}
          >
            <View
              style={{
                width: 72,
                height: 72,
                borderRadius: 20,
                overflow: 'hidden',
                borderWidth: 1,
                borderColor: subtleBorder,
                backgroundColor: '#050608',
                marginBottom: 16,
              }}
            >
              <Image
                source={STARFLOW_ICON}
                style={{ width: '100%', height: '100%' }}
                resizeMode="cover"
              />
            </View>

            <Txt
              w="extrabold"
              style={{
                fontSize: 28,
                color: theme.text,
                letterSpacing: -0.5,
              }}
            >
              Starflow
            </Txt>
            <Txt
              style={{
                fontSize: 13.5,
                color: theme.muted,
                marginTop: 6,
                textAlign: 'center',
                lineHeight: 20,
              }}
            >
              {isRegister
                ? 'Buat akun untuk mulai mencatat keuanganmu'
                : 'Masuk untuk pantau saldo & arus kas'}
            </Txt>
          </Animated.View>

          {/* FORM */}
          <Animated.View entering={FadeInDown.delay(60).duration(340)} style={{ gap: 12 }}>
            {isRegister && (
              <View style={getInputStyle('name')}>
                <User size={18} color={focusedField === 'name' ? theme.text : theme.muted} />
                <TextInput
                  value={name}
                  onChangeText={setName}
                  onFocus={() => setFocusedField('name')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Nama lengkap"
                  placeholderTextColor={theme.muted}
                  editable={!busy}
                  style={{
                    flex: 1,
                    fontFamily: fonts.medium,
                    fontSize: 15,
                    color: theme.text,
                  }}
                />
              </View>
            )}

            <View style={getInputStyle('email')}>
              <Mail size={18} color={focusedField === 'email' ? theme.text : theme.muted} />
              <TextInput
                value={email}
                onChangeText={setEmail}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                placeholder="Email"
                placeholderTextColor={theme.muted}
                autoCapitalize="none"
                keyboardType="email-address"
                editable={!busy}
                style={{
                  flex: 1,
                  fontFamily: fonts.medium,
                  fontSize: 15,
                  color: theme.text,
                }}
              />
            </View>

            <View style={getInputStyle('password')}>
              <Lock size={18} color={focusedField === 'password' ? theme.text : theme.muted} />
              <TextInput
                value={password}
                onChangeText={setPassword}
                onFocus={() => setFocusedField('password')}
                onBlur={() => setFocusedField(null)}
                placeholder="Password"
                placeholderTextColor={theme.muted}
                secureTextEntry={!showPass}
                editable={!busy}
                style={{
                  flex: 1,
                  fontFamily: fonts.medium,
                  fontSize: 15,
                  color: theme.text,
                }}
              />
              <Pressable onPress={() => setShowPass((v) => !v)} hitSlop={10}>
                {showPass ? (
                  <EyeOff size={18} color={theme.muted} />
                ) : (
                  <Eye size={18} color={theme.muted} />
                )}
              </Pressable>
            </View>

            {isRegister && (
              <View style={getInputStyle('confirm')}>
                <Lock size={18} color={focusedField === 'confirm' ? theme.text : theme.muted} />
                <TextInput
                  value={confirmPassword}
                  onChangeText={setConfirmPassword}
                  onFocus={() => setFocusedField('confirm')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Konfirmasi password"
                  placeholderTextColor={theme.muted}
                  secureTextEntry={!showPass}
                  editable={!busy}
                  style={{
                    flex: 1,
                    fontFamily: fonts.medium,
                    fontSize: 15,
                    color: theme.text,
                  }}
                />
              </View>
            )}

            {errorMsg ? (
              <View
                style={{
                  marginTop: 2,
                  paddingHorizontal: 14,
                  paddingVertical: 10,
                  borderRadius: 12,
                  backgroundColor: 'rgba(239,68,68,0.12)',
                }}
              >
                <Txt w="semibold" style={{ fontSize: 12.5, color: palette.danger }}>
                  {errorMsg}
                </Txt>
              </View>
            ) : null}

            {/* Primary Button */}
            <Pressable onPress={handleSubmit} disabled={busy} style={{ marginTop: 8 }}>
              {({ pressed }) => (
                <View
                  style={{
                    height: 54,
                    borderRadius: 999,
                    backgroundColor: primaryBg,
                    alignItems: 'center',
                    justifyContent: 'center',
                    opacity: busy ? 0.65 : pressed ? 0.85 : 1,
                  }}
                >
                  {loading ? (
                    <ActivityIndicator color={primaryText} />
                  ) : (
                    <Txt w="extrabold" style={{ fontSize: 15, color: primaryText }}>
                      {isRegister ? 'Daftar' : 'Masuk'}
                    </Txt>
                  )}
                </View>
              )}
            </Pressable>

            {/* Divider */}
            <View style={{ flexDirection: 'row', alignItems: 'center', marginVertical: 10, gap: 12 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: subtleBorder }} />
              <Txt style={{ fontSize: 12, color: theme.muted }}>atau</Txt>
              <View style={{ flex: 1, height: 1, backgroundColor: subtleBorder }} />
            </View>

            {/* Google Button */}
            <Pressable onPress={handleGooglePress} disabled={busy}>
              {({ pressed }) => (
                <View
                  style={{
                    height: 54,
                    borderRadius: 999,
                    backgroundColor: 'transparent',
                    borderWidth: 1,
                    borderColor: subtleBorder,
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: 10,
                    opacity: busy ? 0.65 : pressed ? 0.72 : 1,
                  }}
                >
                  {googleLoading ? (
                    <ActivityIndicator color={theme.text} />
                  ) : (
                    <>
                      <GoogleMark />
                      <Txt w="bold" style={{ fontSize: 14.5, color: theme.text }}>
                        Lanjutkan dengan Google
                      </Txt>
                    </>
                  )}
                </View>
              )}
            </Pressable>

            {/* Switch Mode */}
            <View
              style={{
                flexDirection: 'row',
                justifyContent: 'center',
                alignItems: 'center',
                marginTop: 22,
                gap: 5,
              }}
            >
              <Txt style={{ fontSize: 13.5, color: theme.muted }}>
                {isRegister ? 'Sudah punya akun?' : 'Belum punya akun?'}
              </Txt>
              <Pressable
                onPress={() => {
                  if (busy) return;
                  Haptics.selectionAsync().catch(() => {});
                  setMode(isRegister ? 'login' : 'register');
                  setErrorMsg('');
                }}
                hitSlop={8}
              >
                <Txt w="extrabold" style={{ fontSize: 13.5, color: theme.text }}>
                  {isRegister ? 'Masuk' : 'Daftar'}
                </Txt>
              </Pressable>
            </View>
          </Animated.View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}