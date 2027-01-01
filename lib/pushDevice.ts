import * as SecureStore from "expo-secure-store";

import type { KyInstance } from "ky";

export const EXPO_PUSH_TOKEN_KEY = "expo_push_token";

const UNREGISTER_TIMEOUT_MS = 5000;

/** Tells HCB to send this user's notifications to this device. Safe to repeat. */
export async function registerPushDevice(
  hcb: KyInstance,
  expoPushToken: string,
): Promise<void> {
  await hcb.post("user/push_tokens", { json: { token: expoPushToken } });
}

/**
 * Stops HCB's notifications to this device. Runs during sign out, while the
 * access token still works. HCB stops by itself once the user has no logins
 * left, so this only matters when they're still signed in somewhere else.
 *
 * Uses `fetch` because the shared client would refresh the token, and could end
 * the session from inside a sign out.
 */
export async function unregisterPushDevice(accessToken: string): Promise<void> {
  const abort = new AbortController();
  const timeout = setTimeout(() => abort.abort(), UNREGISTER_TIMEOUT_MS);

  try {
    const expoPushToken = await SecureStore.getItemAsync(EXPO_PUSH_TOKEN_KEY, {
      keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
    });
    if (!expoPushToken) return;

    await fetch(
      `${process.env.EXPO_PUBLIC_API_BASE}/user/push_tokens?token=${encodeURIComponent(expoPushToken)}`,
      {
        method: "DELETE",
        headers: { Authorization: `Bearer ${accessToken}` },
        signal: abort.signal,
      },
    );
  } catch {
    // Never keep someone signed in because of this
  } finally {
    clearTimeout(timeout);
  }
}
