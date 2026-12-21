import { mutate, preload } from "swr";

const preloadedKeys = new Set<string>();

/**
 * SWR's `preload`, remembering which keys were requested. SWR holds each
 * preloaded response, outside the app's cache, until a screen first asks for it.
 * Without `forgetPreloads` that can be after a different person has signed in.
 */
export function preloadData(key: string, fetcher: (key: string) => unknown) {
  preloadedKeys.add(key);
  // A preload can fail before any screen uses it. Drop the failed response, so
  // the screen makes its own request and reports its own error.
  Promise.resolve(preload(key, fetcher)).catch(() => mutate(key));
}

/** Drop preloaded responses that no screen has used yet. */
export function forgetPreloads() {
  // Deliberately the global `mutate`: `preload` keeps its responses with SWR's
  // default cache, not the app's.
  preloadedKeys.forEach((key) => mutate(key));
  preloadedKeys.clear();
}
