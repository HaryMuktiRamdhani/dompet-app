import React from 'react';
import { View } from 'react-native';
import { Banknote, Building2, CreditCard, Wallet } from 'lucide-react-native';
import Txt from '@/components/Txt';

interface WalletBadgeProps {
  logoKey?: string;
  name?: string;
  group?: 'cash' | 'ewallet' | 'bank';
  size?: number;
}

interface BrandStyle {
  bg: string;
  fg: string;
  label?: string;
}

const BRAND_MAP: Record<string, BrandStyle> = {
  cash: { bg: '#16A34A', fg: '#FFFFFF' },
  tunai: { bg: '#16A34A', fg: '#FFFFFF' },
  dana: { bg: '#118EEA', fg: '#FFFFFF', label: 'DANA' },
  gopay: { bg: '#00AED6', fg: '#FFFFFF', label: 'GP' },
  ovo: { bg: '#4C3494', fg: '#FFFFFF', label: 'OVO' },
  shopeepay: { bg: '#EE4D2D', fg: '#FFFFFF', label: 'SP' },
  linkaja: { bg: '#E31E24', fg: '#FFFFFF', label: 'LA' },
  bca: { bg: '#003D79', fg: '#FFFFFF', label: 'BCA' },
  bri: { bg: '#00529C', fg: '#FFFFFF', label: 'BRI' },
  mandiri: { bg: '#003B71', fg: '#F8B500', label: 'MDR' },
  bni: { bg: '#F15A22', fg: '#FFFFFF', label: 'BNI' },
  jago: { bg: '#F7931E', fg: '#FFFFFF', label: 'JAGO' },
  'bank jago': { bg: '#F7931E', fg: '#FFFFFF', label: 'JAGO' },
  seabank: { bg: '#FF5722', fg: '#FFFFFF', label: 'SB' },
};

export default function WalletBadge({
  logoKey = '',
  name = '',
  group = 'cash',
  size = 38,
}: WalletBadgeProps) {
  const key = (logoKey || '').toLowerCase().trim();
  const nameKey = (name || '').toLowerCase().trim();
  const brand = BRAND_MAP[key] ?? BRAND_MAP[nameKey];

  const radius = Math.round(size * 0.3);
  const iconSize = Math.round(size * 0.5);

  if (brand) {
    return (
      <View
        style={{
          width: size,
          height: size,
          borderRadius: radius,
          backgroundColor: brand.bg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {brand.label ? (
          <Txt
            w="extrabold"
            style={{
              color: brand.fg,
              fontSize: brand.label.length >= 4 ? size * 0.24 : brand.label.length === 3 ? size * 0.28 : size * 0.34,
              letterSpacing: -0.3,
            }}
          >
            {brand.label}
          </Txt>
        ) : (
          <Banknote size={iconSize} color={brand.fg} strokeWidth={2.2} />
        )}
      </View>
    );
  }

  const fallbackBg =
    group === 'bank' ? '#1E3A8A' : group === 'ewallet' ? '#6D28D9' : '#16A34A';

  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: radius,
        backgroundColor: fallbackBg,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      {group === 'bank' ? (
        <Building2 size={iconSize} color="#FFFFFF" strokeWidth={2.2} />
      ) : group === 'ewallet' ? (
        <CreditCard size={iconSize} color="#FFFFFF" strokeWidth={2.2} />
      ) : (
        <Wallet size={iconSize} color="#FFFFFF" strokeWidth={2.2} />
      )}
    </View>
  );
}