import * as DocumentPicker from "expo-document-picker";
import * as ImagePicker from "expo-image-picker";

import {
  ActionSheetAnchor,
  useAnchoredActionSheet,
} from "@/lib/useAnchoredActionSheet";
import { useIsDark } from "@/lib/useColorScheme";
import { useOffline } from "@/lib/useOffline";

export type SelectedFile = {
  uri: string;
  name: string;
  mimeType: string;
};

export function useCommentFileActionSheet() {
  const showActionSheet = useAnchoredActionSheet();
  const { withOfflineCheck } = useOffline();
  const isDark = useIsDark();

  const handleActionSheet = withOfflineCheck(
    (anchor: ActionSheetAnchor): Promise<SelectedFile | null> => {
      return new Promise((resolve) => {
        const options = ["Camera", "Photo Library", "Document", "Cancel"];
        const cancelButtonIndex = 3;

        showActionSheet(
          anchor,
          {
            options,
            cancelButtonIndex,
            userInterfaceStyle: isDark ? "dark" : "light",
            containerStyle: {
              backgroundColor: isDark ? "#252429" : "white",
            },
            textStyle: {
              color: isDark ? "white" : "black",
            },
          },
          async (buttonIndex) => {
            if (buttonIndex === 0) {
              await ImagePicker.requestCameraPermissionsAsync();
              const result = await ImagePicker.launchCameraAsync({
                mediaTypes: "images",
                quality: 1,
              });
              if (!result.canceled && result.assets.length > 0) {
                const asset = result.assets[0];
                resolve({
                  uri: asset.uri,
                  name: asset.fileName || `photo_${Date.now()}.jpg`,
                  mimeType: asset.mimeType || "image/jpeg",
                });
              } else {
                resolve(null);
              }
            } else if (buttonIndex === 1) {
              await ImagePicker.requestMediaLibraryPermissionsAsync();
              const result = await ImagePicker.launchImageLibraryAsync({
                quality: 1,
                allowsMultipleSelection: false,
              });
              if (!result.canceled && result.assets.length > 0) {
                const asset = result.assets[0];
                resolve({
                  uri: asset.uri,
                  name: asset.fileName || `image_${Date.now()}.jpg`,
                  mimeType: asset.mimeType || "image/jpeg",
                });
              } else {
                resolve(null);
              }
            } else if (buttonIndex === 2) {
              const result = await DocumentPicker.getDocumentAsync({
                type: "*/*",
                copyToCacheDirectory: true,
                multiple: false,
              });
              if (!result.canceled && result.assets.length > 0) {
                const asset = result.assets[0];
                resolve({
                  uri: asset.uri,
                  name: asset.name,
                  mimeType: asset.mimeType || "application/octet-stream",
                });
              } else {
                resolve(null);
              }
            } else {
              resolve(null);
            }
          },
        );
      });
    },
  );

  return {
    handleActionSheet,
  };
}
