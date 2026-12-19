import React from 'react';
import { View } from 'react-native';
import { Banknote, Landmark, Smartphone } from 'lucide-react-native';
import { palette } from '@/constants/theme';
import type { Wallet, WalletKind } from '@/types/finance';
import Money from './Money';
import Txt, { type Tone } from './Txt';

const KIND_ICON = { cash: Banknote, ewallet: Smartphone, bank: Landmark };
const KIND_LABEL: Record<WalletKind, string> = {
  cash: 'Uang Tunai',
  ewallet: 'E-Wallet',
  bank: 'Rekening Bank',
};

interface Props {
  wallet: Wallet;
  width: number;
}

export default function WalletCard({ wallet, width }: Props) {
  const isDarkCard = wallet.accent === 'dark';
  const bg =
    wallet.accent === 'lime'
      ? palette.lime
      : wallet.accent === 'lavender'
        ? palette.lavender
        : palette.surface;
  const tone: Tone = isDarkCard ? 'white' : 'onAccent';
  const subTone: Tone = isDarkCard ? 'muted' : 'onAccentMuted';
  const Icon = KIND_ICON[wallet.kind];

  return (
    <View
      style={{
        width,
        height: 168,
        borderRadius: 24,
        padding: 20,
        backgroundColor: bg,
        overflow: 'hidden',
        justifyContent: 'space-between',
        borderWidth: isDarkCard ? 1 : 0,
        borderColor: '#2A2B30',
      }}
    >
      {/* Ornamen lingkaran halus */}
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -60,
          bottom: -80,
          width: 210,
          height: 210,
          borderRadius: 105,
          backgroundColor: isDarkCard ? 'rgba(181,242,97,0.06)' : 'rgba(255,255,255,0.18)',
        }}
      />
      <View
        pointerEvents="none"
        style={{
          position: 'absolute',
          right: -20,
          bottom: -50,
          width: 140,
          height: 140,
          borderRadius: 70,
          backgroundColor: isDarkCard ? 'rgba(168,177,250,0.05)' : 'rgba(255,255,255,0.12)',
        }}
      />

      {/* Baris atas: nama + ikon */}
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <View>
          <Txt w="bold" tone={tone} style={{ fontSize: 16, lineHeight: 20 }}>
            {wallet.name}
          </Txt>
          <Txt tone={subTone} style={{ fontSize: 12, marginTop: 2 }}>
            {KIND_LABEL[wallet.kind]}
          </Txt>
        </View>
        <View
          style={{
            height: 38,
            width: 38,
            borderRadius: 19,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: isDarkCard ? '#26272C' : 'rgba(11,11,13,0.1)',
          }}
        >
          <Icon size={18} color={isDarkCard ? palette.lime : palette.onAccent} strokeWidth={2.2} />
        </View>
      </View>

      {/* Nomor / keterangan dompet */}
      <Txt
        w="semibold"
        tone={subTone}
        style={{ fontSize: 13, letterSpacing: 1.5 }}
        numberOfLines={1}
      >
        {wallet.detail}
      </Txt>

      {/* Saldo */}
      <View>
        <Txt tone={subTone} style={{ fontSize: 11, marginBottom: 2 }}>
          Saldo Tersedia
        </Txt>
        <Money
          value={wallet.balance}
          size={24}
          tone={tone}
          decimalTone={isDarkCard ? 'muted' : 'onAccentMuted'}
        />
      </View>
    </View>
  );
}