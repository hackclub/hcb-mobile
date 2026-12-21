import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";

import { showAlert } from "@/lib/alertUtils";
import log from "@/lib/log";
import { toast } from "@/lib/toast";

export const SUPPORT_EMAIL = "hcb@hackclub.com";

/**
 * Starts an email to the HCB team. Opening the link fails on a phone with no
 * mail app, so offer the address to copy instead of doing nothing.
 */
export async function contactSupport() {
  try {
    await Linking.openURL(
      `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent("HCB Mobile support")}`,
    );
  } catch (error) {
    log.warn("Couldn't open a mail app for support", {
      reason: error instanceof Error ? error.message : String(error),
    });
    showAlert(
      "Email us for support",
      `We couldn't open a mail app on this device. You can reach us at ${SUPPORT_EMAIL}.`,
      [
        { text: "Close", style: "cancel" },
        { text: "Copy Address", onPress: copySupportEmail },
      ],
    );
  }
}

async function copySupportEmail() {
  try {
    await Clipboard.setStringAsync(SUPPORT_EMAIL);
    toast.success("Email address copied");
  } catch {
    toast.error("Couldn't copy the address", `Email us at ${SUPPORT_EMAIL}.`);
  }
}
