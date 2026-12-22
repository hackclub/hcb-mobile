import { useActionSheet } from "@expo/react-native-action-sheet";
import { Ionicons } from "@expo/vector-icons";
import { format } from "date-fns";
import { Image } from "expo-image";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ComponentRef, useEffect, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Pressable,
  RefreshControl,
  ScrollView,
  View,
} from "react-native";
import ReanimatedSwipeable from "react-native-gesture-handler/ReanimatedSwipeable";
import ImageView from "react-native-image-viewing";
import { useSWRConfig } from "swr";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import ErrorHandoff from "@/components/ErrorHandoff";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import { parseApiError } from "@/lib/alertUtils";
import { takePhoto } from "@/lib/camera";
import useClient from "@/lib/client";
import {
  Receipt,
  ReimbursementExpense,
  ReimbursementReport,
  reportStatusColor,
  reportStatusText,
  reimbursementReportsKey,
} from "@/lib/types/Reimbursement";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import {
  fillColor,
  palette,
  radii,
  readableTextColor,
  screenPadding,
  typography,
} from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import { shareUrl } from "@/utils/shareUrl";

interface PaginatedExpenses {
  data: ReimbursementExpense[];
}

interface ViewerState {
  receipts: Receipt[];
  index: number;
  expenseId: string;
}

/** What happens next, for the states a person waits in. */
const STATUS_MESSAGES: Partial<Record<ReimbursementReport["status"], string>> =
  {
    submitted: "Your report has been submitted and is awaiting review.",
    reimbursement_requested:
      "The HCB team is processing your reimbursement. This typically takes up to 2 business days.",
    reimbursement_approved: "Approved! Your reimbursement is on its way.",
    reimbursed: "Your reimbursement has been sent.",
    rejected: "This report was rejected.",
  };

const RECEIPT_SIZE = 64;

