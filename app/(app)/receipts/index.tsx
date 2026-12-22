import { FlashList } from "@shopify/flash-list";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { Fragment, useCallback, useMemo, useRef, useState } from "react";
import { RefreshControl, View } from "react-native";

import Button from "@/components/Button";
import CardLockBanner from "@/components/cards/CardLockBanner";
import FileViewerModal from "@/components/FileViewerModal";
import LoadFailed from "@/components/LoadFailed";
import { LoadingSkeleton } from "@/components/organizations/LoadingSkeleton";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import MissingReceiptTransaction, {
  MissingReceiptCharge,
} from "@/components/receipts/MissingReceiptTransaction";
import ReceiptThumbnail, {
  RECEIPT_THUMBNAIL,
} from "@/components/receipts/ReceiptThumbnail";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListSeparator } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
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
  fillColor,
  palette,
  radii,
  screenPadding,
  typography,
} from "@/styles/theme";

interface OrganizationCharges {
  organization: Organization;
  transactions: MissingReceiptCharge[];
}

type ListItem =
  | ({ type: "organization" } & OrganizationCharges)
  | { type: "loading" | "load-failed" | "all-done" | "bin" };

export default function Page() {
  const { colors: themeColors } = useTheme();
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

  const listData: ListItem[] = [
    ...(isLoading
      ? [{ type: "loading" as const }]
      : !data?.data
        ? [{ type: "load-failed" as const }]
        : missingCount === 0
          ? [{ type: "all-done" as const }]
          : groupedTransactions.map((group) => ({
              type: "organization" as const,
              ...group,
            }))),
    { type: "bin" },
  ];

  const renderBin = () => (
    <View style={{ marginTop: 4 }}>
      <SectionTitle>Receipt Bin</SectionTitle>
      <Card style={{ padding: 16, gap: 16 }}>
        <Text style={{ color: palette.muted, fontSize: 14, lineHeight: 20 }}>
          Got a receipt but not sure where it goes? Keep it here and add it to a
          charge later.
        </Text>

        {receiptsLoading ? (
          <View style={{ flexDirection: "row", gap: 12, overflow: "hidden" }}>
            {[1, 2, 3].map((key) => (
              <View
                key={key}
                style={{
                  ...RECEIPT_THUMBNAIL,
                  borderRadius: radii.md,
                  backgroundColor: fillColor(isDark),
                }}
              />
            ))}
          </View>
        ) : !receipts ? (
          <Text style={{ color: palette.muted, fontSize: 14 }}>
            {isOnline
              ? "Couldn't load your Receipt Bin. Pull down to try again."
              : "Connect to the internet to see the receipts in your bin."}
          </Text>
        ) : (
          sortedReceipts.length > 0 && (
            <FlashList
              horizontal
              data={sortedReceipts}
              renderItem={({ item: receipt }) => (
                <ReceiptThumbnail
                  receipt={receipt}
                  onPress={() => {
                    setSelectedReceipt(receipt);
                    setIsImageViewerVisible(true);
                  }}
                  onDelete={() => handleDeleteReceipt(receipt.id)}
                  deleting={deletingReceiptId === receipt.id}
                />
              )}
              extraData={deletingReceiptId}
              keyExtractor={(receipt) => receipt.id}
              showsHorizontalScrollIndicator={false}
              ItemSeparatorComponent={() => <View style={{ width: 12 }} />}
              style={{ marginHorizontal: -16 }}
              contentContainerStyle={{ paddingHorizontal: 16 }}
            />
          )
        )}

        {/* The view the action sheet points at on iPad. */}
        <View ref={uploadButtonRef} collapsable={false}>
          <Button
            variant="secondary"
            onPress={() => handleActionSheet(uploadButtonRef)}
          >
            Upload to Receipt Bin
          </Button>
        </View>
      </Card>
    </View>
  );

  const renderItem = ({ item }: { item: ListItem }) => {
    switch (item.type) {
      case "loading":
        return <LoadingSkeleton sections={2} />;

      case "organization":
        return (
          <View style={{ marginBottom: 24 }}>
            <SectionTitle>{item.organization.name}</SectionTitle>
            <Card>
              {item.transactions.map((transaction, index) => (
                <Fragment key={transaction.id}>
                  {index > 0 && <ListSeparator />}
                  <MissingReceiptTransaction
                    transaction={transaction}
                    onComplete={mutate}
                    onPress={handleTransactionPress}
                  />
                </Fragment>
              ))}
            </Card>
          </View>
        );

      case "all-done":
        return (
          <EmptyMessage
            ionicon="checkmark"
            title="No missing receipts!"
            message="You're all caught up. Card charges that need a receipt show up here."
            style={{ paddingTop: 20 }}
          />
        );

      case "load-failed":
        return <LoadFailed what="your receipts" onRetry={() => onRefresh()} />;

      case "bin":
        return renderBin();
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
        extraData={[
          receipts,
          receiptsLoading,
          deletingReceiptId,
          isOnline,
          isDark,
        ]}
        ListHeaderComponent={
          <>
            <CardLockBanner
              linkToReceipts={false}
              style={{ marginBottom: 24 }}
            />
            {missingCount > 0 && (
              <Text
                accessibilityRole="header"
                style={{
                  ...typography.headline,
                  color: themeColors.text,
                  paddingHorizontal: 4,
                  marginBottom: 16,
                }}
              >
                {missingCount === 1
                  ? "1 charge needs a receipt"
                  : `${missingCount} charges need a receipt`}
              </Text>
            )}
          </>
        }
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
