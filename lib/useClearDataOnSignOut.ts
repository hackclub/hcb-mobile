import { useEffect } from "react";
import { useSWRConfig } from "swr";

import { forgetPreloads } from "@/lib/preloadData";
import cacheProvider from "@/lib/providers/cacheProvider";

/**
 * Erases saved API data (balances, transactions, cards) whenever there is no
 * session. Driven by auth state instead of the Sign Out button so it also covers
 * forced logouts, a failed biometric check, and data an older version left
 * behind for someone who is already signed out.
 */
export function useClearDataOnSignOut(isAuthReady: boolean, hasToken: boolean) {
  const { mutate } = useSWRConfig();

  useEffect(() => {
    if (!isAuthReady) return;

    if (hasToken) {
      // SWR remembers recent requests separately from the cache. Forget them, or
      // signing back in within a few seconds reuses a request whose result was
      // dropped and the screen never loads. Nothing using these keys is mounted
      // yet, so this doesn't fetch.
      cacheProvider.resume().forEach((key) => mutate(key));
    } else {
      cacheProvider.wipe();
      forgetPreloads();
    }
  }, [isAuthReady, hasToken, mutate]);
}