function ExpenseReceiptsSection({
  expense,
  isDraft,
  onOpenViewer,
}: {
  expense: ReimbursementExpense;
  isDraft: boolean;
  onOpenViewer: (receipts: Receipt[], index: number) => void;
}) {
  const hcb = useClient();
  const isDark = useIsDark();
  const { showActionSheetWithOptions } = useActionSheet();
  const [uploading, setUploading] = useState(false);

  const {
    data: receipts,
    isLoading,
    mutate: mutateReceipts,
  } = useOfflineSWR<Receipt[]>(`receipts?expense_id=${expense.id}`);
  const failedToLoad = !receipts && !isLoading;
  const receiptList = receipts ?? [];

  const uploadReceipt = async (uri: string) => {
    setUploading(true);
    try {
      const compressed = await manipulateAsync(uri, [], {
        compress: 0.85,
        format: SaveFormat.JPEG,
      });
      const body = new FormData();
      body.append("receipt", {
        uri: compressed.uri,
        name: "receipt.jpeg",
        type: "image/jpeg",
      } as unknown as Blob);
      await hcb.patch(`reimbursement_expenses/${expense.id}`, { body }).json();
      await mutateReceipts();
    } catch (err) {
      Alert.alert(
        "Couldn't upload the receipt",
        await parseApiError(err, "Please try again."),
      );
    } finally {
      setUploading(false);
    }
  };

  const handleAddReceipt = () => {
    showActionSheetWithOptions(
      {
        options: ["Take photo", "Choose from library", "Cancel"],
        cancelButtonIndex: 2,
        userInterfaceStyle: isDark ? "dark" : "light",
      },
      async (index) => {
        if (index === 0) {
          const photo = await takePhoto({ quality: 0.85 });
          if (photo) await uploadReceipt(photo.uri);
        } else if (index === 1) {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.85,
          });
          if (!result.canceled) await uploadReceipt(result.assets[0].uri);
        }
      },
    );
  };

  const handleDeleteReceipt = (receipt: Receipt) => {
    Alert.alert("Delete receipt?", receipt.filename, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await hcb.delete(`receipts/${receipt.id}`);
            await mutateReceipts();
          } catch (err) {
            Alert.alert(
              "Couldn't delete the receipt",
              await parseApiError(err, "Please try again."),
            );
          }
        },
      },
    ]);
  };

  if (receiptList.length === 0 && !isDraft && !failedToLoad) return null;

  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      contentContainerStyle={{
        alignItems: "center",
        gap: 8,
        paddingHorizontal: 16,
        paddingBottom: 14,
      }}
    >
      {receiptList.map((receipt, i) => (
        <View key={receipt.id}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={`View receipt ${i + 1} of ${receiptList.length}`}
            onPress={() => onOpenViewer(receiptList, i)}
            onLongPress={
              isDraft ? () => handleDeleteReceipt(receipt) : undefined
            }
            style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}
          >
            <Image
              source={{ uri: receipt.preview_url }}
              style={{
                width: RECEIPT_SIZE,
                height: RECEIPT_SIZE,
                borderRadius: radii.md,
                backgroundColor: fillColor(isDark),
              }}
              contentFit="cover"
            />
          </Pressable>
          {isDraft && (
            <Pressable
              onPress={() => handleDeleteReceipt(receipt)}
              style={{
                position: "absolute",
                top: 4,
                right: 4,
                backgroundColor: "rgba(0,0,0,0.6)",
                borderRadius: 10,
                width: 20,
                height: 20,
                alignItems: "center",
                justifyContent: "center",
              }}
              hitSlop={{ top: 4, right: 4, bottom: 12, left: 12 }}
              accessibilityRole="button"
              accessibilityLabel={`Delete receipt ${i + 1}`}
            >
              <Ionicons name="close" size={12} color="#fff" />
            </Pressable>
          )}
        </View>
      ))}

      {isDraft && (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Add receipt"
          accessibilityState={{ busy: uploading }}
          onPress={handleAddReceipt}
          disabled={uploading}
          style={({ pressed }) => ({
            width: RECEIPT_SIZE,
            height: RECEIPT_SIZE,
            borderRadius: radii.md,
            borderWidth: 1.5,
            borderStyle: "dashed",
            borderColor: `${palette.muted}80`,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed || uploading ? 0.5 : 1,
          })}
        >
          {uploading ? (
            <ActivityIndicator size="small" />
          ) : (
            <Ionicons
              name="camera-outline"
              size={24}
              color={readableTextColor(palette.muted, isDark)}
            />
          )}
        </Pressable>
      )}

      {failedToLoad ? (
        <Text style={{ color: palette.muted, fontSize: 14 }}>
          Couldn&apos;t load receipts
        </Text>
      ) : (
        isDraft &&
        receipts?.length === 0 && (
          <Badge color={palette.orange} style={{ alignSelf: "center" }}>
            Missing receipt
          </Badge>
        )
      )}
    </ScrollView>
  );
}

function DeleteAction({ onDelete }: { onDelete: () => void }) {
  return (
    <Pressable
      accessibilityRole="button"
      onPress={onDelete}
      style={{
        backgroundColor: palette.red,
        justifyContent: "center",
        alignItems: "center",
        width: 80,
        gap: 4,
      }}
    >
      <Ionicons name="trash-outline" size={20} color="#fff" />
      <Text style={{ color: "#fff", fontSize: 13, fontWeight: "600" }}>
        Delete
      </Text>
    </Pressable>
  );
}

