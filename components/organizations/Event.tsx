import Ionicons from "@expo/vector-icons/Ionicons";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { memo } from "react";
import { View, TouchableHighlight, StyleSheet, ViewProps } from "react-native";
import useSWR from "swr";

import EventBalance from "./EventBalance";

import Badge from "@/components/Badge";
import { OrgAvatar } from "@/components/organizations/transfer/OrgSelectField";
import { Text } from "@/components/Text";
import { REORDER_LONG_PRESS_MS } from "@/lib/reorderTiming";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { cardBorderColor, palette, radii } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

const Event = memo(
  function Event({
    event,
    hideBalance = false,
    onPress,
    drag,
    isActive,
    style,
  }: ViewProps & {
    event: Organization;
    hideBalance?: boolean;
    showTransactions?: boolean;
    onPress?: () => void;
    isActive?: boolean;
    drag?: () => void;
  }) {
    const { data } = useSWR<OrganizationExpanded>(
      hideBalance ? null : `organizations/${event.id}`,
      { keepPreviousData: true },
    );

    const { colors: themeColors } = useTheme();

    const isDark = useIsDark();
    const largeText = useLargeText();

    const contentView = (
      <>
        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            padding: 16,
            gap: 14,
          }}
        >
          <OrgAvatar org={event} size={44} />
          <View style={{ flexDirection: "column", flex: 1 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 8,
                flexWrap: "wrap",
              }}
            >
              <Text
                maxFontSizeMultiplier={1.8}
                numberOfLines={largeText ? undefined : 1}
                style={{
                  color: themeColors.text,
                  fontSize: 17,
                  fontWeight: "600",
                  flexShrink: 1,
                }}
              >
                {event.name}
              </Text>
              {data?.playground_mode && (
                <Badge color={palette.blue}>Playground</Badge>
              )}
            </View>
            {!hideBalance && (
              <View style={{ marginTop: 2 }}>
                <EventBalance balance_cents={data?.balance_cents} />
              </View>
            )}
          </View>
          <Ionicons name="chevron-forward" size={18} color={palette.muted} />
        </View>
      </>
    );

    return (
      <TouchableHighlight
        accessibilityRole="button"
        onPress={onPress}
        delayLongPress={REORDER_LONG_PRESS_MS}
        onLongPress={() => {
          Haptics.dragStartAsync();
          drag?.();
        }}
        disabled={isActive}
        underlayColor={isActive ? "transparent" : themeColors.background}
        activeOpacity={isActive ? 1 : 0.7}
        style={{ borderRadius: radii.lg, overflow: "hidden" }}
      >
        {event.background_image ? (
          <View
            style={{
              backgroundColor: themeColors.card,
              borderRadius: radii.lg,
              overflow: "hidden",
              position: "relative",
              borderWidth: StyleSheet.hairlineWidth,
              borderColor: cardBorderColor(isDark),
            }}
          >
            <Image
              source={{ uri: event.background_image }}
              cachePolicy="memory-disk"
              placeholder={{ blurhash: "L6PZfSi_.AyE_3t7t7R**0o#DgR4" }}
              placeholderContentFit="cover"
              transition={0}
              recyclingKey={event.background_image}
              priority="high"
              style={{
                position: "absolute",
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
                width: "100%",
                height: "100%",
                backgroundColor: themeColors.card,
                borderRadius: radii.lg,
              }}
              contentFit="cover"
            />
            <View
              style={{
                backgroundColor: isDark
                  ? "rgba(37, 36, 41, 0.85)"
                  : "rgba(255, 255, 255, 0.88)",
                borderRadius: radii.lg,
                position: "relative",
                zIndex: 1,
              }}
            >
              {contentView}
            </View>
          </View>
        ) : (
          <View
            style={StyleSheet.compose(
              {
                backgroundColor: themeColors.card,
                borderRadius: radii.lg,
                overflow: "hidden",
                borderWidth: StyleSheet.hairlineWidth,
                borderColor: cardBorderColor(isDark),
              },
              style,
            )}
          >
            {contentView}
          </View>
        )}
      </TouchableHighlight>
    );
  },
  (prevProps, nextProps) => {
    return (
      prevProps.event.id === nextProps.event.id &&
      prevProps.event.name === nextProps.event.name &&
      prevProps.event.icon === nextProps.event.icon &&
      prevProps.event.background_image === nextProps.event.background_image &&
      prevProps.hideBalance === nextProps.hideBalance &&
      prevProps.isActive === nextProps.isActive &&
      // Changes with the row's position. A stale one would lift another row.
      prevProps.drag === nextProps.drag
    );
  },
);

export default Event;
