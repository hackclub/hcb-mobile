import { Ionicons } from "@expo/vector-icons";
import { format, isThisYear } from "date-fns";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Platform,
  Pressable,
  RefreshControl,
  ScrollView,
  TextInput,
  View,
} from "react-native";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import ComingSoon from "@/components/ComingSoon";
import LoadFailed from "@/components/LoadFailed";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import { ListRow, ListSection } from "@/components/ui/List";
import { parseApiError } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import {
  ReimbursementReport,
  reimbursementReportsKey,
  reportStatusColor,
  reportStatusText,
} from "@/lib/types/Reimbursement";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useLargeText } from "@/lib/useLargeText";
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

interface PaginatedReports {
  data: ReimbursementReport[];
}

// Reimbursements are gated off until the feature is ready. The real screen is
// kept below (`_ReimbursementsPage`) so re-enabling is a one-line swap of the
// default export, along with dropping `comingSoon` from the dashboard tile.
export default function ReimbursementsPage() {
  return (
    <ComingSoon
      title="Reimbursements"
      description={
        "Reimbursements aren't available in the app yet. Use hcb.hackclub.com in the meantime."
      }
    />
  );
}

function _ReimbursementsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  const navigation = useNavigation();
  const hcb = useClient();
  const headerInset = useHeaderInset();
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);

  const { data, isLoading, mutate } = useOfflineSWR<PaginatedReports>(
    reimbursementReportsKey(id),
  );
  const reports = data?.data ?? [];

  const isClosed = (r: ReimbursementReport) =>
    ["reimbursement_approved", "reimbursed", "rejected", "reversed"].includes(
      r.status,
    );

  const totalCents = reports.reduce((s, r) => s + r.amount_cents, 0);
  const reimbursedCents = reports
    .filter(
      (r) => r.status === "reimbursed" || r.status === "reimbursement_approved",
    )
    .reduce((s, r) => s + r.amount_cents, 0);
  const pendingCents = reports
    .filter((r) => !isClosed(r))
    .reduce((s, r) => s + r.amount_cents, 0);

  const filtered = search.trim()
    ? reports.filter((r) => {
        const q = search.toLowerCase();
        const nameMatch = r.name.toLowerCase().includes(q);
        const userMatch =
          typeof r.user === "object" && r.user.name.toLowerCase().includes(q);
        return nameMatch || userMatch;
      })
    : reports;

  const createReport = useCallback(
    async (name: string) => {
      try {
        const report = await hcb
          .post("reimbursement_reports", {
            json: {
              reimbursement_report: {
                organization_id: id,
                name,
              },
            },
          })
          .json<ReimbursementReport>();
        await mutate();
        router.push({
          pathname: "/(events)/[id]/reimbursements/[reportId]",
          params: { id, reportId: report.id },
        });
      } catch (err) {
        Alert.alert(
          "Couldn't create the report",
          await parseApiError(err, "Please try again."),
        );
      }
    },
    [hcb, id, mutate],
  );

  const handleCreateReport = useCallback(() => {
    const defaultName = `Expenses from ${new Date().toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" })}`;
    if (Platform.OS === "ios") {
      Alert.prompt(
        "New report",
        "Enter a name for this reimbursement report",
        (name) => {
          if (name?.trim()) createReport(name.trim());
        },
        "plain-text",
        defaultName,
      );
    } else {
      createReport(defaultName);
    }
  }, [createReport]);

  useEffect(() => {
    navigation.setOptions({
      title: "Reimbursements",
      headerRight: () => (
        <Pressable
          onPress={handleCreateReport}
          style={({ pressed }) => ({ padding: 8, opacity: pressed ? 0.6 : 1 })}
          accessibilityLabel="New reimbursement report"
          accessibilityRole="button"
        >
          <Ionicons name="add" size={26} color={themeColors.text} />
        </Pressable>
      ),
    });
  }, [navigation, handleCreateReport, themeColors.text]);

  const onRefresh = async () => {
    setRefreshing(true);
    try {
      await mutate();
    } finally {
      setRefreshing(false);
    }
  };

  const renderReport = (report: ReimbursementReport) => {
    const isPaid = report.status === "reimbursed";
    const amount = (
      <View
        style={{ alignItems: largeText ? "flex-start" : "flex-end", gap: 4 }}
      >
        <Text
          style={{
            color: isPaid ? themeColors.text : palette.muted,
            fontWeight: "500",
            fontVariant: ["tabular-nums"],
          }}
        >
          {renderMoney(report.amount_cents)}
        </Text>
        <Badge
          color={reportStatusColor(report.status)}
          style={{ alignSelf: largeText ? "flex-start" : "flex-end" }}
        >
          {reportStatusText(report.status)}
        </Badge>
      </View>
    );
    const date = new Date(
      report.submitted_at ??
        report.reimbursement_approved_at ??
        report.reimbursed_at ??
        report.created_at,
    );
    const details = [
      typeof report.user === "object" && report.user.name,
      format(date, isThisYear(date) ? "MMM d" : "MMM d, yyyy"),
    ]
      .filter(Boolean)
      .join(" · ");

    return (
      <ListRow
        key={report.id}
        title={report.name}
        subtitle={
          largeText ? (
            <>
              <Text style={{ color: palette.muted, fontSize: 14 }}>
                {details}
              </Text>
              {amount}
            </>
          ) : (
            details
          )
        }
        trailing={largeText ? undefined : amount}
        onPress={() =>
          router.push({
            pathname: "/(events)/[id]/reimbursements/[reportId]",
            params: { id, reportId: report.id },
          })
        }
      />
    );
  };

  const renderContent = () => {
    if (!data) {
      return isLoading ? (
        <ActivityIndicator style={{ paddingTop: 32 }} />
      ) : (
        <LoadFailed what="your reports" onRetry={() => mutate()} />
      );
    }
    if (reports.length === 0) {
      return (
        <EmptyMessage
          icon="docs"
          title="No reports yet"
          message="Paid for something out of pocket? Create a report to get reimbursed."
        >
          <Button variant="green" onPress={handleCreateReport}>
            Create a report
          </Button>
        </EmptyMessage>
      );
    }
    return (
      <>
        <Card
          style={{
            alignItems: "center",
            gap: 2,
            paddingHorizontal: 16,
            paddingVertical: 20,
          }}
        >
          <Text style={{ color: palette.muted, fontSize: 15 }}>
            {`${reports.length} ${reports.length === 1 ? "report" : "reports"}`}
          </Text>
          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
            style={typography.display}
          >
            {renderMoney(totalCents)}
          </Text>
          <Text
            style={{ color: palette.muted, fontSize: 15, textAlign: "center" }}
          >
            {renderMoney(reimbursedCents)} reimbursed ·{" "}
            {renderMoney(pendingCents)} pending
          </Text>
        </Card>

        <View
          style={{
            flexDirection: "row",
            alignItems: "center",
            minHeight: 44,
            backgroundColor: fillColor(isDark),
            borderRadius: radii.md,
            borderCurve: "continuous",
            paddingHorizontal: 12,
            paddingVertical: 8,
            gap: 8,
          }}
        >
          <Ionicons
            name="search"
            size={18}
            color={readableTextColor(palette.muted, isDark)}
          />
          <TextInput
            value={search}
            onChangeText={setSearch}
            placeholder="Search reports"
            placeholderTextColor={readableTextColor(palette.muted, isDark)}
            accessibilityLabel="Search reports"
            style={{
              flex: 1,
              color: themeColors.text,
              fontSize: 16,
              padding: 0,
            }}
            returnKeyType="search"
            clearButtonMode="while-editing"
          />
        </View>

        {filtered.length === 0 ? (
          <EmptyMessage
            icon="search"
            title="No matching reports"
            message="Try the report's name or the person who made it."
          />
        ) : (
          <ListSection>{filtered.map(renderReport)}</ListSection>
        )}
      </>
    );
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: themeColors.background }}
      contentInsetAdjustmentBehavior="automatic"
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled"
      refreshControl={
        <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
      }
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 16 + headerInset,
        paddingBottom: 40,
        gap: 20,
      }}
    >
      {renderContent()}
    </ScrollView>
  );
}