function ExpenseRow({
  expense,
  isDraft,
  onDelete,
  onOpenViewer,
}: {
  expense: ReimbursementExpense;
  isDraft: boolean;
  onDelete: () => void;
  onOpenViewer: (receipts: Receipt[], index: number) => void;
}) {
  const { colors: themeColors } = useTheme();
  const swipeableRef = useRef<ComponentRef<typeof ReanimatedSwipeable>>(null);

  const handleDelete = () => {
    Alert.alert("Delete expense?", expense.memo ?? "This expense", [
      {
        text: "Cancel",
        style: "cancel",
        onPress: () => swipeableRef.current?.close(),
      },
      { text: "Delete", style: "destructive", onPress: onDelete },
    ]);
  };

  const inner = (
    // Opaque, so the delete action behind it only shows once it slides away.
    <View style={{ backgroundColor: themeColors.card }}>
      <ListRow
        title={expense.memo ?? "Untitled expense"}
        subtitle={expense.category ?? undefined}
        trailing={
          <View style={{ alignItems: "flex-end", gap: 4 }}>
            <Text style={{ fontWeight: "500", fontVariant: ["tabular-nums"] }}>
              {renderMoney(expense.amount_cents)}
            </Text>
            {expense.status === "approved" && (
              <Badge color={palette.green} style={{ alignSelf: "flex-end" }}>
                Approved
              </Badge>
            )}
          </View>
        }
      />
      <ExpenseReceiptsSection
        expense={expense}
        isDraft={isDraft}
        onOpenViewer={onOpenViewer}
      />
    </View>
  );

  if (!isDraft) return inner;

  return (
    <ReanimatedSwipeable
      ref={swipeableRef}
      renderRightActions={() => <DeleteAction onDelete={handleDelete} />}
      rightThreshold={40}
      overshootRight={false}
    >
      {inner}
    </ReanimatedSwipeable>
  );
}

