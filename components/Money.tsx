import React from 'react';
import { formatNumber } from '@/utils/formatCurrency';
import Txt, { type Tone } from './Txt';

interface Props {
  value: number;
  size?: number;
  tone?: Tone;
  decimalTone?: Tone;
}

/** Nominal besar & tebal, dengan ",00" lebih kecil dan redup. */
export default function Money({
  value,
  size = 36,
  tone = 'primary',
  decimalTone = 'muted',
}: Props) {
  return (
    <Txt
      w="extrabold"
      tone={tone}
      style={{
        fontSize: size,
        lineHeight: Math.round(size * 1.18),
        letterSpacing: -0.5,
      }}
    >
      {value < 0 ? '-' : ''}Rp {formatNumber(value)}
      <Txt
        w="semibold"
        tone={decimalTone}
        style={{
          fontSize: Math.round(size * 0.48),
          lineHeight: Math.round(size * 1.18),
          letterSpacing: 0,
        }}
      >
        ,00
      </Txt>
    </Txt>
  );
}