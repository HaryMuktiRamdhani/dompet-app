import React, { useEffect } from 'react';
import { Image, Pressable, View } from 'react-native';
import * as Haptics from 'expo-haptics';
import { LinearGradient } from 'expo-linear-gradient';
import { Banknote, Building2, Layers, Wallet as WalletIcon } from 'lucide-react-native';
import Animated, {
  Easing,
  Extrapolation,
  interpolate,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { WALLET_LOGOS, WALLET_THEMES } from '@/constants/walletLogos';
import { useFinance, type ManagedWallet } from '@/context/FinanceContext';
import Txt from './Txt';

const CARD_HEIGHT = 172;
const MAX_VISIBLE = 4;
const STACK_GAP_Y = 12;
const SCALE_STEP = 0.045;
const SWAP_DURATION = 500;

interface Props {
  wallets: ManagedWallet[];
  selectedId?: string;
  onSelect?: (walletId: string) => void;
  onLongPress?: (wallet: ManagedWallet) => void;
}

interface CardItemProps {
  wallet: ManagedWallet;
  idx: number;
  totalCount: number;
  offset: SharedValue<number>;
  pressScale: SharedValue<number>;
}

function DeckCard({ wallet, idx, totalCount, offset, pressScale }: CardItemProps) {
  const { formatMoney, t } = useFinance();

  const themeCard = WALLET_THEMES[wallet.logoKey] ?? WALLET_THEMES.custom;
  const logo = WALLET_LOGOS[wallet.logoKey];
  const FallbackIcon =
    wallet.group === 'cash'
      ? Banknote
      : wallet.group === 'bank'
        ? Building2
        : WalletIcon;

  const groupText =
    wallet.group === 'cash'
      ? t.groupLabelCash
      : wallet.group === 'ewallet'
        ? t.groupLabelEwallet
        : t.groupLabelBank;

  const backSlot = Math.min(totalCount - 1, MAX_VISIBLE - 1);
  const hasHiddenCards = totalCount > MAX_VISIBLE;

  const animatedStyle = useAnimatedStyle(() => {
    if (totalCount <= 1) {
      return {
        zIndex: MAX_VISIBLE + 2,
        opacity: 1,
        transform: [{ scale: pressScale.value }],
      };
    }

    const base = Math.floor(offset.value);
    const p = offset.value - base;
    const prevRel = (((idx - base) % totalCount) + totalCount) % totalCount;

    // 1. Kartu terdepan: meluncur keluar ke atas-kanan, lalu menyelip ke belakang
    if (prevRel === 0) {
      const endOpacity = hasHiddenCards ? 0 : Math.max(0.55, 1 - backSlot * 0.14);
      const translateY = interpolate(
        p,
        [0, 0.45, 1],
        [0, -64, backSlot * STACK_GAP_Y],
        Extrapolation.CLAMP,
      );
      const translateX = interpolate(
        p,
        [0, 0.45, 1],
        [0, 24, 0],
        Extrapolation.CLAMP,
      );
      const rotate = interpolate(
        p,
        [0, 0.45, 1],
        [0, 4.5, backSlot % 2 === 1 ? 1.2 : -1.0],
        Extrapolation.CLAMP,
      );
      const scale = interpolate(
        p,
        [0, 0.45, 1],
        [1, 0.92, 1 - backSlot * SCALE_STEP],
        Extrapolation.CLAMP,
      );
      const opacity = interpolate(
        p,
        [0, 0.45, 0.85, 1],
        [1, 0.92, endOpacity, endOpacity],
        Extrapolation.CLAMP,
      );
      const zIndex = p < 0.45 ? MAX_VISIBLE + 2 : 0;

      return {
        zIndex,
        opacity,
        transform: [
          { translateY },
          { translateX },
          { scale: scale * (p === 0 ? pressScale.value : 1) },
          { rotate: `${rotate}deg` },
        ],
      };
    }

    // 2. Kartu yang kelihatan di belakang: maju serentak 1 tingkat
    if (prevRel <= backSlot) {
      const nextRel = prevRel - 1;
      const startY = prevRel * STACK_GAP_Y;
      const endY = nextRel * STACK_GAP_Y;
      const startScale = 1 - prevRel * SCALE_STEP;
      const endScale = 1 - nextRel * SCALE_STEP;
      const startTilt = prevRel % 2 === 1 ? 1.2 : -1.0;
      const endTilt = nextRel === 0 ? 0 : nextRel % 2 === 1 ? 1.2 : -1.0;
      const startOpacity = Math.max(0.55, 1 - prevRel * 0.14);
      const endOpacity = Math.max(0.55, 1 - nextRel * 0.14);

      return {
        zIndex: MAX_VISIBLE - prevRel,
        opacity: interpolate(p, [0, 1], [startOpacity, endOpacity], Extrapolation.CLAMP),
        transform: [
          { translateY: interpolate(p, [0, 1], [startY, endY], Extrapolation.CLAMP) },
          { scale: interpolate(p, [0, 1], [startScale, endScale], Extrapolation.CLAMP) },
          { rotate: `${interpolate(p, [0, 1], [startTilt, endTilt], Extrapolation.CLAMP)}deg` },
        ],
      };
    }

    // 3. Kartu berikutnya yang baru muncul dari belakang tumpukan
    if (prevRel === backSlot + 1) {
      const endOpacity = Math.max(0.55, 1 - backSlot * 0.14);
      return {
        zIndex: 1,
        opacity: interpolate(p, [0.15, 1], [0, endOpacity], Extrapolation.CLAMP),
        transform: [
          { translateY: backSlot * STACK_GAP_Y },
          { scale: 1 - backSlot * SCALE_STEP },
          { rotate: `${backSlot % 2 === 1 ? 1.2 : -1.0}deg` },
        ],
      };
    }

    // 4. Kartu lain yang tersembunyi di belakang
    return {
      zIndex: -1,
      opacity: 0,
      transform: [
        { translateY: backSlot * STACK_GAP_Y },
        { scale: 1 - backSlot * SCALE_STEP },
      ],
    };
  });

  return (
    <Animated.View
      pointerEvents="none"
      style={[
        {
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: CARD_HEIGHT,
        },
        animatedStyle,
      ]}
    >
      <LinearGradient
        colors={themeCard.colors}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={{
          flex: 1,
          borderRadius: 26,
          padding: 20,
          borderWidth: 1,
          borderColor: themeCard.borderColor,
          justifyContent: 'space-between',
        }}
      >
        {/* Top Row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            {logo ? (
              <Image
                source={logo}
                resizeMode="cover"
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: '#FFFFFF',
                }}
              />
            ) : (
              <View
                style={{
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  backgroundColor: themeCard.badgeBg,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <FallbackIcon size={22} color={themeCard.textColor} />
              </View>
            )}
            <View>
              <Txt w="extrabold" style={{ fontSize: 18, color: themeCard.textColor }}>
                {wallet.name}
              </Txt>
              <Txt style={{ fontSize: 12, color: themeCard.mutedColor }}>
                {groupText}
              </Txt>
            </View>
          </View>

          <View
            style={{
              paddingHorizontal: 10,
              paddingVertical: 5,
              borderRadius: 999,
              backgroundColor: themeCard.badgeBg,
              flexDirection: 'row',
              alignItems: 'center',
              gap: 5,
            }}
          >
            <Layers size={12} color={themeCard.textColor} />
            <Txt w="bold" style={{ fontSize: 11, color: themeCard.textColor }}>
              {idx + 1}/{totalCount}
            </Txt>
          </View>
        </View>

        {/* Bottom Row */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'flex-end',
            justifyContent: 'space-between',
          }}
        >
          <View>
            <Txt style={{ fontSize: 12, color: themeCard.mutedColor, marginBottom: 3 }}>
              {t.cardBalanceLabel}
            </Txt>
            <Txt w="extrabold" style={{ fontSize: 24, color: themeCard.textColor }}>
              {formatMoney(wallet.balance)}
            </Txt>
          </View>
          <Txt w="semibold" style={{ fontSize: 11, color: themeCard.mutedColor }}>
            {totalCount > 1 ? t.tapToSwap : groupText}
          </Txt>
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

export default function StackedWalletDeck({
  wallets,
  selectedId,
  onSelect,
  onLongPress,
}: Props) {
  const offset = useSharedValue(0);
  const targetStep = useSharedValue(0);
  const pressScale = useSharedValue(1);

  useEffect(() => {
    if (wallets.length === 0) {
      offset.value = 0;
      targetStep.value = 0;
      return;
    }

    if (selectedId) {
      const targetIdx = wallets.findIndex((w) => w.id === selectedId);
      if (targetIdx !== -1) {
        const currentIdx = ((targetStep.value % wallets.length) + wallets.length) % wallets.length;
        if (currentIdx !== targetIdx) {
          targetStep.value = targetIdx;
          offset.value = targetIdx;
        }
        return;
      }
    }

    offset.value = 0;
    targetStep.value = 0;
  }, [wallets, selectedId, offset, targetStep]);

  const handlePressIn = () => {
    if (wallets.length <= 1) return;
    pressScale.value = withSpring(0.975, { damping: 18, stiffness: 260 });
  };

  const handlePressOut = () => {
    pressScale.value = withSpring(1, { damping: 16, stiffness: 220 });
  };

  const handleSwap = () => {
    if (wallets.length <= 1) return;
    pressScale.value = withSpring(1, { damping: 16, stiffness: 240 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});

    const next = targetStep.value + 1;
    targetStep.value = next;
    offset.value = withTiming(next, {
      duration: SWAP_DURATION,
      easing: Easing.bezier(0.22, 0.85, 0.25, 1),
    });

    const nextWallet = wallets[next % wallets.length];
    if (nextWallet) onSelect?.(nextWallet.id);
  };

  const handleLongPress = () => {
    if (wallets.length === 0 || !onLongPress) return;
    pressScale.value = withSpring(1, { damping: 16, stiffness: 240 });
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium).catch(() => {});

    const currentIdx = ((targetStep.value % wallets.length) + wallets.length) % wallets.length;
    const currentWallet = wallets[currentIdx];
    if (currentWallet) onLongPress(currentWallet);
  };

  if (wallets.length === 0) return null;

  const visibleCount = Math.min(wallets.length, MAX_VISIBLE);

  return (
    <View
      style={{
        height: CARD_HEIGHT + (visibleCount - 1) * STACK_GAP_Y + 6,
        position: 'relative',
      }}
    >
      {wallets.map((wallet, idx) => (
        <DeckCard
          key={wallet.id}
          wallet={wallet}
          idx={idx}
          totalCount={wallets.length}
          offset={offset}
          pressScale={pressScale}
        />
      ))}

      {/* Area tap tunggal di atas kartu terdepan */}
      <Pressable
        onPress={handleSwap}
        onLongPress={onLongPress ? handleLongPress : undefined}
        delayLongPress={400}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        style={{
          position: 'absolute',
          left: 0,
          right: 0,
          top: 0,
          height: CARD_HEIGHT,
          zIndex: MAX_VISIBLE + 10,
        }}
      />
    </View>
  );
}