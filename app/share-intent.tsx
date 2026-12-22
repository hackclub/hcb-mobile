import { Ionicons } from "@expo/vector-icons";
import { Image } from "expo-image";
import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  ImageStyle,
  Pressable,
  ScrollView,
  View,
  ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import ReceiptSheetHeader from "@/components/receipts/ReceiptSheetHeader";
import { Text } from "@/components/Text";
import { ListSection } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import { parseApiError, showAlert, showFailureAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { invalidateReceiptCaches } from "@/lib/receipts";
import { SharedFile } from "@/lib/shareIntent";
import { toast } from "@/lib/toast";
import Organization from "@/lib/types/Organization";
import Transaction from "@/lib/types/Transaction";
import { useIsDark } from "@/lib/useColorScheme";
import { useLargeText } from "@/lib/useLargeText";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  cardBorderColor,
  palette,
  radii,
  readableTextColor,
  screenPadding,
} from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import { maybeRequestReview } from "@/utils/storeReview";

/** "3 to transactions, 1 to your bin" — omits whichever side is zero. */
function describeDestinations(
  toTransactions: number,
  toBin: number,
): string | undefined {
  const parts: string[] = [];
  if (toTransactions > 0) parts.push(`${toTransactions} to transactions`);
  if (toBin > 0) parts.push(`${toBin} to your Receipt Bin`);
  return parts.length > 1 ? parts.join(", ") : undefined;
}

interface ImageAssignment {
  imageUri: string;
  mimeType?: string;
  fileName?: string;
  transactionId: string | null;
  orgId: string | null;
  isReceiptBin?: boolean;
}

const parseJsonParam = <T,>(value: unknown): T | null => {
  if (typeof value !== "string") return null;
  try {
    return JSON.parse(value) as T;
  } catch {
    return null;
  }
};

const normalizeFilesParam = (value: unknown): SharedFile[] => {
  const rawValue = parseJsonParam<unknown>(value);
  if (!Array.isArray(rawValue)) return [];
  return rawValue.filter(
    (file): file is SharedFile =>
      typeof file?.uri === "string" && file.uri.length > 0,
  );
};

const unassigned = (files: SharedFile[]): ImageAssignment[] =>
  files.map((file) => ({
    imageUri: file.uri,
    mimeType: file.mimeType,
    fileName: file.fileName,
    transactionId: null,
    orgId: null,
  }));

const normalizeMissingTransactions = (
  value: unknown,
): Array<Transaction & { organization: Organization }> => {
  const rawValue = Array.isArray(value)
    ? value
    : parseJsonParam<unknown>(value);
  if (!Array.isArray(rawValue)) return [];

  return rawValue.filter(
    (
      transaction,
    ): transaction is Transaction & { organization: Organization } => {
      if (!transaction || typeof transaction !== "object") return false;
      const maybeTransaction = transaction as Partial<Transaction> & {
        organization?: Partial<Organization>;
      };
      return (
        typeof maybeTransaction.id === "string" &&
        typeof maybeTransaction.organization?.id === "string"
      );
    },
  );
};

function ReceiptThumbnail({
  uri,
  mimeType,
  fileName,
  style,
}: {
  uri: string;
  mimeType?: string;
  fileName?: string;
  style: ImageStyle;
}) {
  if (mimeType !== "application/pdf") {
    return <Image source={{ uri }} style={style} contentFit="cover" />;
  }

  return (
    <View
      style={[
        style as ViewStyle,
        { justifyContent: "center", alignItems: "center", padding: 8 },
      ]}
    >
      <Ionicons name="document-text-outline" size={28} color={palette.muted} />
      {fileName && (
        <Text
          style={{ color: palette.muted, fontSize: 11, textAlign: "center" }}
          numberOfLines={2}
        >
          {fileName}
        </Text>
      )}
    </View>
  );
}

