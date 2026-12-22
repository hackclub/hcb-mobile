import { FlashList } from "@shopify/flash-list";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import { useFocusEffect } from "expo-router/react-navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import { RefreshControl, View } from "react-native";

import Badge from "@/components/Badge";
import CardLockBanner from "@/components/cards/CardLockBanner";
import FileViewerModal from "@/components/FileViewerModal";
import LoadFailed from "@/components/LoadFailed";
import { LoadingSkeleton } from "@/components/organizations/LoadingSkeleton";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import AddReceiptCard from "@/components/receipts/AddReceiptCard";
import MissingReceiptTransaction, {
  MissingReceiptCharge,
} from "@/components/receipts/MissingReceiptTransaction";
import ReceiptCards from "@/components/receipts/ReceiptCards";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListSeparator } from "@/components/ui/List";
import { parseApiError, showAlert, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { sortByReceiptDeadline } from "@/lib/receiptDeadlines";
import { MISSING_RECEIPTS_KEY } from "@/lib/receipts";
import { toast } from "@/lib/toast";
import Organization from "@/lib/types/Organization";
import Receipt from "@/lib/types/Receipt";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  palette,
  readableTextColor,
  screenPadding,
  typography,
} from "@/styles/theme";

interface OrganizationCharges {
  organization: Organization;
  transactions: MissingReceiptCharge[];
}

type ListItem =
  | ({ type: "organization" } & OrganizationCharges)
  | { type: "loading" | "load-failed" | "all-done" };

