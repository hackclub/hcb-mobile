import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSWRConfig } from "swr";
import useSWRMutation from "swr/mutation";

import Button from "@/components/Button";
import {
  FormField,
  FormSection,
} from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import SectionTitle from "@/components/ui/SectionTitle";
import useClient from "@/lib/client";
import { revalidateMatching } from "@/lib/revalidate";
import Transaction from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, palette, radii, screenPadding } from "@/styles/theme";

export default function Page() {
  const { id, transaction: _transaction } = useLocalSearchParams();
  const transaction: Transaction =
    typeof _transaction === "string" ? JSON.parse(_transaction) : _transaction;

  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const { mutate } = useSWRConfig();
  const hcb = useClient();

  const {
    data: memoSuggestions,
    isLoading,
    isValidating,
  } = useOfflineSWR<string[]>(
    `organizations/${id}/transactions/${transaction.id}/memo_suggestions`,
    { revalidateOnMount: true },
  );

  const [memo, setMemo] = useState(
    transaction.has_custom_memo ? transaction.memo : "",
  );

  const { trigger, isMutating } = useSWRMutation(
    `organizations/${id}/transactions/${transaction.id}`,
    () =>
      hcb
        .patch(`organizations/${id}/transactions/${transaction.id}`, {
          json: { memo },
        })
        .json(),
    {
      optimisticData(currentData?: Transaction) {
        return { ...(currentData ?? transaction), memo };
      },
      populateCache: true,
      onSuccess() {
        // The name also shows on lists (org, card and missing receipts) and on
        // the page of a transaction opened without its organization.
        revalidateMatching(
          mutate,
          (key) =>
            key.endsWith(`transactions/${transaction.id}`) ||
            key.includes("/transactions?") ||
            key.startsWith("user/transactions/missing_receipt"),
        );
      },
    },
  );

  const handleSave = async () => {
    await trigger();
    router.back();
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{ padding: screenPadding, gap: 20 }}
        keyboardShouldPersistTaps="handled"
      >
        <FormSection>
          <FormField
            label="Memo"
            selectTextOnFocus
            enablesReturnKeyAutomatically
            clearButtonMode="while-editing"
            value={memo}
            onChangeText={setMemo}
            placeholder={transaction.memo}
            returnKeyType="done"
            onSubmitEditing={handleSave}
          />
        </FormSection>

        {isLoading || isValidating ? (
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "center",
              gap: 8,
              paddingVertical: 8,
            }}
          >
            <ActivityIndicator color={palette.muted} />
            <Text style={{ color: palette.muted }}>Finding suggestions…</Text>
          </View>
        ) : (
          Array.isArray(memoSuggestions) &&
          memoSuggestions.length > 0 && (
            <View>
              <SectionTitle>Suggestions</SectionTitle>
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
                {[...new Set(memoSuggestions)].map((suggestion) => (
                  <Pressable
                    key={suggestion}
                    accessibilityRole="button"
                    accessibilityHint="Fills in this memo"
                    hitSlop={4}
                    onPress={() => setMemo(suggestion)}
                    style={({ pressed }) => ({
                      maxWidth: "100%",
                      minHeight: 36,
                      justifyContent: "center",
                      paddingVertical: 6,
                      paddingHorizontal: 14,
                      borderRadius: radii.pill,
                      borderWidth: 1,
                      borderColor:
                        memo === suggestion
                          ? palette.blue
                          : cardBorderColor(isDark),
                      backgroundColor: themeColors.card,
                      opacity: pressed ? 0.6 : 1,
                    })}
                  >
                    <Text
                      numberOfLines={1}
                      style={{ color: themeColors.text, fontSize: 15 }}
                    >
                      {suggestion}
                    </Text>
                  </Pressable>
                ))}
              </View>
            </View>
          )
        )}

        <Button loading={isMutating} onPress={handleSave}>
          Save
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
