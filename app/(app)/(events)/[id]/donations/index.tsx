import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { format } from "date-fns";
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
import Card from "@/components/ui/Card";
import EmptyMessage from "@/components/ui/EmptyMessage";
import FilterChips from "@/components/ui/FilterChips";
import { ListRow, ListSeparator } from "@/components/ui/List";
import useDonations, { DonationFilters } from "@/lib/organization/useDonations";
import {
  Donation,
  DonationStatus,
  donationVisibleStatus,
} from "@/lib/types/Donation";
import Organization from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useLargeText } from "@/lib/useLargeText";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { useStripeTerminalInit } from "@/lib/useStripeTerminalInit";
import {
  cardBorderColor,
  palette,
  radii,
  screenPadding,
  typography,
} from "@/styles/theme";
import { renderMoney, statusColor } from "@/utils/format";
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

function TotalCard({
  totalCents,
  caption,
}: {
  totalCents?: number;
  caption: string;
}) {
  return (
    <Card
      style={{
        alignItems: "center",
        gap: 2,
        paddingHorizontal: 16,
        paddingVertical: 20,
      }}
    >
      <Text style={{ color: palette.muted, fontSize: 15 }}>Total raised</Text>
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={0.5}
        style={typography.display}
      >
        {totalCents === undefined ? "—" : renderMoney(totalCents)}
      </Text>
      <Text style={{ color: palette.muted, fontSize: 15 }}>{caption}</Text>
    </Card>
  );
}

function DonationRow({
  donation,
  isFirst,
  isLast,
  orgId,
}: ListItem & { orgId: string }) {
  const { colors: themeColors } = useTheme();
  const isDark = useIsDark();
  const largeText = useLargeText();
  const status = donationVisibleStatus(donation);
  const deposited = status === "deposited";

  const amount = (
    <View style={{ alignItems: largeText ? "flex-start" : "flex-end", gap: 4 }}>
      <Text
        style={{
          color: deposited ? themeColors.text : palette.muted,
          fontWeight: "500",
          fontVariant: ["tabular-nums"],
          ...(status === "failed" && { textDecorationLine: "line-through" }),
        }}
      >
        {renderMoney(donation.amount_cents)}
      </Text>
      {!deposited && (
        <Badge
          color={statusColor(status)}
          style={{ alignSelf: largeText ? "flex-start" : "flex-end" }}
        >
          {STATUS_LABELS[status]}
        </Badge>
      )}
    </View>
  );
  const date = [
    format(new Date(donation.donated_at), "MMM d, yyyy"),
    donation.recurring && "Recurring",
  ]
    .filter(Boolean)
    .join(" · ");

  // One card drawn across many list items: the ends have the corners.
  return (
    <View
      style={{
        marginHorizontal: screenPadding,
        backgroundColor: themeColors.card,
        borderColor: cardBorderColor(isDark),
        borderCurve: "continuous",
        borderLeftWidth: 1,
        borderRightWidth: 1,
        borderTopWidth: isFirst ? 1 : 0,
        borderBottomWidth: isLast ? 1 : 0,
        borderTopLeftRadius: isFirst ? radii.lg : 0,
        borderTopRightRadius: isFirst ? radii.lg : 0,
        borderBottomLeftRadius: isLast ? radii.lg : 0,
        borderBottomRightRadius: isLast ? radii.lg : 0,
        overflow: "hidden",
      }}
    >
      {!isFirst && <ListSeparator />}
      <ListRow
        title={
          <Text numberOfLines={largeText ? 3 : 1}>
            {donation.donor?.name?.trim() || "Anonymous"}
          </Text>
        }
        subtitle={
          largeText ? (
            <>
              <Text style={{ color: palette.muted, fontSize: 14 }}>{date}</Text>
              {amount}
            </>
          ) : (
            date
          )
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
    </View>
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

  const countCaption = () => {
    if (totalCount === undefined) {
      return isLoading ? "Loading donations…" : "Donations unavailable";
    }
    const noun = totalCount === 1 ? "donation" : "donations";
    return isFiltered
      ? `Showing ${totalCount} ${statusFilter} ${noun}`
      : `${totalCount} ${noun}`;
  };

  const header = (
    <View
      style={{
        paddingHorizontal: screenPadding,
        paddingTop: 16,
        paddingBottom: 20,
        gap: 20,
      }}
    >
      {!hasNoDonations && !(failedToLoad && totalCents === undefined) && (
        <TotalCard totalCents={totalCents} caption={countCaption()} />
      )}
      {!hasNoDonations && !(failedToLoad && !isFiltered) && (
        <FilterChips
          options={STATUS_FILTERS}
          value={statusFilter}
          onChange={setStatusFilter}
        />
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
