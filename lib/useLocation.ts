import * as Location from "expo-location";
import { useFocusEffect } from "expo-router/react-navigation";
import { useCallback, useState } from "react";
import { PermissionsAndroid, Platform } from "react-native";

async function requestLocationPermission(): Promise<boolean> {
  if (Platform.OS === "android") {
    const result = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.ACCESS_FINE_LOCATION,
      {
        title: "Location access",
        message: "HCB needs your location to accept Tap to Pay donations.",
        buttonPositive: "OK",
      },
    );
    return result === PermissionsAndroid.RESULTS.GRANTED;
  }

  const { status } = await Location.requestForegroundPermissionsAsync();
  return status === "granted";
}

/**
 * Asks for the location permission Stripe Terminal needs for Tap to Pay.
 *
 * This deliberately doesn't look up a position: Stripe does that itself, and a
 * lookup can fail (indoors, for example) even though permission was granted.
 * `accessDenied` is only true when the user or the OS actually said no.
 */
export function useLocation() {
  const [accessDenied, setAccessDenied] = useState(false);

  useFocusEffect(
    useCallback(() => {
      requestLocationPermission()
        .then((granted) => setAccessDenied(!granted))
        .catch((err) => {
          console.error("Location permission error", err, {
            context: { platform: Platform.OS },
          });
        });
    }, []),
  );

  return { accessDenied };
}
