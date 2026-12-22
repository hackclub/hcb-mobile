import Icon from "@thedev132/hackclub-icons-rn";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { Pressable, View } from "react-native";
import Animated, { Easing, withTiming } from "react-native-reanimated";

import DeleteReceiptButton from "@/components/receipts/DeleteReceiptButton";
import { Text } from "@/components/Text";
import Receipt from "@/lib/types/Receipt";
import { useIsDark } from "@/lib/useColorScheme";
import { cardBorderColor, palette, radii } from "@/styles/theme";

export const RECEIPT_THUMBNAIL = { width: 100, height: 132 };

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

/** An uploaded receipt: tap to open it, or delete it from the corner. */
export default function ReceiptThumbnail({
  receipt,
  onPress,
  onDelete,
  deleting,
  deleteDisabled,
}: {
  receipt: Receipt;
  onPress: () => void;
  onDelete: () => void;
  deleting: boolean;
  deleteDisabled?: boolean;
}) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const age = `${formatDistanceToNowStrict(parseISO(receipt.created_at))} ago`;

  const frame = {
    ...RECEIPT_THUMBNAIL,
    borderRadius: radii.md,
    borderWidth: 1,
    borderColor: cardBorderColor(isDark),
    backgroundColor: themeColors.background,
  };

  return (
    <Animated.View
      entering={ZoomAndFadeIn}
      style={{ width: RECEIPT_THUMBNAIL.width }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Receipt added ${age}`}
        accessibilityHint="Opens the receipt"
        onPress={onPress}
        style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
      >
        {receipt.preview_url ? (
          <Image source={{ uri: receipt.preview_url }} style={frame} />
        ) : (
          <View
            style={[frame, { alignItems: "center", justifyContent: "center" }]}
          >
            <Icon glyph="photo" size={40} color={palette.muted} />
          </View>
        )}
        <Text style={{ color: palette.muted, fontSize: 12, marginTop: 6 }}>
          {age}
        </Text>
      </Pressable>
      <DeleteReceiptButton
        onPress={onDelete}
        deleting={deleting}
        disabled={deleting || deleteDisabled}
      />
    </Animated.View>
  );
}
