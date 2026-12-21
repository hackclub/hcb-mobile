import * as ImagePicker from "expo-image-picker";
import { Linking } from "react-native";

import { showAlert } from "@/lib/alertUtils";
import log from "@/lib/log";

/**
 * Asks for camera access, opens the camera, and returns the photo. Returns null
 * if the person cancels, access is off, or the camera can't open; the last two
 * are explained in an alert.
 *
 * Always use this instead of `launchCameraAsync`, which rejects when access
 * hasn't been granted. Once access is denied the system won't ask again, so the
 * alert links to Settings.
 */
export async function takePhoto(
  options: Pick<ImagePicker.ImagePickerOptions, "quality"> = {},
): Promise<ImagePicker.ImagePickerAsset | null> {
  try {
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      showAlert(
        "Camera access is off",
        "To take a photo, allow HCB to use your camera in Settings.",
        [
          { text: "Not Now", style: "cancel" },
          { text: "Open Settings", onPress: () => void Linking.openSettings() },
        ],
      );
      return null;
    }

    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ["images"],
      ...options,
    });
    return result.canceled ? null : (result.assets[0] ?? null);
  } catch (error) {
    log.exception(error, { context: "camera.takePhoto" });
    showAlert(
      "Couldn't open the camera",
      "Please try again, or choose a photo from your library instead.",
      [{ text: "OK" }],
    );
    return null;
  }
}
