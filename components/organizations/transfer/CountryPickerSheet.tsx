import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useMemo, useState } from "react";
import { FlatList, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { SearchField } from "./TransferFormUI";

import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListSeparator } from "@/components/ui/List";
import { setPendingCountry } from "@/lib/countryPickerStore";
import { WIRE_COUNTRIES } from "@/lib/wireCountryFields";
import { palette, screenPadding } from "@/styles/theme";

export default function CountryPickerSheet() {
  const { selected } = useLocalSearchParams<{ selected?: string }>();
  const { bottom } = useSafeAreaInsets();
  const [query, setQuery] = useState("");

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return WIRE_COUNTRIES;
    return WIRE_COUNTRIES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q),
    );
  }, [query]);

  const handleSelect = (code: string) => {
    setPendingCountry(code);
    router.back();
  };

  return (
    // No backgroundColor: the formSheet's own material shows through, matching
    // the translucent native header above it.
    <View style={{ flex: 1 }}>
      <FlatList
        style={{ flex: 1 }}
        data={results}
        keyExtractor={(item) => item.code}
        keyboardShouldPersistTaps="handled"
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 8,
          paddingBottom: bottom + 24,
        }}
        ItemSeparatorComponent={() => <ListSeparator inset={0} />}
        ListHeaderComponent={
          <SearchField
            value={query}
            onChangeText={setQuery}
            placeholder="Search countries"
            style={{ marginBottom: 8 }}
          />
        }
        ListEmptyComponent={
          <EmptyMessage
            ionicon="search"
            title="No countries found"
            message={`Nothing matches “${query}”.`}
          />
        }
        renderItem={({ item }) => {
          const isSelected = item.code === selected;
          return (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: isSelected }}
              onPress={() => handleSelect(item.code)}
              style={({ pressed }) => ({
                minHeight: 50,
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                paddingVertical: 12,
                opacity: pressed ? 0.6 : 1,
              })}
            >
              <Text style={{ flex: 1, fontWeight: isSelected ? "600" : "400" }}>
                {item.name}
              </Text>
              <Text style={{ color: palette.muted, fontSize: 15 }}>
                {item.code}
              </Text>
              {isSelected ? (
                <Ionicons name="checkmark" size={20} color={palette.blue} />
              ) : null}
            </Pressable>
          );
        }}
      />
    </View>
  );
}
