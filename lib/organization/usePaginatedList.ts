import { useMemo } from "react";
import { useSWRConfig } from "swr";
import useSWRInfinite from "swr/infinite";

import { PaginatedResponse } from "../types/HcbApiObject";

const PAGE_SIZE = 35;

/**
 * Loads a cursor-paginated v4 list a page at a time. `path` has the endpoint and
 * its filters, e.g. `payments?organization_id=org_123`. Null loads nothing.
 */
export default function usePaginatedList<T extends { id: string }>(
  path: string | null,
) {
  const { fetcher } = useSWRConfig();

  const getKey = (index: number, previous?: PaginatedResponse<T> | null) => {
    if (!path || (previous && !previous.has_more)) return null;
    const url = `${path}&limit=${PAGE_SIZE}`;
    const cursor = previous?.data[previous.data.length - 1]?.id;
    return index > 0 && cursor ? `${url}&after=${cursor}` : url;
  };

  const { data, size, setSize, isLoading, error, mutate } = useSWRInfinite<
    PaginatedResponse<T>
  >(getKey, (url: string) => {
    if (!fetcher) throw new Error("Fetcher not available");
    return fetcher(url) as Promise<PaginatedResponse<T>>;
  });

  const items = useMemo(() => data?.flatMap((page) => page.data) ?? [], [data]);
  const isLoadingMore = !!data && size > data.length && !error;
  const hasMore = data?.[data.length - 1]?.has_more ?? false;

  return {
    items,
    // Undefined until the first page arrives, so "not loaded" isn't shown as 0.
    totalCount: data?.[0]?.total_count,
    isLoading,
    isLoadingMore,
    error,
    loadMore() {
      if (hasMore && !isLoadingMore) setSize(size + 1);
    },
    refresh: () => mutate(),
  };
}
