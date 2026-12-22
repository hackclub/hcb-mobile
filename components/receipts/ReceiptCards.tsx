import Icon from "@thedev132/hackclub-icons-rn";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, View } from "react-native";
import Animated, { Easing, withTiming } from "react-native-reanimated";
import Svg, { Path } from "react-native-svg";

import { Text } from "@/components/Text";
import IconButton from "@/components/ui/IconButton";
import Receipt from "@/lib/types/Receipt";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  fillColor,
  palette,
  radii,
  readableTextColor,
  rowBorderColor,
  screenPadding,
} from "@/styles/theme";

const COVER_HEIGHT = 150;
/** Wide enough for the date, and narrow enough to show there is a next one. */
const CARD_WIDTH = 250;
const TOOTH = 8;

function ZoomAndFadeIn() {
  "worklet";
  const animations = {
    opacity: withTiming(1, { duration: 300 }),
    transform: [
      {
        scale: withTiming(1, {
          duration: 500,
          // Must not go past full size: the lists around receipts clip
          // anything larger, and the animation can stop before it settles.
          easing: Easing.out(Easing.cubic),
        }),
      },
    ],
  };
  const initialValues = {
    opacity: 0,
    transform: [{ scale: 0.5 }],
  };
  return {
    initialValues,
    animations,
  };
}

/** The torn bottom edge of a till receipt. */
function TornEdge({ width }: { width: number }) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  // Stretched a little so that a whole number of teeth fits.
  const teeth = Math.max(1, Math.round(width / (TOOTH * 2)));
  const half = width / teeth / 2;

  const edge = Array.from(
    { length: teeth },
    (_, i) => `L${(2 * i + 1) * half} ${TOOTH} L${(2 * i + 2) * half} 0.5`,
  ).join(" ");

  return (
    <Svg width={width} height={TOOTH + 1} accessible={false}>
      <Path d={`M0 0 L0 0.5 ${edge} L${width} 0 Z`} fill={themeColors.card} />
      <Path
        d={`M0 0.5 ${edge}`}
        fill="none"
        stroke={cardBorderColor(isDark)}
        strokeWidth={StyleSheet.hairlineWidth * 2}
        strokeLinejoin="round"
      />
    </Svg>
  );
}

/** An uploaded receipt: tap to open it, or delete it from the corner. */
function ReceiptCard({
  receipt,
  width,
  addedByYou,
  onPress,
  onDelete,
  deleting,
  deleteDisabled,
}: {
  receipt: Receipt;
  width: number;
  addedByYou?: boolean;
  onPress: () => void;
  onDelete: () => void;
  deleting: boolean;
  deleteDisabled?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const [previewFailed, setPreviewFailed] = useState(false);
  const added = `${addedByYou ? "You added" : "Added"} ${formatDistanceToNowStrict(
    parseISO(receipt.created_at),
    { addSuffix: true },
  )}`;
  const mutedColor = readableTextColor(palette.muted, isDark);

  return (
    <Animated.View entering={ZoomAndFadeIn} style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${receipt.filename ?? "Receipt"}. ${added}`}
        accessibilityHint="Opens the receipt"
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        <View
          style={{
            backgroundColor: themeColors.card,
            borderColor: cardBorderColor(isDark),
            borderWidth: StyleSheet.hairlineWidth,
            borderBottomWidth: 0,
            borderTopLeftRadius: radii.lg,
            borderTopRightRadius: radii.lg,
            overflow: "hidden",
          }}
        >
          {receipt.preview_url && !previewFailed ? (
            <Image
              source={{ uri: receipt.preview_url }}
              onError={() => setPreviewFailed(true)}
              contentFit="cover"
              contentPosition="top"
              style={{ width: "100%", height: COVER_HEIGHT }}
            />
          ) : (
            <View
              style={{
                height: COVER_HEIGHT,
                gap: 4,
                alignItems: "center",
                justifyContent: "center",
                backgroundColor: fillColor(isDark),
              }}
            >
              <Icon glyph="docs" size={36} color={mutedColor} />
              <Text
                style={{ color: mutedColor, fontSize: 13, fontWeight: "600" }}
              >
                {receipt.filename?.match(/\.(\w+)$/)?.[1].toUpperCase() ??
                  "File"}
              </Text>
            </View>
          )}
          <View
            style={{
              paddingHorizontal: 14,
              paddingVertical: 10,
              gap: 2,
              borderTopWidth: StyleSheet.hairlineWidth,
              borderTopColor: rowBorderColor(isDark),
            }}
          >
            <Text
              numberOfLines={1}
              ellipsizeMode="middle"
              style={{ fontWeight: "600" }}
            >
              {receipt.filename ?? "Receipt"}
            </Text>
            <Text style={{ color: palette.muted, fontSize: 14 }}>{added}</Text>
          </View>
        </View>
        <TornEdge width={width} />
      </Pressable>
      {/* A sibling of the card, not its child: screen readers treat a touchable
          as one element and can't reach buttons nested in it. */}
      <View style={{ position: "absolute", top: 8, right: 8 }}>
        <IconButton
          icon="delete"
          tone="error"
          opaque
          onPress={onDelete}
          loading={deleting}
          disabled={deleting || deleteDisabled}
          accessibilityLabel="Delete receipt"
        />
      </View>
    </Animated.View>
  );
}

/** Receipts side by side. One on its own takes the whole width. */
export default function ReceiptCards({
  receipts,
  addedByYou,
  onOpen,
  onDelete,
  deletingId,
  deleteDisabled,
}: {
  receipts: Receipt[];
  addedByYou?: boolean;
  onOpen: (receipt: Receipt) => void;
  onDelete: (receipt: Receipt) => void;
  deletingId: string | null;
  deleteDisabled?: boolean;
}) {
  const [width, setWidth] = useState(0);

  return (
    <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
      {width > 0 && (
        <ScrollView
          horizontal
          scrollEnabled={receipts.length > 1}
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -screenPadding }}
          contentContainerStyle={{ gap: 12, paddingHorizontal: screenPadding }}
        >
          {receipts.map((receipt) => (
            <ReceiptCard
              key={receipt.id}
              receipt={receipt}
              width={receipts.length === 1 ? width : CARD_WIDTH}
              addedByYou={addedByYou}
              onPress={() => onOpen(receipt)}
              onDelete={() => onDelete(receipt)}
              deleting={deletingId === receipt.id}
              deleteDisabled={deleteDisabled}
            />
          ))}
        </ScrollView>
      )}
    </View>
  );
}
