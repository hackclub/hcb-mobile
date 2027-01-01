import * as DocumentPicker from "expo-document-picker";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { useState } from "react";

import { showAlert } from "@/lib/alertUtils";
import { takePhoto } from "@/lib/camera";
import { PaymentFile } from "@/lib/payments";
import { useOptionPicker } from "@/lib/useOptionPicker";

type PickedFile = { uri: string; name?: string | null; mimeType?: string };

/** Photos become smaller JPEGs. PDFs go up as they are. */
async function prepareFile(file: PickedFile): Promise<PaymentFile> {
  const isPdf =
    file.mimeType === "application/pdf" || /\.pdf$/i.test(file.name ?? "");
  if (isPdf) {
    return {
      uri: file.uri,
      name: file.name ?? "receipt.pdf",
      type: "application/pdf",
    };
  }
  const { uri } = await manipulateAsync(file.uri, [], {
    compress: 0.85,
    format: SaveFormat.JPEG,
  });
  const baseName = (file.name ?? "receipt").replace(/\.[^.]+$/, "");
  return { uri, name: `${baseName}.jpg`, type: "image/jpeg" };
}

/** The receipts and invoices attached to a payment that hasn't been sent. */
export function usePaymentFiles() {
  const pickOption = useOptionPicker();
  const [files, setFiles] = useState<PaymentFile[]>([]);

  const add = async (picked: PickedFile[]) => {
    try {
      const prepared = await Promise.all(picked.map(prepareFile));
      setFiles((current) => [
        ...current,
        ...prepared.filter(
          ({ uri }) => !current.some((file) => file.uri === uri),
        ),
      ]);
    } catch (error) {
      console.error("Couldn't read a file for a payment", error);
      showAlert(
        "Couldn't attach that file",
        "Please choose a photo or a PDF and try again.",
      );
    }
  };

  const pick = () =>
    pickOption(["Camera", "Photo Library", "Document"], async (index) => {
      if (index === 0) {
        const photo = await takePhoto({ quality: 1 });
        if (photo) await add([{ ...photo, name: photo.fileName }]);
      } else if (index === 1) {
        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ["images"],
          quality: 1,
          allowsMultipleSelection: true,
          selectionLimit: 10,
        });
        if (!result.canceled)
          await add(
            result.assets.map((asset) => ({ ...asset, name: asset.fileName })),
          );
      } else {
        const result = await DocumentPicker.getDocumentAsync({
          type: ["application/pdf", "image/*"],
          copyToCacheDirectory: true,
          multiple: true,
        });
        if (!result.canceled) await add(result.assets);
      }
    });

  const remove = (uri: string) =>
    setFiles((current) => current.filter((file) => file.uri !== uri));

  return { files, pick, remove };
}
