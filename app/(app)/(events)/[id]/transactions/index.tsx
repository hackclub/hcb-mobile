import { FlashList } from "@shopify/flash-list";
import { router, useLocalSearchParams } from "expo-router";
import {
  useFocusEffect,
  useHeaderHeight,
  useTheme,
} from "expo-router/react-navigation";
import chunk from "lodash/chunk";
import groupBy from "lodash/groupBy";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ActivityIndicator, Keyboard, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import AccessDenied from "@/components/organizations/AccessDenied";
import { EmptyState } from "@/components/organizations/EmptyState";
import Header from "@/components/organizations/Header";
import { LoadingSkeleton } from "@/components/organizations/LoadingSkeleton";
import OfflineNoData from "@/components/organizations/OfflineNoData";
import PlaygroundBanner from "@/components/organizations/PlaygroundBanner";
import TransactionFilterBar from "@/components/organizations/TransactionFilterBar";
import TransactionWrapper from "@/components/organizations/TransactionWrapper";
import SectionTitle from "@/components/ui/SectionTitle";
import TablePiece from "@/components/ui/TablePiece";
import { filterCallbackStore } from "@/lib/filterCallbackStore";
import useTransactions, {
  TransactionFilters,
} from "@/lib/organization/useTransactions";
import Organization, { OrganizationExpanded } from "@/lib/types/Organization";
import Tag from "@/lib/types/Tag";
import ITransaction, { TransactionWithoutId } from "@/lib/types/Transaction";
import User from "@/lib/types/User";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOffline } from "@/lib/useOffline";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { renderMonth } from "@/utils/format";
import { addPendingFeeToTransactions } from "@/utils/org";
import { hasActiveFilters } from "@/utils/transactionFilters";

// Rows per list item. A month can hold hundreds of transactions, so its table is
// drawn in pieces that the list can recycle.
const ROWS_PER_ITEM = 10;

// FlashList item types
type ListItemType =
  | { type: "header"; title: string; key: string }
  | {
      type: "rows";
      key: string;
      transactions: TransactionWithoutId[];
      isFirst: boolean;
      isLast: boolean;
    };