export default function ReportDetailPage() {
  const { id, reportId } = useLocalSearchParams<{
    id: string;
    reportId: string;
  }>();
  const { colors: themeColors } = useTheme();
  const navigation = useNavigation();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const headerInset = useHeaderInset();
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [viewerState, setViewerState] = useState<ViewerState | null>(null);

  const {
    data: report,
    error: reportError,
    isLoading: reportLoading,
    mutate: mutateReport,
  } = useOfflineSWR<ReimbursementReport>(`reimbursement_reports/${reportId}`);

  const {
    data: expensesData,
    isLoading: expensesLoading,
    mutate: mutateExpenses,
  } = useOfflineSWR<PaginatedExpenses>(
    `reimbursement_expenses?report_id=${reportId}`,
  );
  const expenses = expensesData?.data ?? [];
  const expenseCount = `${expenses.length} ${expenses.length === 1 ? "expense" : "expenses"}`;

  const isDraft = report?.status === "draft";
  const isLocked =
    report?.status === "submitted" ||
    report?.status === "reimbursement_requested";

  const handleDeleteReport = () => {
    Alert.alert("Delete report?", "This can't be undone.", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          setDeleting(true);
          try {
            await hcb.delete(`reimbursement_reports/${reportId}`);
            await mutate(reimbursementReportsKey(id));
            router.back();
          } catch (err) {
            Alert.alert(
              "Couldn't delete the report",
              await parseApiError(err, "Please try again."),
            );
          } finally {
            setDeleting(false);
          }
        },
      },
    ]);
  };

  useEffect(() => {
    if (!report) return;
    navigation.setOptions({
      title: report.name,
      headerRight: () => (
        <Pressable
          accessibilityRole="button"
          onPress={() =>
            router.push({
              pathname: "/(events)/[id]/reimbursements/[reportId]/edit-report",
              params: { id, reportId },
            })
          }
          style={({ pressed }) => ({ padding: 8, opacity: pressed ? 0.6 : 1 })}
          accessibilityLabel="Edit report"
        >
          <Ionicons
            name="settings-outline"
            size={22}
            color={themeColors.text}
          />
        </Pressable>
      ),
    });
  }, [report, navigation, id, reportId, themeColors.text]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await Promise.all([mutateReport(), mutateExpenses()]);
    } finally {
      setRefreshing(false);
    }
  };

  const goToNewExpense = () =>
    router.push({
      pathname: "/(events)/[id]/reimbursements/[reportId]/new-expense",
      params: { id, reportId },
    });

  const handleSubmit = async () => {
    if (!report) return;
    Alert.alert(
      "Submit this report?",
      `"${report.name}" has ${expenseCount} for ${renderMoney(report.amount_cents)}.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Submit",
          onPress: async () => {
            setSubmitting(true);
            try {
              await hcb.post(`reimbursement_reports/${reportId}/submit`);
              await mutateReport();
              await mutate(reimbursementReportsKey(id));
            } catch (err) {
              Alert.alert(
                "Couldn't submit the report",
                await parseApiError(
                  err,
                  "Make sure all expenses have receipts and you have a payout method set up.",
                ),
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const handleReturnToDraft = async () => {
    Alert.alert(
      "Return to draft?",
      "You can make changes, then submit it again.",
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Return to draft",
          onPress: async () => {
            setSubmitting(true);
            try {
              await hcb.post(`reimbursement_reports/${reportId}/draft`);
              await mutateReport();
              await mutate(reimbursementReportsKey(id));
            } catch (err) {
              Alert.alert(
                "Couldn't return it to draft",
                await parseApiError(err, "Please try again."),
              );
            } finally {
              setSubmitting(false);
            }
          },
        },
      ],
    );
  };

  const handleDeleteExpense = async (expenseId: string) => {
    try {
      await hcb.delete(`reimbursement_expenses/${expenseId}`);
      await mutateExpenses();
      await mutateReport();
    } catch (err) {
      Alert.alert(
        "Couldn't delete the expense",
        await parseApiError(err, "Please try again."),
      );
    }
  };

  const handleDeleteViewedReceipt = async () => {
    if (!viewerState) return;
    const receipt = viewerState.receipts[viewerState.index];
    Alert.alert("Delete receipt?", receipt.filename, [
      { text: "Cancel", style: "cancel" },
      {
        text: "Delete",
        style: "destructive",
        onPress: async () => {
          try {
            await hcb.delete(`receipts/${receipt.id}`);
            setViewerState(null);
            await mutate(`receipts?expense_id=${viewerState.expenseId}`);
          } catch (err) {
            Alert.alert(
              "Couldn't delete the receipt",
              await parseApiError(err, "Please try again."),
            );
          }
        },
      },
    ]);
  };

  if (reportError && !report) {
    return (
      <ErrorHandoff
        message="We couldn't load this reimbursement report."
        onRetry={() => mutateReport()}
        websiteUrl={shareUrl.reimbursement(id, reportId)}
      />
    );
  }

  if (!report) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          justifyContent: "center",
        }}
      >
        {reportLoading ? (
          <ActivityIndicator />
        ) : (
          <LoadFailed what="this report" onRetry={() => mutateReport()} />
        )}
      </View>
    );
  }

  const hasExpenses = expenses.length > 0;
  const statusMessage = STATUS_MESSAGES[report.status];
  const userName =
    typeof report.user === "object"
      ? (report.user.full_name ?? report.user.name)
      : null;

  const details = [
    { label: "Requested by", value: userName },
    {
      label: "Maximum",
      value: report.maximum_amount_cents
        ? renderMoney(report.maximum_amount_cents)
        : null,
    },
    ...[
      { label: "Submitted", date: report.submitted_at },
      { label: "Processing since", date: report.reimbursement_requested_at },
      { label: "Approved", date: report.reimbursement_approved_at },
      { label: "Reimbursed", date: report.reimbursed_at },
      { label: "Rejected", date: report.rejected_at },
    ].map(({ label, date }) => ({
      label,
      value: date ? format(new Date(date), "MMM d, yyyy") : null,
    })),
  ].flatMap(({ label, value }) => (value ? [{ label, value }] : []));

  const renderExpenses = () => {
    if (hasExpenses) {
      return (
        <ListSection
          title="Expenses"
          footer={
            isDraft
              ? "Each expense needs a memo, an amount and a receipt."
              : undefined
          }
        >
          {expenses.map((expense) => (
            <ExpenseRow
              key={expense.id}
              expense={expense}
              isDraft={isDraft}
              onDelete={() => handleDeleteExpense(expense.id)}
              onOpenViewer={(receipts, i) =>
                setViewerState({ receipts, index: i, expenseId: expense.id })
              }
            />
          ))}
          {isDraft && (
            <ListRow
              title={
                <Text style={{ color: palette.blue, fontWeight: "600" }}>
                  Add expense
                </Text>
              }
              chevron={false}
              onPress={goToNewExpense}
            />
          )}
        </ListSection>
      );
    }
    return (
      <Card>
        {expensesLoading ? (
          <ActivityIndicator style={{ paddingVertical: 40 }} />
        ) : !expensesData ? (
          <LoadFailed what="the expenses" onRetry={() => mutateExpenses()} />
        ) : isDraft ? (
          <EmptyMessage
            icon="payment-docs"
            title="Paid for something out of pocket?"
            message="Add each expense with a memo, an amount and a receipt to get reimbursed."
          />
        ) : (
          <EmptyMessage
            icon="payment-docs"
            title="No expenses"
            message="This report was made without any expenses."
          />
        )}
      </Card>
    );
  };

  return (
    <>
      <ScrollView
        style={{ flex: 1, backgroundColor: themeColors.background }}
        contentInsetAdjustmentBehavior="automatic"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 24 + headerInset,
          paddingBottom: 40,
          gap: 24,
        }}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        <View style={{ alignItems: "center", gap: 4 }}>
          <Badge
            color={reportStatusColor(report.status)}
            style={{ alignSelf: "center" }}
          >
            {reportStatusText(report.status)}
          </Badge>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={typography.display}
          >
            {renderMoney(report.amount_cents)}
          </Text>
          {expensesData && (
            <Text style={{ color: palette.muted, fontSize: 15 }}>
              {hasExpenses ? expenseCount : "No expenses yet"}
            </Text>
          )}
          {statusMessage && (
            <Text
              style={{
                color: palette.muted,
                fontSize: 15,
                lineHeight: 21,
                textAlign: "center",
                maxWidth: 320,
              }}
            >
              {statusMessage}
            </Text>
          )}
        </View>

        {renderExpenses()}

        {isDraft &&
          (hasExpenses ? (
            <Button onPress={handleSubmit} loading={submitting}>
              Submit for review
            </Button>
          ) : (
            <Button variant="green" onPress={goToNewExpense}>
              Add expense
            </Button>
          ))}

        {isLocked && (
          <Button
            variant="secondary"
            onPress={handleReturnToDraft}
            loading={submitting}
          >
            Return to draft
          </Button>
        )}

        {details.length > 0 && (
          // TransactionDetails brings its own bottom margin.
          <View style={{ marginBottom: -24 }}>
            <TransactionDetails title="Details" details={details} />
          </View>
        )}

        {isDraft && (
          <ListSection>
            <ListRow
              icon="delete"
              title="Delete report"
              destructive
              loading={deleting}
              onPress={handleDeleteReport}
            />
          </ListSection>
        )}
      </ScrollView>

      {/* Full-screen image viewer */}
      <ImageView
        images={
          viewerState?.receipts.map((r) => ({ uri: r.preview_url })) ?? []
        }
        imageIndex={viewerState?.index ?? 0}
        visible={viewerState !== null}
        onRequestClose={() => setViewerState(null)}
        presentationStyle="fullScreen"
        FooterComponent={
          isDraft && viewerState
            ? () => (
                <View
                  style={{
                    paddingBottom: 40,
                    paddingHorizontal: 20,
                    alignItems: "center",
                  }}
                >
                  {/* The viewer is black in both themes. */}
                  <Button
                    variant="error"
                    color={palette.red}
                    icon="delete"
                    iconPosition="left"
                    onPress={handleDeleteViewedReceipt}
                  >
                    Delete receipt
                  </Button>
                </View>
              )
            : undefined
        }
      />
    </>
  );
}
