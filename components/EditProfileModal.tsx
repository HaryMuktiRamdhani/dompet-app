import React, { useEffect, useState } from 'react';
import {
  Alert,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
  useWindowDimensions,
} from 'react-native';
import * as Haptics from 'expo-haptics';
import * as ImagePicker from 'expo-image-picker';
import { Camera, Check, Trash2, X } from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import Animated, {
  Easing,
  runOnJS,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { fonts, palette } from '@/constants/theme';
import { useFinance } from '@/context/FinanceContext';
import Txt from './Txt';

export interface LocalProfile {
  name: string;
  bio: string;
  photoUri: string | null;
  budgetLimit: number;
}

interface Props {
  visible: boolean;
  profile: LocalProfile;
  onSave: (next: LocalProfile) => void;
  onClose: () => void;
}

export default function EditProfileModal({ visible, profile, onSave, onClose }: Props) {
  const { theme } = useFinance();
  const { t } = useTranslation();
  const { height } = useWindowDimensions();

  const [mounted, setMounted] = useState(visible);
  const [name, setName] = useState(profile.name);
  const [bio, setBio] = useState(profile.bio);
  const [photoUri, setPhotoUri] = useState<string | null>(profile.photoUri);
  const [budgetText, setBudgetText] = useState(String(profile.budgetLimit));

  const backdropOpacity = useSharedValue(0);
  const translateY = useSharedValue(height);

  useEffect(() => {
    if (visible) {
      setName(profile.name);
      setBio(profile.bio);
      setPhotoUri(profile.photoUri);
      setBudgetText(String(profile.budgetLimit));
      setMounted(true);

      backdropOpacity.value = withTiming(1, {
        duration: 240,
        easing: Easing.out(Easing.quad),
      });
      translateY.value = withTiming(0, {
        duration: 300,
        easing: Easing.out(Easing.cubic),
      });
    } else if (mounted) {
      backdropOpacity.value = withTiming(0, {
        duration: 200,
        easing: Easing.in(Easing.quad),
      });
      translateY.value = withTiming(
        height,
        { duration: 240, easing: Easing.in(Easing.cubic) },
        (finished) => {
          if (finished) runOnJS(setMounted)(false);
        },
      );
    }
  }, [visible, profile, height, mounted, backdropOpacity, translateY]);

  const backdropStyle = useAnimatedStyle(() => ({
    opacity: backdropOpacity.value,
  }));

  const sheetStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: translateY.value }],
  }));

  const pickImage = async () => {
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Izin Ditolak', 'Izinkan akses galeri untuk memilih foto profil.');
      return;
    }
    const res = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.7,
    });
    if (!res.canceled && res.assets[0]?.uri) {
      Haptics.selectionAsync().catch(() => {});
      setPhotoUri(res.assets[0].uri);
    }
  };

  const handleSave = () => {
    const parsedBudget = Number(budgetText.replace(/\D/g, ''));
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(() => {});
    onSave({
      name: name.trim() || profile.name,
      bio: bio.trim() || profile.bio,
      photoUri,
      budgetLimit: parsedBudget > 0 ? parsedBudget : profile.budgetLimit,
    });
    onClose();
  };

  if (!mounted) return null;

  return (
    <Modal visible transparent animationType="none" statusBarTranslucent onRequestClose={onClose}>
      <KeyboardAvoidingView
        style={{ flex: 1, justifyContent: 'flex-end' }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Backdrop */}
        <Animated.View
          style={[
            backdropStyle,
            {
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: 'rgba(0,0,0,0.62)',
            },
          ]}
        >
          <Pressable style={{ flex: 1 }} onPress={onClose} />
        </Animated.View>

        {/* Bottom Sheet */}
        <Animated.View
          style={[
            sheetStyle,
            {
              backgroundColor: theme.surface,
              borderTopLeftRadius: 32,
              borderTopRightRadius: 32,
              borderTopWidth: 1,
              borderColor: theme.border,
              paddingTop: 12,
              paddingHorizontal: 20,
              paddingBottom: 30,
              maxHeight: '88%',
            },
          ]}
        >
          <View
            style={{
              width: 44,
              height: 5,
              borderRadius: 3,
              backgroundColor: theme.border,
              alignSelf: 'center',
              marginBottom: 14,
            }}
          />

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 }}>
            <Txt w="extrabold" style={{ fontSize: 20 }}>
              {t('editProfileTitle')}
            </Txt>
            <Pressable
              onPress={onClose}
              style={{
                width: 36,
                height: 36,
                borderRadius: 18,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <X size={18} color={theme.text} />
            </Pressable>
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            <View style={{ alignItems: 'center', marginBottom: 22 }}>
              <Pressable onPress={pickImage} style={{ position: 'relative' }}>
                {photoUri ? (
                  <Image
                    source={{ uri: photoUri }}
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 44,
                      borderWidth: 2.5,
                      borderColor: palette.lime,
                    }}
                  />
                ) : (
                  <View
                    style={{
                      width: 88,
                      height: 88,
                      borderRadius: 44,
                      backgroundColor: palette.lime,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Txt w="extrabold" tone="onAccent" style={{ fontSize: 34 }}>
                      {(name || 'U').charAt(0).toUpperCase()}
                    </Txt>
                  </View>
                )}
                <View
                  style={{
                    position: 'absolute',
                    right: 0,
                    bottom: 0,
                    width: 30,
                    height: 30,
                    borderRadius: 15,
                    backgroundColor: palette.lavender,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderWidth: 2,
                    borderColor: theme.surface,
                  }}
                >
                  <Camera size={14} color={palette.onAccent} />
                </View>
              </Pressable>

              <View style={{ flexDirection: 'row', gap: 14, marginTop: 10 }}>
                <Pressable onPress={pickImage}>
                  <Txt w="bold" tone="lime" style={{ fontSize: 13 }}>
                    {t('changePhoto')}
                  </Txt>
                </Pressable>
                {photoUri && (
                  <Pressable
                    onPress={() => setPhotoUri(null)}
                    style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
                  >
                    <Trash2 size={13} color={palette.danger} />
                    <Txt w="bold" tone="danger" style={{ fontSize: 13 }}>
                      {t('removePhoto')}
                    </Txt>
                  </Pressable>
                )}
              </View>
            </View>

            <Txt w="semibold" tone="muted" style={{ fontSize: 12, marginBottom: 6 }}>
              {t('nameLabel')}
            </Txt>
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder={t('namePlaceholder')}
              placeholderTextColor={theme.muted}
              style={{
                height: 48,
                borderRadius: 16,
                paddingHorizontal: 16,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.medium,
                marginBottom: 14,
              }}
            />

            <Txt w="semibold" tone="muted" style={{ fontSize: 12, marginBottom: 6 }}>
              {t('bioLabel')}
            </Txt>
            <TextInput
              value={bio}
              onChangeText={setBio}
              placeholder={t('bioPlaceholder')}
              placeholderTextColor={theme.muted}
              style={{
                height: 48,
                borderRadius: 16,
                paddingHorizontal: 16,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.medium,
                marginBottom: 14,
              }}
            />

            <Txt w="semibold" tone="muted" style={{ fontSize: 12, marginBottom: 6 }}>
              {t('budgetLabel')}
            </Txt>
            <TextInput
              value={budgetText}
              onChangeText={(v) => setBudgetText(v.replace(/\D/g, ''))}
              keyboardType="numeric"
              placeholder="3000000"
              placeholderTextColor={theme.muted}
              style={{
                height: 48,
                borderRadius: 16,
                paddingHorizontal: 16,
                backgroundColor: theme.bg,
                borderWidth: 1,
                borderColor: theme.border,
                color: theme.text,
                fontFamily: fonts.bold,
                marginBottom: 22,
              }}
            />

            <Pressable
              onPress={handleSave}
              style={{
                height: 52,
                borderRadius: 999,
                backgroundColor: palette.lime,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: 8,
              }}
            >
              <Check size={18} color={palette.onAccent} strokeWidth={2.7} />
              <Txt w="extrabold" tone="onAccent" style={{ fontSize: 15 }}>
                {t('saveProfile')}
              </Txt>
            </Pressable>
          </ScrollView>
        </Animated.View>
      </KeyboardAvoidingView>
    </Modal>
  );
}