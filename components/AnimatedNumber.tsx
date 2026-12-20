import React, { useEffect, useState } from 'react';
import { type StyleProp, type TextStyle } from 'react-native';
import { useIsFocused } from 'expo-router';
import Txt from './Txt';

interface Props {
  value: number;
  formatter: (val: number) => string;
  duration?: number;
  style?: StyleProp<TextStyle>;
  w?: 'regular' | 'medium' | 'semibold' | 'bold' | 'extrabold';
  numberOfLines?: number;
  prefix?: string;
  suffix?: string;
}

export default function AnimatedNumber({
  value,
  formatter,
  duration = 520,
  style,
  w = 'extrabold',
  numberOfLines,
  prefix = '',
  suffix = '',
}: Props) {
  const isFocused = useIsFocused();
  const [displayValue, setDisplayValue] = useState(0);

  useEffect(() => {
    if (!isFocused) {
      setDisplayValue(0);
      return;
    }

    let frameId = 0;
    const startTime = Date.now();
    const target = Number.isFinite(value) ? value : 0;

    const tick = () => {
      const elapsed = Date.now() - startTime;
      const progress = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayValue(target * eased);

      if (progress < 1) {
        frameId = requestAnimationFrame(tick);
      } else {
        setDisplayValue(target);
      }
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [value, isFocused, duration]);

  return (
    <Txt w={w} style={style} numberOfLines={numberOfLines}>
      {prefix}
      {formatter(Math.round(displayValue))}
      {suffix}
    </Txt>
  );
}