import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams, useNavigation } from "expo-router";
import { useFocusEffect, useTheme } from "expo-router/react-navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Share,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Badge from "@/components/Badge";
import Button from "@/components/Button";
import LoadFailed from "@/components/LoadFailed";
import { LoadingSkeleton } from "@/components/organizations/LoadingSkeleton";
import { Text } from "@/components/Text";
import EmptyMessage from "@/components/ui/EmptyMessage";
import FilterBar from "@/components/ui/FilterBar";
import { ListRow, ListSeparator } from "@/components/ui/List";
import SectionTitle from "@/components/ui/SectionTitle";
import Statset from "@/components/ui/Statset";
import TablePiece from "@/components/ui/TablePiece";
import useDonations, { DonationFilters } from "@/lib/organization/useDonations";
import {
  Donation,
  DonationStatus,
  donationVisibleStatus,
} from "@/lib/types/Donation";
import Organization from "@/lib/types/Organization";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useLargeText } from "@/lib/useLargeText";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { useStripeTerminalInit } from "@/lib/useStripeTerminalInit";
import { palette, screenPadding } from "@/styles/theme";
import { renderMoney, renderShortDate, statusColor } from "@/utils/format";
import { shareUrl } from "@/utils/shareUrl";

type StatusFilter = "all" | "deposited" | "refunded";

const STATUS_FILTERS: { key: StatusFilter; label: string }[] = [
  { key: "all", label: "All" },
  { key: "deposited", label: "Deposited" },
  { key: "refunded", label: "Refunded" },
];

const STATUS_LABELS: Record<DonationStatus, string> = {
  deposited: "Deposited",
  in_transit: "In transit",
  refunded: "Refunded",
  failed: "Failed",
};

type ListItem = { donation: Donation; isFirst: boolean; isLast: boolean };

function DonationRow({
  donation,
  isFirst,
  isLast,
  orgId,
}: ListItem & { orgId: string }) {
  const largeText = useLargeText();
  const status = donationVisibleStatus(donation);

  const amount = (
    <Text
      style={{
        fontVariant: ["tabular-nums"],
        ...(status === "failed" && { textDecorationLine: "line-through" }),
      }}
    >
      {renderMoney(donation.amount_cents)}
    </Text>
  );

  return (
    <TablePiece isFirst={isFirst} isLast={isLast}>
      {!isFirst && <ListSeparator inset={0} />}
      <ListRow
        title={
          <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}>
            <Text numberOfLines={largeText ? 3 : 1} style={{ flexShrink: 1 }}>
              {donation.donor?.name?.trim() || "Anonymous"}
            </Text>
            {donation.recurring && (
              <Ionicons
                name="repeat"
                size={16}
                color={palette.muted}
                accessibilityLabel="Recurring"
              />
            )}
          </View>
        }
        subtitle={
          <View
            style={{
              flexDirection: "row",
              flexWrap: "wrap",
              alignItems: "center",
              columnGap: 8,
              rowGap: 4,
            }}
          >
            <Badge color={statusColor(status)}>{STATUS_LABELS[status]}</Badge>
            <Text style={{ color: palette.muted, fontSize: 14 }}>
              {renderShortDate(donation.donated_at, { local: true })}
            </Text>
            {largeText && amount}
          </View>
        }
        trailing={largeText ? undefined : amount}
        onPress={() =>
          router.push({
            pathname: "/(events)/[id]/donations/[donationId]",
            params: {
              id: orgId,
              donationId: donation.id,
              donation: JSON.stringify(donation),
            },
          })
        }
      />
    </TablePiece>
  );
}

