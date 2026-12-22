import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { Dispatch, SetStateAction, useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { useDebouncedCallback } from "use-debounce";

import { Text } from "@/components/Text";
import { TransactionFilters } from "@/lib/organization/useTransactions";
import Tag from "@/lib/types/Tag";
import { useIsDark } from "@/lib/useColorScheme";
import {
  cardBorderColor,
  palette,
  placeholderColor,
  radii,
  readableTextColor,
} from "@/styles/theme";
import {
  countSheetFilters,
  describeAmountRange,
  describeDateRange,
  hasActiveFilters,
} from "@/utils/transactionFilters";

const SEARCH_DEBOUNCE_MS = 400;

interface TransactionFilterBarProps {
  filters: TransactionFilters;
  setFilters: Dispatch<SetStateAction<TransactionFilters>>;
  tags?: Tag[];
  onOpenFilters: () => void;
}

export default function TransactionFilterBar({
  filters,
  setFilters,
  tags,
  onOpenFilters,
}: TransactionFilterBarProps) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const mutedColor = readableTextColor(palette.muted, isDark);
  const borderColor = cardBorderColor(isDark);

  // Kept apart from the applied filters so typing doesn't refetch on every key.
  const [searchText, setSearchText] = useState(filters.search ?? "");
  const applySearch = useDebouncedCallback((text: string) => {
    setFilters((f) => ({ ...f, search: text.trim() || undefined }));
  }, SEARCH_DEBOUNCE_MS);

  const updateSearch = (text: string) => {
    setSearchText(text);
    applySearch(text);
  };

  const clearSearch = () => {
    updateSearch("");
    applySearch.flush();
  };

  const clearAll = () => {
    applySearch.cancel();
    setSearchText("");
    setFilters({});
  };

  const sheetFilterCount = countSheetFilters(filters);
  const filterColor =
    sheetFilterCount > 0
      ? readableTextColor(palette.blue, isDark)
      : themeColors.text;
  const dateLabel = describeDateRange(filters);
  const amountLabel = describeAmountRange(filters);

  const chips: { label: string; cleared: Partial<TransactionFilters> }[] = [];
  if (filters.type) {
    chips.push({
      label: filters.type === "expenses" ? "Expenses" : "Revenue",
      cleared: { type: undefined },
    });
  }
  if (dateLabel) {
    chips.push({
      label: dateLabel,
      cleared: { startDate: undefined, endDate: undefined },
    });
  }
  if (amountLabel) {
    chips.push({
      label: amountLabel,
      cleared: { minimumAmount: undefined, maximumAmount: undefined },
    });
  }
  if (filters.tagId) {
    chips.push({
      label: tags?.find((t) => t.id === filters.tagId)?.label ?? "Tag",
      cleared: { tagId: undefined },
    });
  }

  return (
    <View style={{ gap: 10 }}>
      <View style={{ flexDirection: "row", gap: 8 }}>
        <View
          style={{
            flex: 1,
            flexDirection: "row",
            alignItems: "center",
            gap: 8,
            minHeight: 44,
            paddingHorizontal: 12,
            backgroundColor: themeColors.card,
            borderRadius: radii.md,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor,
          }}
        >
          <Ionicons name="search-outline" size={17} color={mutedColor} />
          <TextInput
            value={searchText}
            onChangeText={updateSearch}
            onSubmitEditing={() => applySearch.flush()}
            placeholder="Search transactions"
            placeholderTextColor={placeholderColor(isDark)}
            accessibilityLabel="Search transactions"
            autoCapitalize="none"
            autoCorrect={false}
            returnKeyType="search"
            style={{
              flex: 1,
              color: themeColors.text,
              fontSize: 16,
              paddingVertical: 0,
            }}
          />
          {searchText.length > 0 && (
            <Pressable
              onPress={clearSearch}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLabel="Clear search"
            >
              <Ionicons name="close-circle" size={18} color={mutedColor} />
            </Pressable>
          )}
        </View>
        <Pressable
          onPress={onOpenFilters}
          accessibilityRole="button"
          accessibilityLabel={
            sheetFilterCount > 0
              ? `Filters, ${sheetFilterCount} active`
              : "Filters"
          }
          style={({ pressed }) => ({
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "center",
            gap: 5,
            minWidth: 44,
            minHeight: 44,
            paddingHorizontal: 12,
            borderRadius: radii.md,
            borderCurve: "continuous",
            borderWidth: 1,
            borderColor: sheetFilterCount > 0 ? palette.blue : borderColor,
            backgroundColor:
              sheetFilterCount > 0 ? `${palette.blue}26` : themeColors.card,
            opacity: pressed ? 0.7 : 1,
          })}
        >
          <Ionicons name="options-outline" size={18} color={filterColor} />
          {sheetFilterCount > 0 && (
            <Text
              style={{ color: filterColor, fontSize: 15, fontWeight: "600" }}
            >
              {sheetFilterCount}
            </Text>
          )}
        </Pressable>
      </View>

      {hasActiveFilters(filters) && (
        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            alignItems: "center",
            gap: 8,
          }}
        >
          {chips.map(({ label, cleared }) => (
            <Pressable
              key={label}
              onPress={() => setFilters((f) => ({ ...f, ...cleared }))}
              hitSlop={4}
              accessibilityRole="button"
              accessibilityLabel={`Remove filter: ${label}`}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 5,
                minHeight: 34,
                paddingHorizontal: 12,
                paddingVertical: 6,
                borderRadius: radii.pill,
                borderWidth: 1,
                borderColor,
                backgroundColor: themeColors.card,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ color: themeColors.text, fontSize: 14 }}>
                {label}
              </Text>
              <Ionicons name="close" size={14} color={mutedColor} />
            </Pressable>
          ))}
          <Pressable
            onPress={clearAll}
            hitSlop={8}
            accessibilityRole="button"
            style={({ pressed }) => ({
              paddingVertical: 6,
              opacity: pressed ? 0.6 : 1,
            })}
          >
            <Text
              style={{ color: palette.muted, fontSize: 14, fontWeight: "500" }}
            >
              Clear all
            </Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}
