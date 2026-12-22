import { connectActionSheet } from "@expo/react-native-action-sheet";
import { useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, View } from "react-native";
import useSWR, { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import FileViewerModal from "@/components/FileViewerModal";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import ReceiptThumbnail from "@/components/receipts/ReceiptThumbnail";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import SectionTitle from "@/components/ui/SectionTitle";
import { parseApiError, showAlert, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { getReceiptDeadline } from "@/lib/receiptDeadlines";
import { invalidateReceiptCaches } from "@/lib/receipts";
import { toast } from "@/lib/toast";
import Receipt from "@/lib/types/Receipt";
import Transaction from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useOffline } from "@/lib/useOffline";
import { palette, readableTextColor } from "@/styles/theme";

function ReceiptList({ transaction }: { transaction: Transaction }) {
  const params = useLocalSearchParams<{
    id?: string;
    orgId?: string;
    attachReceipt?: string;
  }>();
  const orgId =
    params.orgId ||
    params.id ||
    (transaction as Transaction).organization?.id ||
    "";
  const attachReceipt = params.attachReceipt;

  const {
    data: receipts,
    error,
    isLoading,
    mutate,
  } = useSWR<Receipt[]>(
    `organizations/${transaction?.organization?.id || orgId}/transactions/${transaction.id}/receipts`,
  );

  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);
  const [deletingReceiptId, setDeletingReceiptId] = useState<string | null>(
    null,
  );
  const [isMarkingLostReceipt, setIsMarkingLostReceipt] = useState(false);
  const [lostReceipt, setLostReceipt] = useState(transaction.lost_receipt);
  const [missingReceipt, setMissingReceipt] = useState(
    transaction.missing_receipt,
  );

  const { mutate: mutateCache } = useSWRConfig();
  const { data: user } = useSWR<User>("user");
  const needsReceipt = missingReceipt && !lostReceipt && !receipts?.length;
  const deadline = needsReceipt
    ? getReceiptDeadline({ ...transaction, missing_receipt: true }, user)
    : null;

  const hcb = useClient();
  const isDark = useIsDark();
  const { isOnline, withOfflineCheck } = useOffline();
  const addReceiptButtonRef = useRef<View>(null);

  useEffect(() => {
    setLostReceipt(transaction.lost_receipt);
    setMissingReceipt(transaction.missing_receipt);
  }, [transaction.lost_receipt, transaction.missing_receipt]);

  const { handleActionSheet, isOnline: actionSheetIsOnline } =
    useReceiptActionSheet({
      orgId,
      transactionId: transaction.id,
      transactionMemo: transaction.memo,
      enableBinSelection: true,
      onUploadComplete: mutate,
    });

  useEffect(() => {
    if (attachReceipt && actionSheetIsOnline) {
      const timer = setTimeout(() => {
        handleActionSheet(addReceiptButtonRef);
      }, 600);
      return () => clearTimeout(timer);
    }
    // Run only once on component mount. attachReceipt and actionSheetIsOnline are expected
    // to be stable across renders for this effect to work correctly.
  }, []); // eslint-disable-next-line react-hooks/exhaustive-deps

  const handleDeleteReceipt = withOfflineCheck(async (receipt: Receipt) => {
    showAlert(
      "Delete this receipt?",
      "It will be removed from this transaction. This can't be undone.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            try {
              setDeletingReceiptId(receipt.id);
              await hcb.delete(`receipts/${receipt.id.replace("rct_", "")}`);

              toast.show({
                type: "success",
                title: "Receipt deleted",
              });

              mutate();

              if (receipts && receipts.length === 1) {
                setLostReceipt(false);
                setMissingReceipt(true);
              }
            } catch (error) {
              console.error("Error deleting receipt", error, {
                receiptId: receipt.id,
              });
              // Modal, not a toast: the delete didn't happen and the user
              // needs to decide whether to retry. Re-deleting is safe.
              showFailureAlert(
                "Delete failed",
                await parseApiError(
                  error,
                  "This receipt is still attached. Please try again.",
                ),
                () => handleDeleteReceipt(receipt),
              );
            } finally {
              setDeletingReceiptId(null);
            }
          },
        },
      ],
    );
  });

  const handleMarkLostReceipt = withOfflineCheck(async () => {
    showAlert(
      "No receipt?",
      "Mark this transaction as having a lost or unavailable receipt? This should only be used when you genuinely cannot provide a receipt.",
      [
        {
          text: "Cancel",
          style: "cancel",
        },
        {
          text: "Mark as lost",
          style: "destructive",
          onPress: async () => {
            try {
              setIsMarkingLostReceipt(true);
              await hcb.post(`transactions/${transaction.id}/mark_no_receipt`);

              toast.show({
                type: "success",
                title: "Receipt marked as lost",
              });

              setLostReceipt(true);
              setMissingReceipt(false);
              invalidateReceiptCaches(mutateCache, {
                orgId,
                transactionId: transaction.id,
              });
            } catch (error) {
              console.error("Error marking receipt as lost", error, {
                transactionId: transaction.id,
              });
              showFailureAlert(
                "Couldn't mark as lost",
                await parseApiError(
                  error,
                  "This transaction is unchanged. Please try again.",
                ),
                handleMarkLostReceipt,
              );
            } finally {
              setIsMarkingLostReceipt(false);
            }
          },
        },
      ],
    );
  });

  const status =
    lostReceipt && receipts?.length === 0
      ? { label: "Marked as lost", color: palette.orange }
      : deadline
        ? {
            label: deadline.label,
            color: deadline.urgent ? palette.orange : palette.muted,
          }
        : needsReceipt
          ? { label: "Missing", color: palette.orange }
          : null;

  return (
    <View style={{ marginBottom: 28 }}>
      <SectionTitle
        trailing={status && <Badge color={status.color}>{status.label}</Badge>}
      >
        Receipts
      </SectionTitle>
      <Card style={{ padding: 16, gap: 16 }}>
        {receipts && receipts.length > 0 && (
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 12 }}>
            {receipts.map((receipt) => (
              <ReceiptThumbnail
                key={receipt.id}
                receipt={receipt}
                onPress={() => {
                  setSelectedReceipt(receipt);
                  setIsImageViewerVisible(true);
                }}
                onDelete={() => handleDeleteReceipt(receipt)}
                deleting={deletingReceiptId === receipt.id}
                deleteDisabled={!isOnline}
              />
            ))}
          </View>
        )}

        {!receipts && isLoading && !missingReceipt && (
          <ActivityIndicator color={palette.muted} />
        )}

        {!receipts && !isLoading && (error || !isOnline) && (
          <Text style={{ color: palette.muted, fontSize: 14 }}>
            {isOnline
              ? "Couldn't load the receipts. Pull down to try again."
              : "Connect to the internet to see the receipts."}
          </Text>
        )}

        <View style={{ gap: 4 }}>
          {/* The view the action sheet points at on iPad. */}
          <View ref={addReceiptButtonRef} collapsable={false}>
            <Button
              variant={needsReceipt ? "green" : "secondary"}
              onPress={() => handleActionSheet(addReceiptButtonRef)}
              disabled={!actionSheetIsOnline}
            >
              Add receipt
            </Button>
          </View>

          {missingReceipt && !lostReceipt && (
            <Button
              variant="ghost"
              color={readableTextColor(palette.muted, isDark)}
              fontSize={15}
              fontWeight="500"
              accessibilityHint="Marks the receipt as lost"
              onPress={handleMarkLostReceipt}
              loading={isMarkingLostReceipt}
              disabled={!isOnline}
              style={{ marginBottom: -8, minHeight: 44 }}
            >
              No receipt?
            </Button>
          )}
        </View>
      </Card>

      <FileViewerModal
        fileUrl={selectedReceipt?.url || null}
        filename={selectedReceipt?.filename || null}
        visible={isImageViewerVisible}
        onRequestClose={() => {
          setIsImageViewerVisible(false);
          setSelectedReceipt(null);
        }}
      />
    </View>
  );
}

const connectedApp = connectActionSheet(ReceiptList);
export default connectedApp;
