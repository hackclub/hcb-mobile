import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useMemo, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, View } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import ReceiptSheetHeader from "@/components/receipts/ReceiptSheetHeader";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import SectionTitle from "@/components/ui/SectionTitle";
import { parseApiError, showAlert, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { invalidateReceiptCaches } from "@/lib/receipts";
import { toast } from "@/lib/toast";
import Receipt from "@/lib/types/Receipt";
import { useIsDark } from "@/lib/useColorScheme";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { cardBorderColor, palette, radii, screenPadding } from "@/styles/theme";
import { maybeRequestReview } from "@/utils/storeReview";

function ReceiptSelection() {
  const { transaction: rawTransaction } = useLocalSearchParams();
  const transaction = useMemo(() => {
    if (typeof rawTransaction !== "string") return null;
    try {
      return JSON.parse(rawTransaction) as {
        id?: string;
        memo?: string;
        organization?: { id?: string };
      } | null;
    } catch {
      return null;
    }
  }, [rawTransaction]);

  const { colors: themeColors } = useTheme();
  const hcb = useClient();
  const { isOnline } = useOffline();
  const isDark = useIsDark();
  // Scoped, not the global `mutate` from "swr": that one targets SWR's default
  // cache, so revalidations never reached the tree holding the real data.
  const { mutate } = useSWRConfig();

  const {
    data: receipts,
    error: receiptsError,
    isLoading: receiptsLoading,
    mutate: reloadReceipts,
  } = useOfflineSWR<Receipt[]>("receipts");
  const [selectedReceipts, setSelectedReceipts] = useState<Set<string>>(
    new Set(),
  );
  const [uploading, setUploading] = useState(false);
  const [deletingReceipts, setDeletingReceipts] = useState<Set<string>>(
    new Set(),
  );

  const uploadFile = async (receipt: Receipt) => {
    const body = new FormData();
    body.append("file", {
      uri: receipt.url,
      name: receipt.filename || "receipt.jpg",
      type: "image/jpeg",
    } as unknown as Blob);

    if (transaction?.id) {
      body.append("transaction_id", transaction.id);
    }

    await hcb.post(`receipts`, {
      body,
    });
  };

  const deleteReceipt = async (receiptId: string) => {
    await hcb.delete(`receipts/${receiptId.replace("rct_", "")}`);
  };

  const handleUpload = async () => {
    if (!transaction?.id) {
      showAlert(
        "Missing transaction",
        "We couldn't identify the transaction for this upload. Please go back and try again.",
      );
      return;
    }

    if (selectedReceipts.size === 0) {
      showAlert(
        "No receipts selected",
        "Please select at least one receipt to upload.",
      );
      return;
    }

    setUploading(true);

    const chosen =
      receipts?.filter((receipt) => selectedReceipts.has(receipt.id)) || [];
    const total = chosen.length;
    const noun = total === 1 ? "receipt" : `${total} receipts`;
    const toastId = toast.loading(`Attaching ${noun}…`);

    // Track successes individually: a partial failure used to abort the loop,
    // leaving already-uploaded receipts sitting in the bin and reporting the
    // whole batch as failed.
    const attached: string[] = [];
    let lastError: unknown = null;

    try {
      for (let i = 0; i < total; i++) {
        if (total > 1) {
          toast.update(toastId, {
            type: "loading",
            title: `Attaching ${noun}…`,
            message: `${i + 1} of ${total}`,
          });
        }
        try {
          await uploadFile(chosen[i]);
          attached.push(chosen[i].id);
        } catch (error) {
          lastError = error;
          console.error("Receipt attach failed", error, {
            context: {
              transactionId: transaction?.id,
              receiptId: chosen[i].id,
            },
          });
        }
      }

      // Only remove from the bin what actually made it onto the transaction.
      if (attached.length) {
        setDeletingReceipts(new Set(attached));
        for (const receiptId of attached) {
          try {
            await deleteReceipt(receiptId);
          } catch (error) {
            console.error("Receipt bin cleanup failed", error, {
              context: { receiptId },
            });
          }
        }
      }

      await invalidateReceiptCaches(mutate, {
        orgId: transaction?.organization?.id,
        transactionId: transaction?.id,
      });

      if (attached.length === total) {
        toast.update(toastId, {
          type: "success",
          title:
            total === 1 ? "Receipt attached" : `${total} receipts attached`,
        });
        maybeRequestReview();
        router.back();
      } else if (attached.length > 0) {
        toast.update(toastId, {
          type: "warning",
          title: `Attached ${attached.length} of ${total}`,
          message: await parseApiError(
            lastError,
            "The rest are still in your Receipt Bin.",
          ),
        });
      } else {
        // Nothing attached — modal, not a toast, since the user needs to decide
        // whether to retry. Re-attaching is safe: nothing was removed from the
        // bin, because only successful uploads get deleted above.
        toast.dismiss(toastId);
        showFailureAlert(
          "Attach failed",
          await parseApiError(
            lastError,
            "Nothing was uploaded. Your receipts are still in the bin.",
          ),
          handleUpload,
        );
      }
    } finally {
      setUploading(false);
      setDeletingReceipts(new Set());
    }
  };

  const toggleReceiptSelection = (receiptId: string) => {
    const newSelected = new Set(selectedReceipts);
    if (newSelected.has(receiptId)) {
      newSelected.delete(receiptId);
    } else {
      newSelected.add(receiptId);
    }
    setSelectedReceipts(newSelected);
  };

  const selectAllReceipts = () => {
    if (receipts) {
      setSelectedReceipts(new Set(receipts.map((receipt) => receipt.id)));
    }
  };

  const clearSelection = () => {
    setSelectedReceipts(new Set());
  };

  const header = (
    <ReceiptSheetHeader title="Choose receipts" subtitle={transaction?.memo} />
  );

  if (!receipts?.length) {
    return (
      <SafeAreaView
        style={{ flex: 1, backgroundColor: themeColors.background }}
      >
        {header}
        <View style={{ flex: 1, justifyContent: "center", paddingBottom: 60 }}>
          {receiptsLoading ? (
            <ActivityIndicator color={palette.muted} />
          ) : !isOnline || receiptsError || !receipts ? (
            <LoadFailed
              what="your Receipt Bin"
              onRetry={() => reloadReceipts()}
            />
          ) : (
            <EmptyMessage
              ionicon="receipt-outline"
              title="Your Receipt Bin is empty"
              message="Receipts you upload in the Receipts tab show up here, ready to add to a transaction."
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  const count = selectedReceipts.size;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: themeColors.background }}>
      {header}

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ padding: screenPadding, paddingTop: 8 }}
      >
        <SectionTitle
          style={{ marginBottom: 14 }}
          trailing={
            <View style={{ flexDirection: "row", gap: 20 }}>
              {[
                ...(count > 0
                  ? [{ label: "Clear", onPress: clearSelection }]
                  : []),
                ...(count < receipts.length
                  ? [{ label: "Select all", onPress: selectAllReceipts }]
                  : []),
              ].map(({ label, onPress }) => (
                <Pressable
                  key={label}
                  accessibilityRole="button"
                  hitSlop={{ top: 12, bottom: 12, left: 10, right: 10 }}
                  onPress={onPress}
                  style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}
                >
                  <Text
                    style={{
                      color: palette.blue,
                      fontSize: 15,
                      fontWeight: "600",
                    }}
                  >
                    {label}
                  </Text>
                </Pressable>
              ))}
            </View>
          }
        >
          {count} of {receipts.length} selected
        </SectionTitle>

        <View
          style={{
            flexDirection: "row",
            flexWrap: "wrap",
            justifyContent: "space-between",
            rowGap: 16,
          }}
        >
          {receipts.map((receipt) => {
            const isSelected = selectedReceipts.has(receipt.id);
            const isDeleting = deletingReceipts.has(receipt.id);
            const isUploading = uploading && isSelected;

            return (
              <Pressable
                accessibilityRole="checkbox"
                accessibilityState={{ checked: isSelected }}
                key={receipt.id}
                onPress={() => toggleReceiptSelection(receipt.id)}
                disabled={isUploading || isDeleting}
                style={({ pressed }) => ({
                  width: "48%",
                  opacity: pressed || isUploading || isDeleting ? 0.6 : 1,
                })}
              >
                <View>
                  <Image
                    source={{ uri: receipt.preview_url || receipt.url }}
                    style={{
                      width: "100%",
                      height: 200,
                      borderRadius: radii.md,
                      backgroundColor: themeColors.card,
                      borderWidth: isSelected ? 3 : 1,
                      borderColor: isSelected
                        ? palette.blue
                        : cardBorderColor(isDark),
                    }}
                    contentFit="cover"
                  />

                  <View
                    style={{
                      position: "absolute",
                      top: 10,
                      right: 10,
                      width: 26,
                      height: 26,
                      borderRadius: 13,
                      borderWidth: 2,
                      borderColor: "white",
                      backgroundColor: isSelected
                        ? palette.blue
                        : "rgba(0,0,0,0.25)",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {isSelected && (
                      <Ionicons name="checkmark" color="white" size={16} />
                    )}
                  </View>

                  {(isUploading || isDeleting) && (
                    <View
                      style={{
                        position: "absolute",
                        top: 0,
                        left: 0,
                        right: 0,
                        bottom: 0,
                        backgroundColor: "rgba(0,0,0,0.5)",
                        borderRadius: radii.md,
                        justifyContent: "center",
                        alignItems: "center",
                      }}
                    >
                      <ActivityIndicator color="white" size="small" />
                    </View>
                  )}
                </View>

                <Text
                  style={{ color: palette.muted, fontSize: 13, marginTop: 6 }}
                  numberOfLines={1}
                >
                  {receipt.filename}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </ScrollView>

      <View style={{ paddingHorizontal: screenPadding, paddingVertical: 12 }}>
        <Button
          onPress={handleUpload}
          disabled={uploading || count === 0}
          loading={uploading}
        >
          {count === 0
            ? "Attach receipts"
            : count === 1
              ? "Attach 1 receipt"
              : `Attach ${count} receipts`}
        </Button>
      </View>
    </SafeAreaView>
  );
}

// Root-level route: it renders outside `(app)`, but the single `AppSWRConfig`
// in `app/_layout.tsx` sits above both, so the fetcher and cache are inherited.
export default ReceiptSelection;
