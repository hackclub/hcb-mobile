import Icon from "@thedev132/hackclub-icons-rn";
import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Pressable, View } from "react-native";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import { Text } from "@/components/Text";
import { parseApiError, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { attachReceipt, invalidateReceiptCaches } from "@/lib/receipts";
import { toast } from "@/lib/toast";
import { ReceiptWithSuggestion } from "@/lib/types/Receipt";
import { useOffline } from "@/lib/useOffline";
import { palette } from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import { maybeRequestReview } from "@/utils/storeReview";

/** A receipt from the bin with the charge HCB thinks it belongs to. */
export default function SuggestedMatch({
  receipt,
  onPreview,
}: {
  receipt: ReceiptWithSuggestion;
  onPreview: () => void;
}) {
  const { colors } = useTheme();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { isOnline } = useOffline();
  const [pending, setPending] = useState<"attach" | "ignore" | null>(null);

  const transaction = receipt.suggested_transaction;
  const merchant =
    transaction.card_charge?.merchant.smart_name || transaction.memo;
  const summary = `${renderMoney(Math.abs(transaction.amount_cents))} at ${merchant}`;

  const attach = async () => {
    setPending("attach");
    try {
      await attachReceipt(hcb, receipt.id, transaction.id);
      await invalidateReceiptCaches(mutate, {
        orgId: transaction.organization?.id,
        transactionId: transaction.id,
      });
      toast.show({
        type: "success",
        title: "Receipt attached",
        message: summary,
      });
      maybeRequestReview();
    } catch (error) {
      console.error("Suggested receipt attach failed", error, {
        context: { receiptId: receipt.id, transactionId: transaction.id },
      });
      showFailureAlert(
        "Attach failed",
        await parseApiError(error, "This receipt is still in your bin."),
        attach,
      );
    } finally {
      setPending(null);
    }
  };

  const ignore = async () => {
    setPending("ignore");
    try {
      await hcb.post(`receipts/${receipt.id}/ignore_suggestion`, {
        json: { transaction_id: transaction.id },
      });
      await invalidateReceiptCaches(mutate);
    } catch (error) {
      console.error("Ignoring suggested receipt match failed", error, {
        context: { receiptId: receipt.id, transactionId: transaction.id },
      });
      toast.show({
        type: "error",
        title: "Couldn't dismiss this match",
        message: await parseApiError(error, "Please try again."),
      });
    } finally {
      setPending(null);
    }
  };

  return (
    <View
      style={{
        backgroundColor: colors.card,
        borderRadius: 8,
        padding: 16,
        marginBottom: 12,
      }}
    >
      <View style={{ flexDirection: "row", alignItems: "center", gap: 14 }}>
        <Pressable
          onPress={onPreview}
          accessibilityRole="imagebutton"
          accessibilityLabel="View receipt"
        >
          {receipt.preview_url ? (
            <Image
              source={{ uri: receipt.preview_url }}
              contentFit="cover"
              style={{ width: 48, height: 64, borderRadius: 6 }}
            />
          ) : (
            <View
              style={{
                width: 48,
                height: 64,
                borderRadius: 6,
                backgroundColor: colors.background,
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <Icon glyph="photo" size={28} color={palette.muted} />
            </View>
          )}
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={{ color: palette.muted, fontSize: 14 }}>Looks like</Text>
          <Text
            style={{
              color: colors.text,
              fontSize: 16,
              fontWeight: "600",
              marginTop: 2,
            }}
            numberOfLines={2}
          >
            {summary}
          </Text>
          {transaction.organization && (
            <Text
              style={{ color: palette.muted, fontSize: 14, marginTop: 2 }}
              numberOfLines={1}
            >
              {transaction.organization.name}
            </Text>
          )}
        </View>
      </View>
      <View style={{ flexDirection: "row", gap: 10, marginTop: 14 }}>
        <Button
          style={{ flex: 1 }}
          onPress={attach}
          loading={pending === "attach"}
          disabled={!isOnline || pending !== null}
          accessibilityLabel={`Attach receipt to ${summary}`}
        >
          Attach
        </Button>
        <Button
          variant="secondary"
          style={{ flex: 1 }}
          onPress={ignore}
          loading={pending === "ignore"}
          disabled={!isOnline || pending !== null}
          accessibilityLabel={`Not ${summary}`}
        >
          Not this one
        </Button>
      </View>
    </View>
  );
}
