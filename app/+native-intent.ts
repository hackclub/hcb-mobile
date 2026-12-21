import { isShareExtensionUrl } from "@/lib/shareIntent";

/**
 * Runs on every URL the system opens the app with, before Expo Router matches
 * it to a screen. Without this, the share extension's URL matches `/[id]` and
 * sharing a photo opens a broken page for an organization that doesn't exist.
 */
export function redirectSystemPath({
  path,
  initial,
}: {
  path: string;
  initial: boolean;
}): string | null {
  if (isShareExtensionUrl(path)) {
    // Start at home if the share launched the app, otherwise stay put. The
    // share sheet opens on top once the files have been read.
    return initial ? "/" : null;
  }
  return path;
}