export default function Page() {
  const params = useLocalSearchParams<{ id: string; fallbackData?: string }>();
  const { isOnline } = useOffline();

  const {
    data: organization,
    error: organizationError,
    isLoading: organizationLoading,
    mutate: mutateOrganization,
  } = useOfflineSWR<Organization | OrganizationExpanded>(
    `organizations/${params.id}`,
    {
      fallbackData: params.fallbackData
        ? (JSON.parse(params.fallbackData) as
            | Organization
            | OrganizationExpanded)
        : undefined,
      onError: (err) => {
        console.error("Error fetching organization:", err, {
          context: { orgId: params.id, isOnline },
        });
      },
    },
  );

  const { data: user, isLoading: userLoading } = useOfflineSWR<User>("user");
  const { data: tags } = useOfflineSWR<Tag[]>(
    `tags?organization_id=${params.id}`,
  );

  const [filters, setFilters] = useState<TransactionFilters>({});
  const isFiltered = hasActiveFilters(filters);

  const openFilters = useCallback(() => {
    Keyboard.dismiss();
    // Search is edited on this screen, so the sheet's result must not undo it.
    filterCallbackStore.register((next) =>
      setFilters((f) => ({ ...next, search: f.search })),
    );
    router.push({
      pathname: "/(app)/(events)/[id]/transactions/filter",
      params: { id: params.id, filters: JSON.stringify(filters) },
    });
  }, [filters, params.id]);

  const playgroundMode = useMemo(
    () => organization?.playground_mode,
    [organization],
  );
  const isAccessDenied = useMemo(
    () => organizationError?.toString().includes("403"),
    [organizationError],
  );

  const {
    transactions: _transactions,
    isLoadingMore,
    loadMore,
    isLoading,
    error: transactionsError,
    mutate: resetTransactions,
    revalidate: revalidateTransactions,
  } = useTransactions(params.id, "organizations", filters);
  const { mutate } = useSWRConfig();
  const [refreshing, setRefreshing] = useState(false);
  const isRefreshingRef = useRef(false);
  const endReachedWhileRefreshingRef = useRef(false);
  const loadMoreRef = useRef(loadMore);
  loadMoreRef.current = loadMore;

  useEffect(() => {
    if (organizationError?.toString().includes("401")) {
      mutateOrganization();
    }
  }, [organizationError, mutateOrganization]);

  const { bottom: tabBarSize } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const headerHeight = useHeaderHeight();
  const { colors: themeColors } = useTheme();

  const transactions = useMemo(
    // The pending fee is added by the app, so it can't be matched to filters.
    () =>
      isFiltered
        ? _transactions
        : addPendingFeeToTransactions(_transactions, organization),
    [_transactions, organization, isFiltered],
  );

  // Pending first, then one table per month. Each row has its own date.
  const listData = useMemo(
    () =>
      Object.entries({
        // Listed first so that it stays on top, even under a newer charge that
        // has already settled.
        Pending: transactions.filter((t) => t.pending),
        ...groupBy(
          transactions.filter((t) => !t.pending),
          (t) => renderMonth(t.date),
        ),
      }).flatMap(([title, rows]): ListItemType[] => {
        if (rows.length === 0) return [];
        const pieces = chunk(rows, ROWS_PER_ITEM);
        return [
          { type: "header", title, key: `header-${title}` },
          ...pieces.map((piece, index) => ({
            type: "rows" as const,
            key: `rows-${title}-${index}`,
            transactions: piece,
            isFirst: index === 0,
            isLast: index === pieces.length - 1,
          })),
        ];
      }),
    [transactions],
  );

  const onRefresh = useCallback(
    async (showRefreshIndicator = true) => {
      if (!isOnline || isRefreshingRef.current || isAccessDenied) return;

      isRefreshingRef.current = true;
      if (showRefreshIndicator) {
        setRefreshing(true);
      }
      try {
        await mutate(
          (key) =>
            typeof key === "string" &&
            key.startsWith(`organizations/${params.id}/transactions`),
        );
        // Pulling to refresh starts over from the first page. A refresh on focus
        // must keep the loaded pages, or going back from a transaction would
        // lose the user's place in the list.
        await (showRefreshIndicator
          ? resetTransactions()
          : revalidateTransactions());
        await mutateOrganization();
      } catch (err) {
        const e = err as Error | undefined;
        if (e?.name !== "AbortError" && e?.name !== "NetworkError") {
          console.error("Error refreshing organization data:", err);
        }
      } finally {
        isRefreshingRef.current = false;
        if (endReachedWhileRefreshingRef.current) {
          endReachedWhileRefreshingRef.current = false;
          loadMoreRef.current();
        }
        if (showRefreshIndicator) {
          setRefreshing(false);
        }
      }
    },
    [
      isOnline,
      params.id,
      mutate,
      resetTransactions,
      revalidateTransactions,
      mutateOrganization,
      isAccessDenied,
    ],
  );

  // Keep the latest values in refs so the focus effect only re-runs when the
  // screen gains focus, not on every render. Previously its deps changed on
  // each render, re-triggering a refresh (setSize(1) + refetch) in a loop that
  // crashed FlashList with "Maximum update depth exceeded".
  const onRefreshRef = useRef(onRefresh);
  onRefreshRef.current = onRefresh;
  const focusStateRef = useRef({ isLoading, isAccessDenied });
  focusStateRef.current = { isLoading, isAccessDenied };

  useFocusEffect(
    useCallback(() => {
      const { isLoading: loading, isAccessDenied: denied } =
        focusStateRef.current;
      if (!loading && !isRefreshingRef.current && !denied) {
        onRefreshRef.current(false);
      }
      // A search field left focused is scrolled back into view on return, which
      // loses the user's place in the list.
      return () => Keyboard.dismiss();
    }, []),
  );

  // Don't paginate while a refresh is running; otherwise loadMore (setSize + 1)
  // and a reset to page 1 (setSize(1)) fight each other. FlashList won't report
  // the same end twice, so load the next page once the refresh is done.
  const onEndReached = useCallback(() => {
    if (isRefreshingRef.current) {
      endReachedWhileRefreshingRef.current = true;
      return;
    }
    loadMore();
  }, [loadMore]);

  const renderListFooter = useCallback(() => {
    if (isLoadingMore && !isLoading && !playgroundMode) {
      return (
        <View style={{ padding: 20, alignItems: "center" }}>
          <ActivityIndicator size="small" color={themeColors.primary} />
        </View>
      );
    }
    return null;
  }, [isLoadingMore, isLoading, playgroundMode, themeColors.primary]);

  // An element, not a component: FlashList would remount a component whenever it
  // changed, which would close the keyboard while searching.
  const listHeader = useMemo(() => {
    if (!organization) return null;

    return (
      <View style={{ paddingTop: 20 }}>
        {playgroundMode && (
          <View style={{ paddingHorizontal: 20, marginBottom: 12 }}>
            <PlaygroundBanner />
          </View>
        )}
        <View style={{ paddingHorizontal: 20 }}>
          <Header organization={organization} showChart={false} />
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
          <TransactionFilterBar
            filters={filters}
            setFilters={setFilters}
            tags={tags}
            onOpenFilters={openFilters}
          />
        </View>

        <View style={{ paddingHorizontal: 20, paddingTop: 8 }}>
          {isLoading && <LoadingSkeleton />}
          {!isLoading && listData.length === 0 && (
            <EmptyState
              isOnline={isOnline}
              {...(isFiltered &&
                (transactionsError
                  ? {
                      title: "Couldn't search",
                      message: "Something went wrong. Pull down to try again.",
                    }
                  : {
                      title: "No matches",
                      message: "Try changing your search or filters.",
                    }))}
            />
          )}
        </View>
      </View>
    );
  }, [
    playgroundMode,
    organization,
    isLoading,
    listData.length,
    isOnline,
    filters,
    isFiltered,
    tags,
    openFilters,
    transactionsError,
  ]);

  const renderItem = useCallback(
    ({ item }: { item: ListItemType }) => {
      if (item.type === "header") {
        return (
          <SectionTitle small style={{ paddingHorizontal: 20, marginTop: 20 }}>
            {item.title}
          </SectionTitle>
        );
      }

      return (
        <TablePiece isFirst={item.isFirst} isLast={item.isLast}>
          {item.transactions.map((transaction, index) => (
            <TransactionWrapper
              key={(transaction as ITransaction).id || index}
              item={transaction as ITransaction}
              user={user}
              organization={organization}
              orgId={params.id as `org_${string}`}
              isFirst={item.isFirst && index === 0}
              startsPiece={index === 0}
            />
          ))}
        </TablePiece>
      );
    },
    [user, organization, params.id],
  );

  const getItemType = useCallback((item: ListItemType) => item.type, []);

  // FlashList keeps the topmost row in place when the data changes, by key. Rows
  // of different filters get different keys, or changing the filters would scroll
  // to wherever that row ended up and hide the search field.
  const filterKey = JSON.stringify(filters);
  const keyExtractor = useCallback(
    (item: ListItemType) => `${filterKey}-${item.key}`,
    [filterKey],
  );

  if (organizationLoading || userLoading) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: themeColors.background,
          padding: 20,
          paddingTop: headerHeight + 20,
        }}
      >
        <LoadingSkeleton />
      </View>
    );
  }

  const isOfflineNoData = organizationError && !isOnline && !organization;

  if (isAccessDenied) {
    return <AccessDenied orgId={params.id} onGoBack={() => router.back()} />;
  }

  if (isOfflineNoData) {
    return (
      <OfflineNoData
        onRetry={() => {
          if (isOnline) {
            mutateOrganization();
          }
        }}
        onGoBack={() => router.back()}
      />
    );
  }

  return (
    <>
      {organization !== undefined ? (
        <FlashList
          data={listData}
          renderItem={renderItem}
          keyExtractor={keyExtractor}
          getItemType={getItemType}
          // stickyHeaderIndices disabled — transparent nav bar causes headers to stick behind it
          ListHeaderComponent={listHeader}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          ListFooterComponent={renderListFooter}
          onEndReached={onEndReached}
          onEndReachedThreshold={0.2}
          refreshing={refreshing}
          onRefresh={onRefresh}
          contentInsetAdjustmentBehavior="automatic"
          contentContainerStyle={{
            paddingTop: headerInset,
            paddingBottom: tabBarSize + 20,
          }}
          showsVerticalScrollIndicator={true}
          drawDistance={400}
        />
      ) : (
        <View style={{ flex: 1, padding: 20, paddingTop: headerHeight + 20 }}>
          <LoadingSkeleton />
        </View>
      )}
    </>
  );
}
