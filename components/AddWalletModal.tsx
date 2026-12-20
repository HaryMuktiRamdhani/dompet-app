import React, { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { Check, Plus, Trash2, X } from 'lucide-react-native';
import Txt from '@/components/Txt';
import WalletBadge from '@/components/WalletBadge';
import { fonts, palette } from '@/constants/theme';
import type { WalletGroup } from '@/constants/walletLogos';
import { WALLET_GROUP_LABELS, WALLET_PRESETS, type WalletPreset } from '@/constants/walletPresets';
import { useFinance, type ManagedWallet } from '@/context/FinanceContext';

interface AddWalletModalProps {
  visible: boolean;
  editingWallet?: ManagedWallet | null;
  onClose: () => void;
  onAdded?: (wallet: ManagedWallet) => void;
  onDeleted?: (walletId: string) => void;
}

const GROUPS: WalletGroup[] = ['cash', 'ewallet', 'bank'];

function formatThousands(raw: string): string {
  const digits = raw.replace(/[^\d]/g, '');
  if (!digits) return '';
  return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
}

export default function AddWalletModal({
  visible,
  editingWallet = null,
  onClose,
  onAdded,
  onDeleted,
}: AddWalletModalProps) {
  const { theme, isDark, wallets, addWallet, updateWallet, deleteWallet } = useFinance();

  const isEditing = Boolean(editingWallet);

  const [activeGroup, setActiveGroup] = useState<WalletGroup>('cash');
  const [selected, setSelected] = useState<WalletPreset | null>(null);
  const [isCustom, setIsCustom] = useState(false);
  const [customName, setCustomName] = useState('');
  const [balanceText, setBalanceText] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!visible) return;
    setErrorMsg('');
    setSaving(false);
    if (editingWallet) {
      setActiveGroup(editingWallet.group);
      setCustomName(editingWallet.name);
      setBalanceText(
        editingWallet.openingBalance > 0
          ? formatThousands(String(editingWallet.openingBalance))
          : '',
      );
      setIsCustom(true);
      setSelected(null);
    } else {
      setActiveGroup('cash');
      setSelected(null);
      setIsCustom(false);
      setCustomName('');
      setBalanceText('');
    }
  }, [visible, editingWallet]);

  const existingNames = useMemo(
    () => new Set(wallets.map((w) => w.name.trim().toLowerCase())),
    [wallets],
  );

  const presetsInGroup = useMemo(
    () => WALLET_PRESETS.filter((p) => p.group === activeGroup),
    [activeGroup],
  );

  const bg = isDark ? '#0B0D12' : '#FFFFFF';
  const cardBg = isDark ? '#141821' : '#F4F5F7';
  const border = isDark ? 'rgba(255,255,255,0.09)' : 'rgba(15,23,42,0.09)';
  const primaryBg = isDark ? '#FFFFFF' : '#050608';
  const primaryText = isDark ? '#050608' : '#FFFFFF';

  const resetAndClose = () => {
    if (saving) return;
    setErrorMsg('');
    onClose();
  };

  const canSave =
    !saving &&
    (isEditing
      ? customName.trim().length > 0
      : isCustom
        ? customName.trim().length > 0
        : Boolean(selected));

  const handleSave = async () => {
    if (!canSave) return;
    setErrorMsg('');
    setSaving(true);

    const numericBalance = Number(balanceText.replace(/[^\d]/g, '')) || 0;

    if (isEditing && editingWallet) {
      updateWallet(editingWallet.id, {
        name: customName.trim(),
        group: activeGroup,
        openingBalance: numericBalance,
      });
      setSaving(false);
      onClose();
      return;
    }

    const finalName = isCustom ? customName.trim() : selected!.name;
    const finalGroup = isCustom ? activeGroup : selected!.group;
    const finalLogo = isCustom ? (activeGroup === 'cash' ? 'cash' : 'custom') : selected!.logoKey;

    const res = await addWallet({
      name: finalName,
      group: finalGroup,
      logoKey: finalLogo,
      openingBalance: numericBalance,
    });

    setSaving(false);

    if (res.error || !res.wallet) {
      setErrorMsg(res.error ?? 'Gagal menambahkan dompet.');
      return;
    }

    onAdded?.(res.wallet);
    onClose();
  };

  const handleDelete = () => {
    if (!editingWallet) return;
    Alert.alert(
      'Hapus Dompet?',
      `Dompet "${editingWallet.name}" beserta transaksi yang terkait akan ikut terhapus permanen.`,
      [
        { text: 'Batal', style: 'cancel' },
        {
          text: 'Hapus',
          style: 'destructive',
          onPress: () => {
            deleteWallet(editingWallet.id);
            onDeleted?.(editingWallet.id);
            onClose();
          },
        },
      ],
    );
  };

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={resetAndClose}>
      <View
        style={{
          flex: 1,
          backgroundColor: 'rgba(0,0,0,0.72)',
          justifyContent: 'flex-end',
        }}
      >
        <View
          style={{
            backgroundColor: bg,
            borderTopLeftRadius: 26,
            borderTopRightRadius: 26,
            paddingHorizontal: 20,
            paddingTop: 18,
            paddingBottom: 28,
            maxHeight: '88%',
            borderTopWidth: 1,
            borderColor: border,
          }}
        >
          {/* Header */}
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }}
          >
            <Txt w="extrabold" style={{ fontSize: 18, color: theme.text }}>
              {isEditing ? 'Edit Dompet' : 'Tambah Dompet'}
            </Txt>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 14 }}>
              {isEditing && (
                <Pressable onPress={handleDelete} disabled={saving} hitSlop={10}>
                  <Trash2 size={20} color={palette.danger} />
                </Pressable>
              )}
              <Pressable onPress={resetAndClose} disabled={saving} hitSlop={10}>
                <X size={21} color={theme.muted} />
              </Pressable>
            </View>
          </View>

          {/* Tab Kategori: Tunai / E-Wallet / Bank */}
          <View
            style={{
              flexDirection: 'row',
              backgroundColor: cardBg,
              borderRadius: 14,
              padding: 4,
              marginBottom: 16,
            }}
          >
            {GROUPS.map((g) => {
              const active = activeGroup === g;
              return (
                <Pressable
                  key={g}
                  disabled={saving}
                  onPress={() => {
                    setActiveGroup(g);
                    if (!isEditing) {
                      setSelected(null);
                      setIsCustom(false);
                    }
                    setErrorMsg('');
                  }}
                  style={{ flex: 1 }}
                >
                  <View
                    style={{
                      height: 36,
                      borderRadius: 10,
                      backgroundColor: active ? primaryBg : 'transparent',
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Txt
                      w="bold"
                      style={{
                        fontSize: 12.5,
                        color: active ? primaryText : theme.muted,
                      }}
                    >
                      {WALLET_GROUP_LABELS[g]}
                    </Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>

          <ScrollView showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
            {/* Daftar Preset (hanya saat tambah baru) */}
            {!isEditing && (
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 }}>
                {presetsInGroup.map((preset) => {
                  const alreadyAdded = existingNames.has(preset.name.toLowerCase());
                  const active = !isCustom && selected?.key === preset.key;

                  return (
                    <Pressable
                      key={preset.key}
                      disabled={alreadyAdded || saving}
                      onPress={() => {
                        setIsCustom(false);
                        setSelected(preset);
                        setErrorMsg('');
                      }}
                      style={{ width: '48%' }}
                    >
                      <View
                        style={{
                          borderRadius: 16,
                          paddingHorizontal: 12,
                          paddingVertical: 11,
                          backgroundColor: cardBg,
                          borderWidth: 1.5,
                          borderColor: active ? primaryBg : 'transparent',
                          opacity: alreadyAdded ? 0.45 : 1,
                          flexDirection: 'row',
                          alignItems: 'center',
                          gap: 10,
                        }}
                      >
                        <WalletBadge
                          logoKey={preset.logoKey}
                          name={preset.name}
                          group={preset.group}
                          size={34}
                        />
                        <View style={{ flex: 1 }}>
                          <Txt w="bold" numberOfLines={1} style={{ fontSize: 13.5, color: theme.text }}>
                            {preset.name}
                          </Txt>
                          <Txt numberOfLines={1} style={{ fontSize: 10.5, color: theme.muted, marginTop: 1 }}>
                            {alreadyAdded ? 'Sudah ada' : preset.subtitle}
                          </Txt>
                        </View>
                        {active && <Check size={15} color={theme.text} strokeWidth={2.6} />}
                      </View>
                    </Pressable>
                  );
                })}

                {/* Opsi Custom */}
                <Pressable
                  disabled={saving}
                  onPress={() => {
                    setSelected(null);
                    setIsCustom(true);
                    setErrorMsg('');
                  }}
                  style={{ width: '48%' }}
                >
                  <View
                    style={{
                      height: 58,
                      borderRadius: 16,
                      paddingHorizontal: 12,
                      backgroundColor: 'transparent',
                      borderWidth: 1.5,
                      borderStyle: 'dashed',
                      borderColor: isCustom ? primaryBg : border,
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'center',
                      gap: 6,
                    }}
                  >
                    <Plus size={16} color={theme.text} />
                    <Txt w="bold" style={{ fontSize: 13.5, color: theme.text }}>
                      Lainnya
                    </Txt>
                  </View>
                </Pressable>
              </View>
            )}

            {/* Preview + Input Nama (saat Edit atau Custom) */}
            {(isEditing || isCustom) && (
              <View style={{ marginBottom: 14 }}>
                <Txt w="semibold" style={{ fontSize: 12.5, color: theme.muted, marginBottom: 6 }}>
                  Nama Dompet
                </Txt>
                <View
                  style={{
                    height: 52,
                    borderRadius: 14,
                    paddingHorizontal: 12,
                    backgroundColor: cardBg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 10,
                  }}
                >
                  <WalletBadge
                    logoKey={isEditing ? editingWallet?.logoKey : activeGroup === 'cash' ? 'cash' : 'custom'}
                    name={customName}
                    group={activeGroup}
                    size={30}
                  />
                  <TextInput
                    value={customName}
                    onChangeText={(t) => {
                      setCustomName(t);
                      setErrorMsg('');
                    }}
                    editable={!saving}
                    placeholder="Contoh: Jenius, Kas Toko"
                    placeholderTextColor={theme.muted}
                    style={{
                      flex: 1,
                      fontFamily: fonts.medium,
                      fontSize: 14.5,
                      color: theme.text,
                    }}
                  />
                </View>
              </View>
            )}

            {/* Saldo Awal */}
            {(isEditing || selected || isCustom) && (
              <View style={{ marginBottom: 18 }}>
                <Txt w="semibold" style={{ fontSize: 12.5, color: theme.muted, marginBottom: 6 }}>
                  {isEditing ? 'Saldo Awal Dompet' : 'Saldo Awal (Opsional)'}
                </Txt>
                <View
                  style={{
                    height: 52,
                    borderRadius: 14,
                    paddingHorizontal: 14,
                    backgroundColor: cardBg,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 8,
                  }}
                >
                  <Txt w="bold" style={{ fontSize: 14, color: theme.muted }}>
                    Rp
                  </Txt>
                  <TextInput
                    value={balanceText}
                    onChangeText={(v) => setBalanceText(formatThousands(v))}
                    editable={!saving}
                    placeholder="0"
                    placeholderTextColor={theme.muted}
                    keyboardType="numeric"
                    style={{
                      flex: 1,
                      fontFamily: fonts.semibold,
                      fontSize: 16,
                      color: theme.text,
                    }}
                  />
                </View>
              </View>
            )}

            {errorMsg ? (
              <View
                style={{
                  marginBottom: 14,
                  paddingHorizontal: 12,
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
          </ScrollView>

          {/* Tombol Simpan */}
          <Pressable onPress={handleSave} disabled={!canSave}>
            {({ pressed }) => (
              <View
                style={{
                  height: 52,
                  borderRadius: 999,
                  backgroundColor: primaryBg,
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 8,
                  opacity: !canSave ? 0.35 : pressed ? 0.85 : 1,
                }}
              >
                {saving ? (
                  <>
                    <ActivityIndicator size="small" color={primaryText} />
                    <Txt w="extrabold" style={{ fontSize: 14.5, color: primaryText }}>
                      Menyimpan...
                    </Txt>
                  </>
                ) : (
                  <Txt w="extrabold" style={{ fontSize: 14.5, color: primaryText }}>
                    {isEditing
                      ? 'Simpan Perubahan'
                      : selected
                        ? `Tambahkan ${selected.name}`
                        : 'Simpan Dompet'}
                  </Txt>
                )}
              </View>
            )}
          </Pressable>
        </View>
      </View>
    </Modal>
  );
}