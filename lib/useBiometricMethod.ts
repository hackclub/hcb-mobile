import * as LocalAuthentication from "expo-local-authentication";
import { useEffect, useState } from "react";
import { Platform } from "react-native";

export interface BiometricMethod {
  kind: "face" | "fingerprint" | "other";
  /** What this device calls it, or null when we can't be sure. */
  name: string | null;
}

const UNKNOWN: BiometricMethod = { kind: "other", name: null };

async function detectBiometricMethod(): Promise<BiometricMethod> {
  const { FACIAL_RECOGNITION, FINGERPRINT } =
    LocalAuthentication.AuthenticationType;
  const types = await LocalAuthentication.supportedAuthenticationTypesAsync();

  // Android reports every sensor the phone has, not the one that's set up, so
  // with more than one there's no telling which the system will ask for. iOS
  // reports nothing for methods this library doesn't know, like Optic ID.
  if (types.length !== 1) return UNKNOWN;

  const isIOS = Platform.OS === "ios";
  if (types[0] === FACIAL_RECOGNITION) {
    return { kind: "face", name: isIOS ? "Face ID" : "face unlock" };
  }
  if (types[0] === FINGERPRINT) {
    return { kind: "fingerprint", name: isIOS ? "Touch ID" : "fingerprint" };
  }
  return UNKNOWN;
}

/** The biometric method to name in the UI. Never assume it's Face ID. */
export function useBiometricMethod(): BiometricMethod {
  const [method, setMethod] = useState(UNKNOWN);

  useEffect(() => {
    detectBiometricMethod()
      .then(setMethod)
      .catch(() => {
        // Keep the generic wording
      });
  }, []);

  return method;
}