export default function DonationsPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const navigation = useNavigation();
  const { isOnline } = useOffline();
  const { bottom: tabBarSize } = useSafeAreaInsets();
  const headerInset = useHeaderInset();

  const [statusFilter, setStatusFilter] = useState<StatusFilter>("all");
  const filters: DonationFilters =
    statusFilter === "all" ? {} : { status: statusFilter };

  const { data: organization } = useOfflineSWR<Organization>(
    `organizations/${id}`,
  );

  const { supportsTapToPay } = useStripeTerminalInit({
    organizationId: organization?.id,
    enabled: !!(organization && !organization.playground_mode),
  });

  const {
    donations,
    stats,
    totalCount,
    isLoading,
    isLoadingMore,
    loadMore,
    mutate,
  } = useDonations(id, filters);

  const [refreshing, setRefreshing] = useState(false);
  const isRefreshingRef = useRef(false);

  // The total covers every donation whatever the filter, so keep showing it while
  // a newly picked filter loads.
  const [totalCents, setTotalCents] = useState(stats?.total_cents);
  if (stats && stats.total_cents !== totalCents) {
    setTotalCents(stats.total_cents);
  }

  const donationPageUrl = organization?.slug
    ? shareUrl.donations(organization.slug)
    : undefined;
  const canCollect =
    supportsTapToPay && (organization?.donation_page_available ?? false);

  const shareDonationPage = useCallback(async () => {
    if (!donationPageUrl) return;
    try {
      if (Platform.OS === "ios") {
        await Share.share({ url: donationPageUrl });
      } else {
        await Share.share({ message: donationPageUrl });
      }
    } catch (error) {
      console.error("Error sharing donation page:", error);
    }
  }, [donationPageUrl]);

  useEffect(() => {
    navigation.setOptions({
      title: "Donations",
      headerRight: () => (
        <View style={{ flexDirection: "row", alignItems: "center" }}>
          {donationPageUrl && (
            <Pressable
              onPress={shareDonationPage}
              style={({ pressed }) => ({
                padding: 8,
                opacity: pressed ? 0.6 : 1,
              })}
              accessibilityLabel="Share donation page"
              accessibilityRole="button"
            >
              <Ionicons
                name="share-outline"
                size={24}
                color={themeColors.text}
              />
            </Pressable>
          )}
          {canCollect && (
            <Pressable
              onPress={() =>
                router.push({
                  pathname: "/(events)/[id]/donations/new",
                  params: { id, orgSlug: organization?.slug },
                })
              }
              style={({ pressed }) => ({
                padding: 8,
                opacity: pressed ? 0.6 : 1,
              })}
              accessibilityLabel="Collect a donation"
              accessibilityRole="button"
            >
              <Ionicons name="add" size={26} color={themeColors.text} />
            </Pressable>
          )}
        </View>
      ),
    });
  }, [
    navigation,
    themeColors.text,
    donationPageUrl,
    shareDonationPage,
    canCollect,
    id,
    organization?.slug,
  ]);

  const onRefresh = useCallback(
    async (showIndicator = true) => {
      if (!isOnline || isRefreshingRef.current) return;
      isRefreshingRef.current = true;
      if (showIndicator) setRefreshing(true);
      try {
        await mutate();
      } catch (err) {
        const e = err as Error | undefined;
        if (e?.name !== "AbortError" && e?.name !== "NetworkError") {
          console.error("Error refreshing donations:", err);
        }
      } finally {
        isRefreshingRef.current = false;
        if (showIndicator) setRefreshing(false);
      }
    },
    [isOnline, mutate],
  );

  useFocusEffect(
    useCallback(() => {
      if (!isLoading && !isRefreshingRef.current) {
        onRefresh(false);
      }
    }, [onRefresh, isLoading]),
  );

  const listData: ListItem[] = useMemo(
    () =>
      donations.map((donation, index) => ({
        donation,
        isFirst: index === 0,
        isLast: index === donations.length - 1,
      })),
    [donations],
  );

  const failedToLoad = !isLoading && totalCount === undefined;
  const isFiltered = statusFilter !== "all";
  const hasNoDonations = totalCount === 0 && !isFiltered;

  const header = (
    <View
      style={{
        paddingHorizontal: screenPadding,
        paddingTop: 16,
        paddingBottom: 12,
        gap: 24,
      }}
    >
      {!hasNoDonations && totalCents !== undefined && (
        <Statset
          stats={[{ label: "Total raised", value: renderMoney(totalCents) }]}
        />
      )}
      {!hasNoDonations && !(failedToLoad && !isFiltered) && (
        <View>
          <SectionTitle
            trailing={
              totalCount !== undefined && (
                <Badge
                  style={{ alignSelf: "center" }}
                  accessibilityLabel={`${totalCount} ${totalCount === 1 ? "donation" : "donations"}`}
                >
                  {totalCount}
                </Badge>
              )
            }
            style={{ justifyContent: "flex-start" }}
          >
            Past donations
          </SectionTitle>
          <FilterBar
            options={STATUS_FILTERS}
            value={statusFilter}
            onChange={setStatusFilter}
          />
        </View>
      )}
    </View>
  );

  const renderNoRows = () => {
    if (isLoading) {
      return <LoadingSkeleton />;
    }
    if (failedToLoad) {
      return <LoadFailed what="your donations" onRetry={() => onRefresh()} />;
    }
    if (isFiltered) {
      return (
        <EmptyMessage
          icon="support"
          title={`No ${statusFilter} donations`}
          message="Pick another filter to see the rest of your donations."
        />
      );
    }
    return (
      <EmptyMessage
        icon="support"
        title="No donations yet"
        message="Donations to your organization will show up here."
      >
        {donationPageUrl && organization?.donation_page_available && (
          <Button onPress={shareDonationPage}>Share donation page</Button>
        )}
      </EmptyMessage>
    );
  };

  const footer =
    isLoadingMore && !isLoading ? (
      <ActivityIndicator size="small" style={{ padding: 20 }} />
    ) : null;

  return (
    <FlashList
      data={listData}
      renderItem={({ item }) => <DonationRow {...item} orgId={id} />}
      keyExtractor={(item) => item.donation.id}
      ListHeaderComponent={header}
      ListEmptyComponent={
        <View style={{ paddingHorizontal: screenPadding }}>
          {renderNoRows()}
        </View>
      }
      ListFooterComponent={footer}
      onEndReached={loadMore}
      onEndReachedThreshold={0.3}
      refreshing={refreshing}
      onRefresh={() => onRefresh(true)}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingTop: headerInset,
        paddingBottom: tabBarSize + 24,
      }}
      showsVerticalScrollIndicator
    />
  );
}