/** Somewhere a receipt can go: a charge, or the Receipt Bin. */
function DestinationRow({
  title,
  subtitle,
  assigned,
  onPress,
  onAssignAll,
}: {
  title: string;
  subtitle: string;
  assigned: ImageAssignment[];
  /** Missing while no receipt is picked. */
  onPress?: () => void;
  /** Missing when there is only one receipt. */
  onAssignAll?: () => void;
}) {
  const { colors: themeColors } = useTheme();
  const largeText = useLargeText();
  const count = assigned.length;

  return (
    <View
      style={{
        flexDirection: largeText ? "column" : "row",
        alignItems: largeText ? "stretch" : "center",
      }}
    >
      {/* A sibling of the button, not its parent: screen readers treat a
          touchable as one element and can't reach buttons nested in it. */}
      <Pressable
        accessibilityRole="button"
        accessibilityHint="Sends the selected receipt here"
        accessibilityState={{ disabled: !onPress }}
        onPress={onPress}
        disabled={!onPress}
        style={({ pressed }) => ({
          flex: largeText ? undefined : 1,
          gap: 3,
          paddingHorizontal: 16,
          paddingVertical: 14,
          opacity: pressed ? 0.6 : 1,
        })}
      >
        <Text style={{ color: themeColors.text, fontWeight: "500" }}>
          {title}
        </Text>
        <Text style={{ color: palette.muted, fontSize: 14 }}>{subtitle}</Text>
        {count > 0 && (
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              gap: 8,
              marginTop: 6,
            }}
          >
            {assigned.map((assignment) => (
              <ReceiptThumbnail
                key={assignment.imageUri}
                uri={assignment.imageUri}
                mimeType={assignment.mimeType}
                style={{
                  width: 42,
                  height: 56,
                  borderRadius: radii.sm,
                  backgroundColor: themeColors.background,
                }}
              />
            ))}
            <Badge
              icon="checkmark"
              color={palette.green}
              style={{ alignSelf: "center" }}
            >
              {`${count} receipt${count > 1 ? "s" : ""}`}
            </Badge>
          </View>
        )}
      </Pressable>
      {onAssignAll && (
        <View
          style={
            largeText
              ? { paddingHorizontal: 16, paddingBottom: 14 }
              : { paddingRight: 16 }
          }
        >
          <Button
            size="small"
            variant="secondary"
            accessibilityLabel={`Add all receipts to ${title}`}
            onPress={onAssignAll}
          >
            Add all
          </Button>
        </View>
      )}
    </View>
  );
}

