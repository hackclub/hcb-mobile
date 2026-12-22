import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, View } from "react-native";

import Button from "@/components/Button";
import DateField from "@/components/DateField";
import {
  FormField,
  FormSection,
} from "@/components/organizations/transfer/TransferFormUI";
import TagChip from "@/components/tags/TagChip";
import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { filterCallbackStore } from "@/lib/filterCallbackStore";
import { TransactionFilters } from "@/lib/organization/useTransactions";
import Tag from "@/lib/types/Tag";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, screenPadding } from "@/styles/theme";
import { fromDateParam, normalizeAmount } from "@/utils/transactionFilters";

export default function TransactionFilterScreen() {
  const isDark = useIsDark();
  const params = useLocalSearchParams<{ id: string; filters?: string }>();

  const largeText = useLargeText();

  const initialFilters: TransactionFilters = params.filters
    ? JSON.parse(params.filters)
    : {};
  const [draft, setDraft] = useState<TransactionFilters>(initialFilters);

  const [openDate, setOpenDate] = useState<"start" | "end" | null>(null);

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

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: screenPadding,
        paddingBottom: 40,
        gap: 24,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View>
        <SectionTitle small>Type</SectionTitle>
        <SegmentedControl
          accessibilityLabel="Type"
          options={[
            { key: "all", label: "All" },
            { key: "expenses", label: "Expenses" },
            { key: "revenue", label: "Revenue" },
          ]}
          value={draft.type ?? "all"}
          onChange={(type) => set({ type: type === "all" ? undefined : type })}
        />
      </View>

      <View>
        <SectionTitle small>Dates</SectionTitle>
        <Card>
          <DateField
            label="From"
            value={draft.startDate}
            onChange={(startDate) => set({ startDate })}
            maximumDate={
              draft.endDate ? fromDateParam(draft.endDate) : new Date()
            }
            open={openDate === "start"}
            onOpenChange={(open) => setOpenDate(open ? "start" : null)}
          />
          <ListSeparator />
          <DateField
            label="To"
            value={draft.endDate}
            onChange={(endDate) => set({ endDate })}
            minimumDate={
              draft.startDate ? fromDateParam(draft.startDate) : undefined
            }
            maximumDate={new Date()}
            open={openDate === "end"}
            onOpenChange={(open) => setOpenDate(open ? "end" : null)}
          />
        </Card>
      </View>

      <FormSection title="Amount">
        <View style={{ flexDirection: largeText ? "column" : "row", gap: 12 }}>
          <View style={{ flex: largeText ? undefined : 1 }}>
            <FormField
              label="Minimum"
              prefix="$"
              value={draft.minimumAmount ?? ""}
              onChangeText={(v) => set({ minimumAmount: v || undefined })}
              placeholder="0.00"
              accessibilityLabel="Minimum amount"
              keyboardType="decimal-pad"
            />
          </View>
          <View style={{ flex: largeText ? undefined : 1 }}>
            <FormField
              label="Maximum"
              prefix="$"
              value={draft.maximumAmount ?? ""}
              onChangeText={(v) => set({ maximumAmount: v || undefined })}
              placeholder="Any"
              accessibilityLabel="Maximum amount"
              keyboardType="decimal-pad"
            />
          </View>
        </View>
      </FormSection>

      {tags && tags.length > 0 && (
        <View>
          <SectionTitle small>Tag</SectionTitle>
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              columnGap: 8,
              rowGap: 14,
            }}
          >
            {tags.map((tag) => (
              <Pressable
                key={tag.id}
                accessibilityRole="button"
                accessibilityState={{ selected: draft.tagId === tag.id }}
                hitSlop={{ top: 7, bottom: 7, left: 4, right: 4 }}
                onPress={() =>
                  set({ tagId: draft.tagId === tag.id ? undefined : tag.id })
                }
                style={({ pressed }) => ({
                  maxWidth: "100%",
                  opacity: pressed ? 0.7 : 1,
                })}
              >
                <TagChip tag={tag} active={draft.tagId === tag.id} />
              </Pressable>
            ))}
          </View>
        </View>
      )}

      <View style={{ gap: 4 }}>
        <Button onPress={handleApply}>Apply filters</Button>
        <Button
          variant="ghost"
          color={readableTextColor(palette.muted, isDark)}
          fontWeight="500"
          hapticFeedback={false}
          onPress={handleClear}
        >
          Clear all
        </Button>
      </View>
    </ScrollView>
  );
}
