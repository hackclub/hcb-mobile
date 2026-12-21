import log from "@/lib/log";

const reported = new Set<string>();

/**
 * Returns `value` if it is a list, and an empty list otherwise.
 *
 * SWR data is typed from what we expect, not from what arrived. An empty API
 * response reads as `""`, which gets past `?? []` and then crashes the screen on
 * `.filter`. Anything unexpected is logged once per `key` so it stays visible.
 */
export function asArray<T>(value: T[] | null | undefined, key: string): T[] {
  if (Array.isArray(value)) return value;

  if (value !== null && value !== undefined && !reported.has(key)) {
    reported.add(key);
    log.warn("Expected a list from the API", {
      "swr.key": key,
      "received.type": typeof value,
      "received.empty": (value as unknown) === "",
    });
  }
  return [];
}
