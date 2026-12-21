import { Platform } from "react-native";

import type { ShareIntentFile } from "expo-share-intent";

/** A file on its way to `/share-intent`, from the share sheet or a picker. */
export interface SharedFile {
  uri: string;
  mimeType?: string;
  fileName?: string;
}

/**
 * The iOS share extension opens the app with `hcb://dataUrl=hcbShareKey#media`.
 * That URL only tells expo-share-intent to go and read the shared files; it is
 * not a place in the app.
 */
export function isShareExtensionUrl(url: string): boolean {
  return url.includes("dataUrl=hcbShareKey");
}

/** The types HCB takes as receipts, matching the in-app document picker. */
function isReceiptType(mimeType: string | null | undefined): boolean {
  // Some Android apps don't report a type. Let the server decide on those.
  if (!mimeType) return true;
  return mimeType.startsWith("image/") || mimeType === "application/pdf";
}

/**
 * On Android expo-share-intent builds `file://` URIs from raw paths, so a name
 * such as "Receipt #4.jpg" is cut off at the `#` when the URI is parsed. iOS
 * and `content://` URIs are already encoded.
 */
function toFileUri(path: string): string {
  if (Platform.OS !== "android" || !path.startsWith("file://")) return path;
  return `file://${path
    .slice("file://".length)
    .split("/")
    .map(encodeURIComponent)
    .join("/")}`;
}

export function toSharedFiles(
  files: ShareIntentFile[] | null | undefined,
): SharedFile[] {
  return (files ?? [])
    .filter((file) => file.path && isReceiptType(file.mimeType))
    .map((file) => ({
      uri: toFileUri(file.path),
      mimeType: file.mimeType || undefined,
      fileName: file.fileName || undefined,
    }));
}

/**
 * Serializes a value for a route param. `useLocalSearchParams` decodes params a
 * second time, which would corrupt any `%` in a file URI, so encode once extra.
 */
export function encodeJsonParam(value: unknown): string {
  return encodeURIComponent(JSON.stringify(value));
}
