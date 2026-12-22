import { useActionSheet } from "@expo/react-native-action-sheet";
import { Ionicons } from "@expo/vector-icons";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  View,
  Pressable,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import {
  FormField,
  FormSection,
  ReadOnlyField,
  SelectField,
} from "@/components/organizations/transfer/TransferFormUI";
import { ListRow, ListSection } from "@/components/ui/List";
import { parseApiError } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { roleAtLeast } from "@/lib/policies";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import {
  reimbursementReportsKey,
  ReimbursementReport,
} from "@/lib/types/Reimbursement";
import User from "@/lib/types/User";
import { useIsDark } from "@/lib/useColorScheme";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { screenPadding, palette } from "@/styles/theme";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";

export default function EditReportPage() {
  const { id, reportId } = useLocalSearchParams<{
    id: string;
    reportId: string;
  }>();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const isDark = useIsDark();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { showActionSheetWithOptions } = useActionSheet();

  const {
    data: report,
    isLoading,
    mutate: mutateReport,
  } = useOfflineSWR<ReimbursementReport>(`reimbursement_reports/${reportId}`);
  const { data: user } = useOfflineSWR<User>("user");
  const { data: org } = useOfflineSWR<Organization | OrganizationExpanded>(
    `organizations/${id}`,
  );
  const { data: userOrgs } =
    useOfflineSWR<Organization[]>("user/organizations");

  const [name, setName] = useState("");
  const [maxAmount, setMaxAmount] = useState("");
  const [reviewerId, setReviewerId] = useState<string | null>(null);
  const [reviewerName, setReviewerName] = useState<string | null>(null);
  const [orgId, setOrgId] = useState<string | null>(null);
  const [orgName, setOrgName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!report) return;
    setName(report.name);
    setMaxAmount(
      report.maximum_amount_cents
        ? (report.maximum_amount_cents / 100).toFixed(2)
        : "",
    );
    if (report.reviewer && typeof report.reviewer === "object") {
      setReviewerId(report.reviewer.id);
      setReviewerName(report.reviewer.full_name ?? report.reviewer.name);
    }
    if (report.organization && typeof report.organization === "object") {
      setOrgId(report.organization.id);
      setOrgName(report.organization.name);
    }
  }, [report]);

  const isAdmin = user?.admin ?? false;
  const isManager =
    isAdmin ||
    (org && "users" in org
      ? roleAtLeast(user ?? null, org as OrganizationExpanded, "manager")
      : false);

  const isCreator =
    report && user
      ? typeof report.user === "object"
        ? report.user.id === user.id
        : report.user === user.id
      : false;

  const isDraft = report?.status === "draft";
  const isOpen = report
    ? ![
        "reimbursement_approved",
        "reimbursed",
        "rejected",
        "reversed",
      ].includes(report.status)
    : false;

  const canUpdateName = isManager || (isCreator && isOpen);
  const canUpdateMax = isManager && (isDraft || report?.status === "submitted");
  const canChangeOrg = isManager; // change_event? → admin || manager
  const canSetReviewer = isManager; // set_reviewer? → admin || manager
  const canDelete =
    ((isManager || isCreator) && isDraft) ||
    (isAdmin && report?.status !== "reimbursed");

  const orgMembers =
    org && "users" in org ? (org as OrganizationExpanded).users : [];

  const handlePickReviewer = () => {
    const options = [
      ...orgMembers.map((u) => u.name),
      "Remove reviewer",
      "Cancel",
    ];
    showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: options.length - 1,
        destructiveButtonIndex: options.length - 2,
        userInterfaceStyle: isDark ? "dark" : "light",
        title: "Assigned reviewer",
      },
      (index) => {
        if (index === undefined) return;
        if (index === options.length - 1) return; // cancel
        if (index === options.length - 2) {
          // remove reviewer
          setReviewerId(null);
          setReviewerName(null);
          return;
        }
        const selected = orgMembers[index];
        setReviewerId(selected.id);
        setReviewerName(selected.name);
      },
    );
  };

  const handlePickOrg = () => {
    if (!userOrgs?.length) return;
    const options = [...userOrgs.map((o) => o.name), "Cancel"];
    showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: options.length - 1,
        userInterfaceStyle: isDark ? "dark" : "light",
        title: "Move report to organization",
      },
      (index) => {
        if (index === undefined || index === options.length - 1) return;
        const selected = userOrgs[index];
        setOrgId(selected.id);
        setOrgName(selected.name);
      },
    );
  };

  const handleSave = async () => {
    if (!name.trim()) {
      Alert.alert("Report name required", "Please enter a name.");
      return;
    }
    const maxAmountCents = maxAmount.trim()
      ? parseAmountCents(maxAmount)
      : null;
    if (canUpdateMax && maxAmount.trim() && maxAmountCents === null) {
      Alert.alert("Invalid maximum amount", AMOUNT_FORMAT_HINT);
      return;
    }
    setSaving(true);
    try {
      const json: Record<string, unknown> = { name: name.trim() };

      if (canUpdateMax) {
        json.maximum_amount_cents = maxAmountCents;
      }

      if (canChangeOrg && orgId) {
        const currentOrgId =
          report?.organization && typeof report.organization === "object"
            ? report.organization.id
            : null;
        if (orgId !== currentOrgId) json.organization_id = orgId;
      }

      if (canSetReviewer) {
        const currentReviewerId =
          report?.reviewer && typeof report.reviewer === "object"
            ? report.reviewer.id
            : null;
        if (reviewerId !== currentReviewerId) {
          json.reviewer_id = reviewerId ?? null;
        }
      }

      await hcb
        .patch(`reimbursement_reports/${reportId}`, {
          json: { reimbursement_report: json },
        })
        .json<ReimbursementReport>();
      await mutateReport();
      await mutate(reimbursementReportsKey(id));
      router.back();
    } catch (err) {
      Alert.alert(
        "Couldn't save your changes",
        await parseApiError(err, "Please try again."),
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = () => {
    Alert.alert(
      "Delete report?",
      `"${report?.name ?? "This report"}" will be gone for good.`,
      [
        { text: "Cancel", style: "cancel" },
        {
          text: "Delete",
          style: "destructive",
          onPress: async () => {
            setDeleting(true);
            try {
              await hcb.delete(`reimbursement_reports/${reportId}`);
              await mutate(reimbursementReportsKey(id));
              router.dismiss(2);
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
      ],
    );
  };

  if (!report) {
    return (
      <View style={{ flex: 1, justifyContent: "center" }}>
        {isLoading ? (
          <ActivityIndicator />
        ) : (
          <LoadFailed what="this report" onRetry={() => mutateReport()} />
        )}
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 16,
          paddingBottom: 24 + bottomInset,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <FormSection>
          {canUpdateName ? (
            <FormField
              label="Report name"
              accessibilityLabel="Report name"
              value={name}
              onChangeText={setName}
              placeholder="Hackathon travel"
              returnKeyType="done"
            />
          ) : (
            <ReadOnlyField label="Report name" value={name} />
          )}

          {canSetReviewer && (
            <SelectField
              label="Assigned reviewer"
              value={reviewerName ?? undefined}
              placeholder="None"
              onPress={handlePickReviewer}
            />
          )}

          {canUpdateMax && (
            <FormField
              label="Maximum amount"
              accessibilityLabel="Maximum amount, in dollars"
              optional
              description="The most this report can pay out. Leave it empty for no limit."
              prefix="$"
              value={maxAmount}
              onChangeText={setMaxAmount}
              placeholder="No limit"
              keyboardType="decimal-pad"
              trailing={
                maxAmount ? (
                  <Pressable
                    onPress={() => setMaxAmount("")}
                    hitSlop={12}
                    accessibilityRole="button"
                    accessibilityLabel="Clear maximum amount"
                  >
                    <Ionicons
                      name="close-circle"
                      size={20}
                      color={palette.muted}
                    />
                  </Pressable>
                ) : undefined
              }
            />
          )}

          {canChangeOrg && (
            <SelectField
              label="Organization"
              value={orgName ?? undefined}
              placeholder="Choose an organization"
              onPress={handlePickOrg}
            />
          )}
        </FormSection>

        <Button
          onPress={handleSave}
          disabled={saving || !canUpdateName}
          loading={saving}
        >
          Save changes
        </Button>

        {canDelete && (
          <ListSection>
            <ListRow
              icon="delete"
              title="Delete report"
              destructive
              loading={deleting}
              onPress={handleDelete}
            />
          </ListSection>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
