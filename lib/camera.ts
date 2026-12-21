import * as ImagePicker from "expo-image-picker";
import { Linking } from "react-native";

import { showAlert } from "@/lib/alertUtils";
import log from "@/lib/log";

/**
 * Asks for camera access, opens the camera, and returns the photo. Returns null
 * if the person cancels, says no to camera access, or the camera can't open.
 *
 * Always use this instead of `launchCameraAsync`, which rejects when access
 * hasn't been granted.
 *
 * The system prompt comes up every time the phone allows it. iOS only ever shows
 * it once, and Android stops after repeated refusals. After that, Settings is
 * the only way to grant access, so we ask with our own prompt that opens it.
 */
export async function takePhoto(
  options: Pick<ImagePicker.ImagePickerOptions, "quality"> = {},
): Promise<ImagePicker.ImagePickerAsset | null> {
  try {
    const { canAskAgain } = await ImagePicker.getCameraPermissionsAsync();
    const { granted } = await ImagePicker.requestCameraPermissionsAsync();
    if (!granted) {
      // They just said no to the system prompt, so don't follow it with ours.
      if (canAskAgain) return null;

      showAlert(
        "Allow HCB to use your camera?",
        "Turn on Camera in Settings to take a photo.",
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