function ShareIntent() {
  const { files: rawFiles, missingTransactions: rawMissingTransactions } =
    useLocalSearchParams();

  const files = useMemo(() => normalizeFilesParam(rawFiles), [rawFiles]);

  // Uploading for one transaction passes it in. Files shared from another app
  // could belong to any of them, so offer every transaction missing a receipt.
  const shouldFetchTransactions = rawMissingTransactions === undefined;
  const { isOnline } = useOffline();
  const {
    data: missingReceipts,
    error: missingReceiptsError,
    isLoading: missingReceiptsLoading,
    mutate: reloadMissingReceipts,
  } = useOfflineSWR<{ data: (Transaction & { organization: Organization })[] }>(
    shouldFetchTransactions ? "user/transactions/missing_receipt" : null,
  );
  const transactionsLoading = !missingReceipts && missingReceiptsLoading;
  const transactionsUnavailable =
    shouldFetchTransactions &&
    !missingReceipts &&
    !missingReceiptsLoading &&
    (!!missingReceiptsError || !isOnline);

  const validTransactions = useMemo(
    () =>
      normalizeMissingTransactions(
        shouldFetchTransactions
          ? missingReceipts?.data
          : rawMissingTransactions,
      ),
    [shouldFetchTransactions, missingReceipts, rawMissingTransactions],
  );

  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const hcb = useClient();
  // Scoped mutate: the global one from "swr" targets SWR's default cache, which
  // nothing in this app reads.
  const { mutate } = useSWRConfig();

  // A lone image stays selected, so choosing where it goes is a single tap.
  const idleSelection = files.length === 1 ? 0 : null;

  const [assignments, setAssignments] = useState(() => unassigned(files));
  const [uploading, setUploading] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState<number | null>(
    idleSelection,
  );

  // Sharing again while this sheet is open swaps the files underneath it.
  const [assignedFiles, setAssignedFiles] = useState(files);
  if (assignedFiles !== files) {
    setAssignedFiles(files);
    setAssignments(unassigned(files));
    setSelectedImageIndex(idleSelection);
  }

  const currentFiles = useRef(files);
  useEffect(() => {
    currentFiles.current = files;
  }, [files]);

  useEffect(() => {
    if (files.length === 0) {
      showAlert(
        "Nothing to upload",
        "We couldn't read the files you shared. Please try sharing them again.",
        [{ text: "OK", onPress: () => router.back() }],
      );
    }
  }, [files]);

  const handleImageSelect = (
    imageIndex: number,
    transaction: Transaction & { organization: Organization },
  ) => {
    setAssignments((prev) =>
      prev.map((assignment, index) =>
        index === imageIndex
          ? {
              ...assignment,
              transactionId: transaction.id,
              orgId: transaction.organization.id,
              isReceiptBin: false,
            }
          : assignment,
      ),
    );
    setSelectedImageIndex(idleSelection);
  };

  const handleSelectAll = (
    transaction: Transaction & { organization: Organization },
  ) => {
    setAssignments((prev) =>
      prev.map((assignment) => ({
        ...assignment,
        transactionId: transaction.id,
        orgId: transaction.organization.id,
        isReceiptBin: false,
      })),
    );
    setSelectedImageIndex(idleSelection);
  };

  const handleReceiptBinSelect = (imageIndex: number) => {
    setAssignments((prev) =>
      prev.map((assignment, index) =>
        index === imageIndex
          ? {
              ...assignment,
              transactionId: null,
              orgId: null,
              isReceiptBin: true,
            }
          : assignment,
      ),
    );
    setSelectedImageIndex(idleSelection);
  };

  const handleReceiptBinSelectAll = () => {
    setAssignments((prev) =>
      prev.map((assignment) => ({
        ...assignment,
        transactionId: null,
        orgId: null,
        isReceiptBin: true,
      })),
    );
    setSelectedImageIndex(idleSelection);
  };

  const handleUnassignImage = (imageIndex: number) => {
    setAssignments((prev) =>
      prev.map((assignment, index) =>
        index === imageIndex
          ? {
              ...assignment,
              transactionId: null,
              orgId: null,
              isReceiptBin: false,
            }
          : assignment,
      ),
    );
  };

  const uploadFile = async (
    file: {
      uri: string;
      fileName?: string;
      mimeType?: string;
    },
    orgId: string,
    transactionId: string,
  ) => {
    const body = new FormData();
    body.append("file", {
      uri: file.uri,
      name: file.fileName || "receipt.jpg",
      type: file.mimeType || "image/jpeg",
    } as unknown as Blob);

    if (transactionId && transactionId.trim() !== "") {
      body.append("transaction_id", transactionId);
    }

    await hcb.post(`receipts`, {
      body,
    });
  };

  const handleUpload = async () => {
    const transactionAssignments = assignments.filter(
      (a) => a.transactionId && a.orgId && !a.isReceiptBin,
    );
    const receiptBinAssignments = assignments.filter((a) => a.isReceiptBin);

    if (
      transactionAssignments.length === 0 &&
      receiptBinAssignments.length === 0
    ) {
      showAlert(
        "Nothing to upload yet",
        "Choose a charge or your Receipt Bin for at least one receipt first.",
      );
      return;
    }

    setUploading(true);

    const queue = [
      ...transactionAssignments.filter((a) => a.transactionId && a.orgId),
      ...receiptBinAssignments,
    ];
    const total = queue.length;
    const toastId = toast.loading(
      total === 1 ? "Uploading receipt…" : `Uploading ${total} receipts…`,
    );

    // Per-item tolerance: one bad image used to abort the whole batch and
    // report everything as failed, including receipts already on the server.
    const touched: { orgId?: string; transactionId?: string }[] = [];
    let lastError: unknown = null;

    try {
      for (let i = 0; i < total; i++) {
        const assignment = queue[i];
        const toTransaction = !assignment.isReceiptBin;

        if (total > 1) {
          toast.update(toastId, {
            type: "loading",
            title: `Uploading ${total} receipts…`,
            message: `${i + 1} of ${total}`,
          });
        }

        try {
          await uploadFile(
            {
              uri: assignment.imageUri,
              fileName: assignment.fileName,
              mimeType: assignment.mimeType,
            },
            toTransaction ? assignment.orgId! : "",
            toTransaction ? assignment.transactionId! : "",
          );
          touched.push(
            toTransaction
              ? {
                  orgId: assignment.orgId ?? undefined,
                  transactionId: assignment.transactionId ?? undefined,
                }
              : {},
          );
        } catch (error) {
          lastError = error;
          console.error("Share-intent receipt upload failed", error, {
            context: { index: i, toTransaction },
          });
        }
      }

      // This screen previously invalidated nothing at all — it imported no SWR
      // — so a successful share-sheet upload never updated the bin, the badge,
      // or the transaction it attached to.
      for (const scope of touched.length ? touched : [{}]) {
        await invalidateReceiptCaches(mutate, scope);
      }

      if (touched.length === total) {
        toast.update(toastId, {
          type: "success",
          title:
            total === 1 ? "Receipt uploaded" : `${total} receipts uploaded`,
          message: describeDestinations(
            transactionAssignments.length,
            receiptBinAssignments.length,
          ),
        });
        maybeRequestReview();
        // Leave the sheet up if more files were shared during the upload.
        if (currentFiles.current === files) router.back();
      } else if (touched.length > 0) {
        toast.update(toastId, {
          type: "warning",
          title: `Uploaded ${touched.length} of ${total}`,
          message: await parseApiError(lastError, "Some receipts failed."),
        });
      } else {
        // Nothing landed — modal so it can't be missed, with a retry since
        // re-uploading is safe and the assignments are still on screen.
        toast.dismiss(toastId);
        showFailureAlert(
          "Upload failed",
          await parseApiError(
            lastError,
            "Please check your connection and try again.",
          ),
          handleUpload,
        );
      }
    } finally {
      setUploading(false);
    }
  };

  const getAssignmentForImage = (imageUri: string) => {
    return assignments.find((a) => a.imageUri === imageUri);
  };

  const getTransactionForAssignment = (assignment: ImageAssignment) => {
    if (!assignment) {
      console.error(
        "getTransactionForAssignment called with undefined assignment",
        new Error("Undefined assignment"),
        {
          context: { action: "transaction_assignment" },
        },
      );
      return null;
    }
    if (assignment.isReceiptBin)
      return { memo: "Receipt Bin", id: "receipt-bin" };
    if (!assignment.transactionId) return null;
    return validTransactions.find((t) => t.id === assignment.transactionId);
  };

  if (files.length === 0) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          justifyContent: "center",
          alignItems: "center",
        }}
      >
        <Text style={{ color: palette.muted }}>No receipts to add</Text>
      </View>
    );
  }

  const receiptPicked = selectedImageIndex !== null;
  const canAssignAll = files.length >= 2;

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: themeColors.background }}>
      <ReceiptSheetHeader
        title={files.length === 1 ? "Add receipt" : "Add receipts"}
      />

      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{
          padding: screenPadding,
          paddingTop: 8,
          gap: 28,
        }}
      >
        <View>
          <SectionTitle>
            {files.length === 1
              ? "Your receipt"
              : receiptPicked
                ? `Receipt ${selectedImageIndex + 1} of ${files.length} selected`
                : `${files.length} receipts: tap one to choose where it goes`}
          </SectionTitle>
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={{ marginHorizontal: -screenPadding }}
            contentContainerStyle={{
              gap: 12,
              paddingHorizontal: screenPadding,
            }}
          >
            {files.map(({ uri: imageUri, mimeType, fileName }, index) => {
              const assignment = getAssignmentForImage(imageUri);

              if (!assignment) return null;

              const assignedTransaction =
                getTransactionForAssignment(assignment);
              const isSelected = selectedImageIndex === index;

              return (
                <Pressable
                  key={imageUri}
                  accessibilityRole="button"
                  accessibilityLabel={[
                    `Receipt ${index + 1} of ${files.length}`,
                    mimeType === "application/pdf" ? "PDF" : "photo",
                    assignedTransaction
                      ? `assigned to ${assignedTransaction.memo}`
                      : "not assigned",
                  ].join(", ")}
                  accessibilityState={{ selected: isSelected }}
                  style={({ pressed }) => ({
                    width: 110,
                    opacity: pressed ? 0.7 : 1,
                  })}
                  onPress={() => {
                    if (isSelected) {
                      setSelectedImageIndex(idleSelection);
                    } else if (assignedTransaction) {
                      handleUnassignImage(index);
                      setSelectedImageIndex(index);
                    } else {
                      setSelectedImageIndex(index);
                    }
                  }}
                >
                  <ReceiptThumbnail
                    uri={imageUri}
                    mimeType={mimeType}
                    fileName={fileName}
                    style={{
                      width: 110,
                      height: 146,
                      borderRadius: radii.md,
                      backgroundColor: themeColors.card,
                      borderWidth: isSelected ? 3 : 1,
                      borderColor: isSelected
                        ? palette.blue
                        : cardBorderColor(isDark),
                    }}
                  />
                  {assignedTransaction && (
                    <>
                      <View
                        style={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          backgroundColor: "white",
                          borderRadius: 12,
                        }}
                      >
                        <Ionicons
                          name="checkmark-circle"
                          color={readableTextColor(palette.green, false)}
                          size={24}
                        />
                      </View>
                      <Text
                        style={{
                          color: palette.muted,
                          fontSize: 13,
                          marginTop: 6,
                        }}
                        numberOfLines={2}
                      >
                        {assignedTransaction.memo}
                      </Text>
                    </>
                  )}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ListSection title="Where should it go?">
          <DestinationRow
            title="Receipt Bin"
            subtitle="Keep it for later"
            assigned={assignments.filter((a) => a.isReceiptBin)}
            onPress={
              receiptPicked
                ? () => handleReceiptBinSelect(selectedImageIndex)
                : undefined
            }
            onAssignAll={canAssignAll ? handleReceiptBinSelectAll : undefined}
          />
        </ListSection>

        {transactionsLoading && <ActivityIndicator color={palette.muted} />}

        {transactionsUnavailable && (
          <LoadFailed
            what="the charges missing a receipt"
            onRetry={() => reloadMissingReceipts()}
          />
        )}

        <ListSection title="Charges missing a receipt">
          {validTransactions.map((transaction) => (
            <DestinationRow
              key={transaction.id}
              title={transaction.memo}
              subtitle={`${renderMoney(Math.abs(transaction.amount_cents))} · ${transaction.organization.name}`}
              assigned={assignments.filter(
                (a) => a.transactionId === transaction.id,
              )}
              onPress={
                receiptPicked
                  ? () => handleImageSelect(selectedImageIndex, transaction)
                  : undefined
              }
              onAssignAll={
                canAssignAll ? () => handleSelectAll(transaction) : undefined
              }
            />
          ))}
        </ListSection>
      </ScrollView>

      <View style={{ paddingHorizontal: screenPadding, paddingVertical: 12 }}>
        <Button onPress={handleUpload} disabled={uploading} loading={uploading}>
          Upload
        </Button>
      </View>
    </SafeAreaView>
  );
}

// Root-level route: rendered outside `(app)`, but the single `AppSWRConfig` in
// `app/_layout.tsx` sits above both, so invalidations here hit the same cache.
export default ShareIntent;
