import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";

import Button from "@/components/Button";
import DateField from "@/components/DateField";
import TagChip from "@/components/tags/TagChip";
import { Text } from "@/components/Text";
import { filterCallbackStore } from "@/lib/filterCallbackStore";
import { TransactionFilters } from "@/lib/organization/useTransactions";
import Tag from "@/lib/types/Tag";
import { useIsDark } from "@/lib/useColorScheme";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, subTextColor } from "@/styles/theme";
import { fromDateParam, normalizeAmount } from "@/utils/transactionFilters";

export default function TransactionFilterScreen() {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const params = useLocalSearchParams<{ id: string; filters?: string }>();

  const subColor = subTextColor(isDark);
  const borderColor = cardBorderColor(isDark);

  const cardStyle = {
    backgroundColor: themeColors.card,
    borderRadius: 8,
    borderWidth: 1,
    borderColor,
  } as const;

  const initialFilters: TransactionFilters = params.filters
    ? JSON.parse(params.filters)
    : {};
  const [draft, setDraft] = useState<TransactionFilters>(initialFilters);

  const { data: tags } = useOfflineSWR<Tag[]>(
    `tags?organization_id=${params.id}`,
  );

  const set = (patch: Partial<TransactionFilters>) =>
    setDraft((d) => ({ ...d, ...patch }));

  const handleApply = () => {
    filterCallbackStore.apply({
      ...draft,
      minimumAmount: normalizeAmount(draft.minimumAmount),
      maximumAmount: normalizeAmount(draft.maximumAmount),
    });
    router.dismiss();
  };

  const handleClear = () => {
    filterCallbackStore.apply({});
    router.dismiss();
  };

  const labelStyle = {
    fontSize: 12,
    fontWeight: "600" as const,
    color: subColor,
    textTransform: "uppercase" as const,
    letterSpacing: 0.5,
    marginBottom: 8,
    marginLeft: 2,
  };

  const inputStyle = {
    color: themeColors.text,
    fontSize: 15,
    flex: 1,
    paddingVertical: 0,
  };

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: 16,
        paddingTop: 16,
        paddingBottom: 40,
        gap: 16,
      }}
      showsVerticalScrollIndicator={false}
    >
      {/* Type */}
      <View>
        <Text style={labelStyle}>Type</Text>
        <View
          style={{
            ...cardStyle,
            flexDirection: "row",
            padding: 4,
            gap: 2,
          }}
        >
          {(
            [
              { label: "All", value: undefined },
              { label: "Expenses", value: "expenses" },
              { label: "Revenue", value: "revenue" },
            ] as { label: string; value: TransactionFilters["type"] }[]
          ).map(({ label, value }) => {
            const active = draft.type === value;
            return (
              <Pressable
                key={label}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                onPress={() => set({ type: value })}
                style={{
                  flex: 1,
                  paddingVertical: 8,
                  borderRadius: 6,
                  alignItems: "center",
                  backgroundColor: active
                    ? isDark
                      ? "rgba(255,255,255,0.12)"
                      : "rgba(0,0,0,0.07)"
                    : "transparent",
                }}
              >
                <Text
                  style={{
                    fontSize: 13,
                    fontWeight: active ? "600" : "400",
                    color: active ? themeColors.text : subColor,
                  }}
                >
                  {label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Date range */}
      <View>
        <Text style={labelStyle}>Date range</Text>
        <View style={{ ...cardStyle, overflow: "hidden" }}>
          <DateField
            label="From"
            value={draft.startDate}
            onChange={(startDate) =>
              set({
                startDate,
                // Every day can be picked, so drop an end the new start passed.
                ...(startDate &&
                  draft.endDate &&
                  startDate > draft.endDate && { endDate: undefined }),
              })
            }
            initialDate={
              draft.endDate ? fromDateParam(draft.endDate) : undefined
            }
            maximumDate={new Date()}
          />
          <View
            style={{
              height: 1,
              backgroundColor: borderColor,
              marginHorizontal: 14,
            }}
          />
          <DateField
            label="To"
            value={draft.endDate}
            onChange={(endDate) =>
              set({
                endDate,
                ...(endDate &&
                  draft.startDate &&
                  endDate < draft.startDate && { startDate: undefined }),
              })
            }
            maximumDate={new Date()}
          />
        </View>
      </View>

      {/* Amount range */}
      <View>
        <Text style={labelStyle}>Amount range</Text>
        <View style={{ ...cardStyle, overflow: "hidden" }}>
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 14,
              paddingVertical: 12,
              gap: 8,
            }}
          >
            <Text style={{ color: subColor, fontSize: 15 }}>$</Text>
            <TextInput
              value={draft.minimumAmount ?? ""}
              onChangeText={(v) => set({ minimumAmount: v || undefined })}
              placeholder="Min amount"
              placeholderTextColor={subColor}
              style={inputStyle}
              keyboardType="decimal-pad"
            />
          </View>
          <View
            style={{
              height: 1,
              backgroundColor: borderColor,
              marginHorizontal: 14,
            }}
          />
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              paddingHorizontal: 14,
              paddingVertical: 12,
              gap: 8,
            }}
          >
            <Text style={{ color: subColor, fontSize: 15 }}>$</Text>
            <TextInput
              value={draft.maximumAmount ?? ""}
              onChangeText={(v) => set({ maximumAmount: v || undefined })}
              placeholder="Max amount"
              placeholderTextColor={subColor}
              style={inputStyle}
              keyboardType="decimal-pad"
            />
          </View>
        </View>
      </View>

      {/* Tags */}
      {tags && tags.length > 0 && (
        <View>
          <Text style={labelStyle}>Tag</Text>
          <View
            style={{
              ...cardStyle,
              padding: 14,
              flexDirection: "row",
              flexWrap: "wrap",
              gap: 8,
            }}
          >
            {tags.map((tag) => (
              <Pressable
                key={tag.id}
                accessibilityRole="button"
                accessibilityState={{ selected: draft.tagId === tag.id }}
                onPress={() =>
                  set({ tagId: draft.tagId === tag.id ? undefined : tag.id })
                }
                style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
              >
                <TagChip tag={tag} active={draft.tagId === tag.id} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      {/* Apply */}
      <Button onPress={handleApply}>Apply filters</Button>

      {/* Clear */}
      <Pressable
        accessibilityRole="button"
        onPress={handleClear}
        style={({ pressed }) => ({
          alignItems: "center",
          paddingVertical: 4,
          opacity: pressed ? 0.5 : 1,
        })}
      >
        <Text style={{ color: subColor, fontSize: 15 }}>Clear all filters</Text>
      </Pressable>
    </ScrollView>
  );
}