export default function Page() {
  const { data, mutate, isLoading } = useOfflineSWR<{
    data: MissingReceiptCharge[];
  }>(MISSING_RECEIPTS_KEY);
  const { data: user } = useOfflineSWR<User>("user");
  const {
    data: receipts,
    mutate: refreshReceipts,
    isLoading: receiptsLoading,
  } = useOfflineSWR<Receipt[]>("receipts");
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingReceiptId, setDeletingReceiptId] = useState<string | null>(
    null,
  );
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const hcb = useClient();
  const uploadButtonRef = useRef<View>(null);

  const groupedTransactions = useMemo(() => {
    if (!data?.data) return [];

    // Groups keep this order too, so the most urgent organization comes first.
    const groups = sortByReceiptDeadline(data.data, user).reduce(
      (acc, transaction) => {
        const orgId = transaction.organization.id;
        if (!acc[orgId]) {
          acc[orgId] = {
            organization: transaction.organization,
            transactions: [],
          };
        }
        acc[orgId].transactions.push(transaction);
        return acc;
      },
      {} as Record<string, OrganizationCharges>,
    );

    return Object.values(groups);
  }, [data?.data, user]);

  const sortedReceipts = useMemo(
    () =>
      [...(receipts ?? [])].sort(
        (a, b) =>
          new Date(b.created_at).getTime() - new Date(a.created_at).getTime(),
      ),
    [receipts],
  );

  const onRefresh = useCallback(
    async (showIndicator = true) => {
      if (showIndicator) {
        setRefreshing(true);
      }
      await mutate();
      await refreshReceipts();
      if (showIndicator) {
        setRefreshing(false);
      }
    },
    [mutate, refreshReceipts],
  );

  useFocusEffect(
    useCallback(() => {
      onRefresh(false);
    }, [onRefresh]),
  );

  const { handleActionSheet, isOnline } = useReceiptActionSheet({
    orgId: "",
    transactionId: "",
    onUploadComplete: () => {
      refreshReceipts();
    },
  });

  const handleDeleteReceipt = async (receiptId: string) => {
    showAlert(
      "Delete this receipt?",
      "It will be removed from your Receipt Bin. This can't be undone.",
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
              setDeletingReceiptId(receiptId);
              await hcb.delete(`receipts/${receiptId.replace("rct_", "")}`);

              toast.show({
                type: "success",
                title: "Receipt deleted",
              });

              refreshReceipts();
            } catch (error) {
              console.error("Error deleting receipt", error, { receiptId });
              // Modal, not a toast: the receipt is still in the bin and the
              // user needs to decide whether to retry.
              showFailureAlert(
                "Delete failed",
                await parseApiError(
                  error,
                  "This receipt is still in your bin. Please try again.",
                ),
                () => handleDeleteReceipt(receiptId),
              );
            } finally {
              setDeletingReceiptId(null);
            }
          },
        },
      ],
    );
  };

  const handleTransactionPress = (transaction: MissingReceiptCharge) => {
    router.push({
      pathname: "/receipts/transactions/[transactionId]",
      params: {
        orgId: transaction.organization.id,
        transactionId: transaction.id,
        transaction: JSON.stringify(transaction),
      },
    });
  };

  const missingCount = data?.data?.length ?? 0;

  const listData: ListItem[] = isLoading
    ? [{ type: "loading" }]
    : !data?.data
      ? [{ type: "load-failed" }]
      : missingCount === 0
        ? [{ type: "all-done" }]
        : groupedTransactions.map((group) => ({
            type: "organization",
            ...group,
          }));

  const header = (
    <View style={{ gap: 24, marginBottom: 12 }}>
      <CardLockBanner linkToReceipts={false} />

      <AddReceiptCard
        ref={uploadButtonRef}
        hint={
          "Take a photo or choose a file.\nYou can match it to a charge later."
        }
        onPress={() => handleActionSheet(uploadButtonRef)}
        disabled={!isOnline}
      />

      {!receipts && !receiptsLoading ? (
        <Text style={{ color: palette.muted, fontSize: 14 }}>
          {isOnline
            ? "Couldn't load the receipts you've added. Pull down to try again."
            : "Connect to the internet to see the receipts you've added."}
        </Text>
      ) : (
        sortedReceipts.length > 0 && (
          <ReceiptCards
            receipts={sortedReceipts}
            addedByYou
            onOpen={(receipt) => {
              setSelectedReceipt(receipt);
              setIsImageViewerVisible(true);
            }}
            onDelete={(receipt) => handleDeleteReceipt(receipt.id)}
            deletingId={deletingReceiptId}
          />
        )
      )}

      <View
        style={{
          flexDirection: "row",
          flexWrap: "wrap",
          alignItems: "center",
          columnGap: 12,
          rowGap: 4,
        }}
      >
        <Text accessibilityRole="header" style={typography.title}>
          Transactions
        </Text>
        {missingCount > 0 && (
          <Badge color={palette.orange} style={{ alignSelf: "center" }}>
            {`${missingCount} missing ${missingCount === 1 ? "receipt" : "receipts"}`}
          </Badge>
        )}
      </View>
    </View>
  );

  const renderItem = ({ item }: { item: ListItem }) => {
    switch (item.type) {
      case "loading":
        return <LoadingSkeleton sections={2} />;

      case "organization":
        return (
          <Card style={{ marginBottom: 16 }}>
            <Text
              accessibilityRole="header"
              style={[
                typography.heading,
                {
                  color: readableTextColor(palette.muted, isDark),
                  paddingHorizontal: 12,
                  paddingVertical: 12,
                },
              ]}
            >
              {item.organization.name}
            </Text>
            <ListSeparator inset={0} />
            {item.transactions.map((transaction, index) => (
              <MissingReceiptTransaction
                key={transaction.id}
                transaction={transaction}
                isFirst={index === 0}
                onComplete={mutate}
                onPress={handleTransactionPress}
              />
            ))}
          </Card>
        );

      case "all-done":
        return (
          <EmptyMessage
            ionicon="checkmark"
            title="No missing receipts!"
            message="Card charges that need a receipt show up here."
            style={{ paddingTop: 20 }}
          />
        );

      case "load-failed":
        return <LoadFailed what="your receipts" onRetry={() => onRefresh()} />;
    }
  };

  return (
    <>
      {!isLoading && !receiptsLoading && (
        <ObserveInteractiveMarker
          params={{
            receiptCount: receipts?.length ?? 0,
            missingReceiptCount: groupedTransactions.length,
          }}
        />
      )}
      <FlashList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item) =>
          item.type === "organization" ? item.organization.id : item.type
        }
        getItemType={(item) => item.type}
        extraData={isDark}
        ListHeaderComponent={header}
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{
          padding: screenPadding,
          paddingTop: 12 + headerInset,
          paddingBottom: 40,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListFooterComponent={
          <FileViewerModal
            fileUrl={selectedReceipt?.url || null}
            filename={selectedReceipt?.filename || null}
            visible={isImageViewerVisible}
            onRequestClose={() => {
              setIsImageViewerVisible(false);
              setSelectedReceipt(null);
            }}
          />
        }
      />
    </>
  );
}
