import * as Notifications from "expo-notifications";
import { router } from "expo-router";
import { useContext, useEffect } from "react";

import AuthContext from "@/lib/auth/auth";

/**
 * Opens the receipt picker for a charge when its notification is tapped. Must be
 * rendered next to the navigator, so that a tap that launched the app waits for
 * biometrics and for there to be somewhere to go.
 */
export default function NotificationTapHandler() {
  const { tokenResponse } = useContext(AuthContext);
  const signedIn = !!tokenResponse?.accessToken;
  const response = Notifications.useLastNotificationResponse();

  useEffect(() => {
    const data = response?.notification.request.content.data;
    const transactionId = data?.transaction_id;
    if (
      !signedIn ||
      data?.type !== "missing_receipt" ||
      typeof transactionId !== "string"
    ) {
      return;
    }

    // Otherwise it would open again the next time this mounts
    Notifications.clearLastNotificationResponse();
    router.push({
      pathname: "/(events)/hcb/[transactionId]",
      params: {
        transactionId: transactionId.replace(/^txn_/, ""),
        attachReceipt: "true",
      },
    });
  }, [response, signedIn]);

  return null;
}
