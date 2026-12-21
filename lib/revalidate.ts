import type { ScopedMutator } from "swr/_internal";

import cacheProvider from "@/lib/providers/cacheProvider";

const INFINITE_PREFIX = "$inf$";

/**
 * Refetches everything on screen whose key matches, paginated lists included.
 *
 * `mutate(predicate)` alone is not enough for lists built with `useSWRInfinite`:
 * SWR never passes their `$inf$…` keys to the predicate, so they have to be
 * revalidated by exact key. That in turn only refetches the first page unless
 * the later pages are missing from the cache, so those are dropped first.
 *
 * `mutate` must come from `useSWRConfig()`. The one exported by "swr" targets
 * SWR's default cache, which this app doesn't use, and silently does nothing.
 */
export async function revalidateMatching(
  mutate: ScopedMutator,
  matches: (key: string) => boolean,
): Promise<void> {
  await mutate(
    (key) => typeof key === "string" && key.includes("&after=") && matches(key),
    undefined,
    { revalidate: false },
  );

  const infiniteKeys = Array.from(cacheProvider.keys()).filter(
    (key) =>
      key.startsWith(INFINITE_PREFIX) &&
      matches(key.slice(INFINITE_PREFIX.length)),
  );

  await Promise.all([
    mutate((key) => typeof key === "string" && matches(key)),
    ...infiniteKeys.map((key) => mutate(key)),
  ]);
}
