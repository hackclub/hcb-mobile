import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import React, { ReactElement } from "react";
import { Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import Transaction from "@/lib/types/Transaction";
import { useLargeText } from "@/lib/useLargeText";
import { palette } from "@/styles/theme";

interface Detail {
  label: string;
  value: ReactElement | string;
  onPress?: () => void;
  pressIconName?: React.ComponentProps<typeof Ionicons>["name"];
  fontFamily?: string;
}

export function descriptionDetail(
  org: string,
  transaction: Transaction,
): Detail {
  return {
    label: "Memo",
    value: transaction.memo ? transaction.memo : "Add a memo",
    onPress() {
      router.push({
        pathname: "/(app)/(events)/[id]/transactions/[transactionId]/rename",
        params: {
          id: org,
          transactionId: transaction.id,
          transaction: JSON.stringify(transaction),
        },
      });
    },
  };
}

export default function TransactionDetails({
  details,
  title,
}: {
  details: Detail[];
  title?: string;
}) {
  const { colors: themeColors } = useTheme();
  const largeText = useLargeText();

  return (
    <View style={{ marginBottom: 24 }}>
      {title && <SectionTitle>{title}</SectionTitle>}
      <Card>
        {details.map(
          (
            {
              label,
              value,
              onPress,
              pressIconName = "chevron-forward",
              fontFamily,
            },
            index,
          ) => {
            const rowContent = (
              <View
                style={{
                  flexDirection: largeText ? "column" : "row",
                  justifyContent: "space-between",
                  alignItems: largeText ? "stretch" : "center",
                  minHeight: 48,
                  paddingHorizontal: 16,
                  paddingVertical: 12,
                  gap: largeText ? 4 : 16,
                }}
              >
                <Text
                  style={{ color: palette.muted, fontSize: 15, flexShrink: 0 }}
                >
                  {label}
                </Text>
                {typeof value === "string" ? (
                  <Text
                    numberOfLines={largeText ? undefined : 3}
                    style={{
                      color: themeColors.text,
                      ...(!largeText && { flex: 1, textAlign: "right" }),
                      fontFamily,
                      fontSize: 15,
                    }}
                    selectable
                  >
                    {value}
                  </Text>
                ) : (
                  // A row with `justifyContent`, not a column with
                  // `alignItems`: element values are usually Badges, and Badge
                  // sets `alignSelf: "flex-start"`, which overrides a parent's
                  // `alignItems` and left-aligned them in the value column.
                  // On a row, horizontal placement is the main axis, so
                  // `justifyContent` wins and the child's `alignSelf` only
                  // affects vertical alignment.
                  <View
                    style={{
                      ...(!largeText && { flex: 1 }),
                      flexDirection: "row",
                      justifyContent: largeText ? "flex-start" : "flex-end",
                      flexWrap: "wrap",
                      gap: 6,
                    }}
                  >
                    {value}
                  </View>
                )}
                {onPress && !largeText && (
                  <Ionicons
                    name={pressIconName}
                    size={18}
                    color={palette.muted}
                    style={{ marginLeft: -8 }}
                  />
                )}
              </View>
            );

            return (
              <View key={label}>
                {index > 0 && <ListSeparator />}
                {onPress ? (
                  <Pressable
                    accessibilityRole="button"
                    onPress={onPress}
                    style={({ pressed }) =>
                      pressed && { backgroundColor: themeColors.background }
                    }
                  >
                    {rowContent}
                  </Pressable>
                ) : (
                  rowContent
                )}
              </View>
            );
          },
        )}
      </Card>
    </View>
  );
}
