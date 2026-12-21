import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import Icon from "@thedev132/hackclub-icons-rn";
import { formatDistanceToNowStrict, parseISO } from "date-fns";
import * as ImagePicker from "expo-image-picker";
import { ObserveInteractiveMarker } from "expo-observe";
import { router } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Image,
  Pressable,
  RefreshControl,
  TouchableOpacity,
  View,
} from "react-native";
import Animated from "react-native-reanimated";

import Button from "@/components/Button";
import CardLockBanner from "@/components/cards/CardLockBanner";
import FileViewerModal from "@/components/FileViewerModal";
import LoadFailed from "@/components/LoadFailed";
import { useReceiptActionSheet } from "@/components/ReceiptActionSheet";
import MissingReceiptTransaction from "@/components/receipts/MissingReceiptTransaction";
import SuggestedMatch from "@/components/receipts/SuggestedMatch";
import { Text } from "@/components/Text";
import { ZoomAndFadeIn } from "@/components/transaction/ReceiptList";
import { parseApiError, showAlert, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { sortByReceiptDeadline } from "@/lib/receiptDeadlines";
import {
  MISSING_RECEIPTS_KEY,
  RECEIPT_BIN_WITH_SUGGESTIONS_KEY,
} from "@/lib/receipts";
import { encodeJsonParam, SharedFile } from "@/lib/shareIntent";
import { toast } from "@/lib/toast";
import Organization from "@/lib/types/Organization";
import Receipt, { ReceiptWithSuggestion } from "@/lib/types/Receipt";
import { TransactionCardCharge } from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import p from "@/styles/palette";
import { palette } from "@/styles/theme";

/** HCB reads a new receipt in the background before it can suggest a match. */
const SUGGESTION_CHECK_DELAYS_MS = [5000, 15000];

function OrganizationSection({
  organization,
  transactions,
  onComplete,
  onUpload,
  onSelect,
  onPress,
}: {
  organization: Organization;
  transactions: (TransactionCardCharge & { organization: Organization })[];
  onComplete: () => void;
  onUpload: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
  onSelect: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
  onPress: (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => void;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <View style={{ marginBottom: 24 }}>
      <View
        style={{
          flexDirection: "row",
          alignItems: "center",
          marginBottom: 12,
          paddingHorizontal: 4,
        }}
      >
        <Text
          style={{
            fontSize: 18,
            fontWeight: "600",
            color: themeColors.text,
            flex: 1,
          }}
        >
          {organization.name}
        </Text>
        <View
          style={{
            backgroundColor: themeColors.card,
            paddingHorizontal: 8,
            paddingVertical: 4,
            borderRadius: 12,
          }}
        >
          <Text style={{ color: palette.muted, fontSize: 14 }}>
            {transactions.length}
          </Text>
        </View>
      </View>
      {transactions.map((transaction) => (
        <MissingReceiptTransaction
          key={transaction.id}
          transaction={transaction}
          onComplete={onComplete}
          _onUpload={onUpload}
          onSelect={onSelect}
          onPress={onPress}
        />
      ))}
    </View>
  );
}

export default function Page() {
  const { colors: themeColors } = useTheme();
  const { data, mutate, isLoading } = useOfflineSWR<{
    data: (TransactionCardCharge & { organization: Organization })[];
  }>(MISSING_RECEIPTS_KEY);
  const {
    data: receipts,
    mutate: refreshReceipts,
    isLoading: receiptsLoading,
  } = useOfflineSWR<Receipt[]>(RECEIPT_BIN_WITH_SUGGESTIONS_KEY);
  const [selectedReceipt, setSelectedReceipt] = useState<Receipt | null>(null);
  const [isImageViewerVisible, setIsImageViewerVisible] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [deletingReceiptId, setDeletingReceiptId] = useState<string | null>(
    null,
  );
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const hcb = useClient();
  const uploadButtonRef = useRef(null);

  const suggestedMatches = (receipts ?? []).filter(
    (receipt): receipt is ReceiptWithSuggestion =>
      !!receipt.suggested_transaction,
  );

  const groupedTransactions = useMemo(() => {
    if (!data?.data) return [];

    // Groups keep this order too, so the most urgent organization comes first.
    const groups = sortByReceiptDeadline(data.data).reduce(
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
      {} as Record<
        string,
        {
          organization: Organization;
          transactions: (TransactionCardCharge & {
            organization: Organization;
          })[];
        }
      >,
    );

    return Object.values(groups);
  }, [data?.data]);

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

  const { handleActionSheet } = useReceiptActionSheet({
    orgId: "",
    transactionId: "",
    onUploadComplete: () => {
      refreshReceipts();
      for (const delay of SUGGESTION_CHECK_DELAYS_MS) {
        setTimeout(() => refreshReceipts(), delay);
      }
    },
  });

  const handleReceiptUpload = () => {
    handleActionSheet(uploadButtonRef);
  };

  const handleDeleteReceipt = async (receiptId: string) => {
    showAlert(
      "Delete Receipt",
      "Are you sure you want to delete this receipt? This action cannot be undone.",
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
                title: "Receipt Deleted",
                message: "The receipt has been successfully deleted.",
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

  const handleTransactionUpload = async (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsMultipleSelection: true,
        quality: 1,
      });

      if (!result.canceled && result.assets.length > 0) {
        router.push({
          pathname: "/share-intent",
          params: {
            files: encodeJsonParam(
              result.assets.map(
                (asset): SharedFile => ({
                  uri: asset.uri,
                  mimeType: asset.mimeType,
                  fileName: asset.fileName ?? undefined,
                }),
              ),
            ),
            missingTransactions: encodeJsonParam([transaction]),
          },
        });
      }
    } catch (error) {
      console.error("Photo library picker failed", error, {
        context: { transactionId: transaction.id },
      });
      // Stays a toast, not a modal: the picker failed to open, so nothing was
      // ever attempted or uploaded. Titling it "Upload Failed" implied a write
      // had been tried and lost.
      toast.show({
        type: "warning",
        title: "Couldn't open your photo library",
        message: "Check photo permissions and try again.",
      });
    }
  };

  const handleTransactionSelect = (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => {
    router.push({
      pathname: "/receipt-selection",
      params: {
        transaction: JSON.stringify(transaction),
      },
    });
  };

  const handleTransactionPress = (
    transaction: TransactionCardCharge & { organization: Organization },
  ) => {
    router.push({
      pathname: "/receipts/transactions/[transactionId]",
      params: {
        orgId: transaction.organization.id,
        transactionId: transaction.id,
        transaction: JSON.stringify(transaction),
      },
    });
  };

  if (isLoading || receiptsLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <ActivityIndicator size="large" />
      </View>
    );
  }

  const listData = [
    { type: "suggestions", data: suggestedMatches },
    { type: "receipts", data: receipts },
    { type: "upload", data: null },
    { type: "transactions", data: groupedTransactions },
    { type: "empty-state", data: null },
    { type: "load-failed", data: null },
  ].filter((item) => {
    if (item.type === "suggestions") return suggestedMatches.length > 0;
    if (item.type === "receipts") return receipts && receipts.length > 0;
    if (item.type === "transactions") return groupedTransactions.length > 0;
    if (item.type === "empty-state") return data?.data?.length === 0;
    if (item.type === "load-failed") return !data?.data;
    return true;
  });

  const renderItem = ({
    item,
  }: {
    item: { type: string; data: unknown };
    index: number;
  }) => {
    switch (item.type) {
      case "suggestions":
        return (
          <View style={{ marginBottom: 20 }}>
            <Text
              style={{
                fontSize: 20,
                fontWeight: "600",
                color: themeColors.text,
                marginBottom: 16,
              }}
            >
              Suggested matches
            </Text>
            {suggestedMatches.map((receipt) => (
              <SuggestedMatch
                key={receipt.id}
                receipt={receipt}
                onPreview={() => {
                  setSelectedReceipt(receipt);
                  setIsImageViewerVisible(true);
                }}
              />
            ))}
          </View>
        );

      case "receipts":
        return (
          <FlashList
            horizontal
            data={
              receipts?.sort(
                (a, b) =>
                  new Date(b.created_at).getTime() -
                  new Date(a.created_at).getTime(),
              ) || []
            }
            renderItem={({ item: receipt }) => (
              <Animated.View key={receipt.id} entering={ZoomAndFadeIn}>
                <TouchableOpacity
                  key={receipt.id}
                  onPress={() => {
                    setSelectedReceipt(receipt);
                    setIsImageViewerVisible(true);
                  }}
                >
                  <View key={receipt.id}>
                    <View style={{ position: "relative" }}>
                      {receipt.preview_url ? (
                        <Image
                          source={{ uri: receipt.preview_url }}
                          style={{
                            width: 150,
                            height: 200,
                            backgroundColor: themeColors.card,
                            borderRadius: 8,
                          }}
                        />
                      ) : (
                        <View
                          style={{
                            width: 150,
                            height: 200,
                            backgroundColor: themeColors.card,
                            borderRadius: 8,
                            justifyContent: "center",
                            alignItems: "center",
                          }}
                        >
                          <Icon glyph="photo" size={52} color={palette.muted} />
                        </View>
                      )}
                      <Pressable
                        style={({ pressed }) => ({
                          position: "absolute",
                          top: 6,
                          right: 6,
                          padding: 4,
                          borderRadius: 100,
                          backgroundColor: isDark ? "#26181F" : "#ECE0E2",
                          opacity: pressed ? 0.6 : 0.8,
                        })}
                        onPress={() => handleDeleteReceipt(receipt.id)}
                        disabled={deletingReceiptId === receipt.id}
                      >
                        {deletingReceiptId === receipt.id ? (
                          <ActivityIndicator size={20} color="red" />
                        ) : (
                          <Icon glyph="view-close" size={20} color="red" />
                        )}
                      </Pressable>
                    </View>
                    <Text
                      style={{
                        color: palette.muted,
                        fontSize: 12,
                        marginTop: 5,
                      }}
                    >
                      Added{" "}
                      {formatDistanceToNowStrict(parseISO(receipt.created_at))}{" "}
                      ago
                    </Text>
                  </View>
                </TouchableOpacity>
              </Animated.View>
            )}
            keyExtractor={(receipt) => receipt.id}
            showsHorizontalScrollIndicator={false}
            ItemSeparatorComponent={() => <View style={{ width: 20 }} />}
            style={{ marginBottom: 20 }}
          />
        );

      case "upload":
        return (
          <View
            style={{
              backgroundColor: themeColors.card,
              borderRadius: 8,
              padding: 20,
              alignItems: "center",
              marginBottom: 32,
            }}
          >
            <Button
              onPress={handleReceiptUpload}
              style={{ marginBottom: 12 }}
              icon="upload"
              iconSize={24}
              iconPosition="left"
            >
              Upload Receipt
            </Button>
            <Text
              style={{
                color: palette.muted,
                textAlign: "center",
                fontSize: 14,
              }}
            >
              Select photos from your device
            </Text>
          </View>
        );

      case "transactions":
        return (
          <View style={{ marginBottom: 40 }}>
            <View
              style={{
                flexDirection: "row",
                alignItems: "center",
                marginBottom: 16,
              }}
            >
              <Text
                style={{
                  fontSize: 20,
                  fontWeight: "600",
                  color: themeColors.text,
                }}
              >
                Transactions
              </Text>
              <View
                style={{
                  backgroundColor: themeColors.card,
                  paddingHorizontal: 8,
                  paddingVertical: 4,
                  borderRadius: 12,
                  marginLeft: 8,
                }}
              >
                <Text style={{ color: palette.muted, fontSize: 14 }}>
                  {data?.data?.length || 0}
                </Text>
              </View>
            </View>

            {groupedTransactions.map(({ organization, transactions }) => (
              <OrganizationSection
                key={organization.id}
                organization={organization}
                transactions={transactions}
                onComplete={() => mutate()}
                onUpload={handleTransactionUpload}
                onSelect={handleTransactionSelect}
                onPress={handleTransactionPress}
              />
            ))}
          </View>
        );

      case "empty-state":
        return (
          <View
            style={{
              flex: 1,
              alignItems: "center",
              justifyContent: "center",
              marginTop: 20,
            }}
          >
            <View style={{ alignItems: "center", marginBottom: 20 }}>
              <View style={{ position: "relative" }}>
                <Ionicons
                  name="receipt-outline"
                  color={palette.muted}
                  size={60}
                />
                <View
                  style={{
                    position: "absolute",
                    top: -8,
                    right: -8,
                    backgroundColor: p.emerald["400"],
                    borderRadius: 12,
                    width: 24,
                    height: 24,
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <Ionicons name="checkmark" color="white" size={16} />
                </View>
              </View>
            </View>
            <Text
              style={{
                color: themeColors.text,
                fontSize: 18,
                fontWeight: "600",
                marginBottom: 8,
              }}
            >
              You&apos;re all caught up
            </Text>
            <Text
              style={{
                color: palette.muted,
                textAlign: "center",
                lineHeight: 20,
              }}
            >
              {/* This is the "nothing is missing a receipt" state, not the
                  receipt bin's. It used to read "Receipt Bin is empty", which
                  directly contradicted the bin carousel rendered right above
                  it whenever that bin had receipts in it. */}
              No transactions are missing a receipt.{"\n"}
              Great job staying organized!
            </Text>
          </View>
        );

      case "load-failed":
        return <LoadFailed what="your receipts" onRetry={() => onRefresh()} />;

      default:
        return null;
    }
  };

  return (
    <>
      <ObserveInteractiveMarker
        params={{
          receiptCount: receipts?.length ?? 0,
          missingReceiptCount: groupedTransactions.length,
        }}
      />
      <FlashList
        data={listData}
        renderItem={renderItem}
        keyExtractor={(item, index) => `${item.type}-${index}`}
        getItemType={(item) => item.type}
        ListHeaderComponent={
          <CardLockBanner linkToReceipts={false} style={{ marginBottom: 20 }} />
        }
        contentInsetAdjustmentBehavior="automatic"
        contentContainerStyle={{ padding: 20, paddingTop: 20 + headerInset }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
        ListFooterComponent={() => (
          <FileViewerModal
            fileUrl={selectedReceipt?.url || null}
            filename={selectedReceipt?.filename || null}
            visible={isImageViewerVisible}
            onRequestClose={() => {
              setIsImageViewerVisible(false);
              setSelectedReceipt(null);
            }}
          />
        )}
      />
    </>
  );
}
