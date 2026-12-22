import { useActionSheet } from "@expo/react-native-action-sheet";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Keyboard, ScrollView } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import KeyboardDoneBar from "@/components/KeyboardDoneBar";
import { FormField } from "@/components/organizations/transfer/TransferFormUI";
import PhotoSlot from "@/components/PhotoSlot";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import { takePhoto } from "@/lib/camera";
import useClient from "@/lib/client";
import { useIsDark } from "@/lib/useColorScheme";
import { screenPadding } from "@/styles/theme";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";

const AMOUNT_ACCESSORY_ID = "check-deposit-amount";

type CheckImage = { uri: string; fileName?: string; mimeType?: string } | null;

export default function NewCheckDepositPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const isDark = useIsDark();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { showActionSheetWithOptions } = useActionSheet();

  const [front, setFront] = useState<CheckImage>(null);
  const [back, setBack] = useState<CheckImage>(null);
  const [amount, setAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef<ScrollView>(null);
  const { bottom: bottomInset } = useSafeAreaInsets();

  // Amount is the only text field and Submit sits right below it, so bring both
  // above the keyboard.
  useEffect(() => {
    const subscription = Keyboard.addListener("keyboardDidShow", () =>
      scrollRef.current?.scrollToEnd({ animated: true }),
    );
    return () => subscription.remove();
  }, []);

  const pickImage = (onSelect: (img: CheckImage) => void) => {
    showActionSheetWithOptions(
      {
        options: ["Take photo", "Choose from library", "Cancel"],
        cancelButtonIndex: 2,
        userInterfaceStyle: isDark ? "dark" : "light",
      },
      async (index) => {
        if (index === 0) {
          const photo = await takePhoto({ quality: 0.85 });
          if (photo) {
            onSelect({
              uri: photo.uri,
              fileName: photo.fileName ?? "check.jpg",
              mimeType: photo.mimeType ?? "image/jpeg",
            });
          }
        } else if (index === 1) {
          const result = await ImagePicker.launchImageLibraryAsync({
            mediaTypes: ["images"],
            quality: 0.85,
          });
          if (!result.canceled) {
            const asset = result.assets[0];
            onSelect({
              uri: asset.uri,
              fileName: asset.fileName ?? "check.jpg",
              mimeType: asset.mimeType ?? "image/jpeg",
            });
          }
        }
      },
    );
  };

  const handleSubmit = async () => {
    if (!front) {
      showAlert("Missing image", "Please add the front of the check.");
      return;
    }
    if (!back) {
      showAlert("Missing image", "Please add the back of the check.");
      return;
    }
    const amountCents = parseAmountCents(amount);
    if (!amountCents) {
      showAlert("Invalid amount", AMOUNT_FORMAT_HINT);
      return;
    }

    setSubmitting(true);
    try {
      const [frontJpeg, backJpeg] = await Promise.all([
        manipulateAsync(front.uri, [], {
          compress: 0.85,
          format: SaveFormat.JPEG,
        }),
        manipulateAsync(back.uri, [], {
          compress: 0.85,
          format: SaveFormat.JPEG,
        }),
      ]);

      const body = new FormData();
      body.append("front", {
        uri: frontJpeg.uri,
        name: "front.jpeg",
        type: "image/jpeg",
      } as unknown as Blob);
      body.append("back", {
        uri: backJpeg.uri,
        name: "back.jpeg",
        type: "image/jpeg",
      } as unknown as Blob);
      body.append("amount_cents", String(amountCents));
      body.append("organization_id", id);

      const response = await hcb
        .post("check_deposits", { body })
        .json<{ id: string }>();

      mutate(`check_deposits?organization_id=${id}`);
      router.dismiss();
      router.push({
        pathname: "/(events)/[id]/check-deposits/[depositId]",
        params: { id, depositId: response.id },
      });
    } catch (err) {
      console.error("Check deposit submission failed", err);
      showAlert(
        "Submission failed",
        await parseApiError(err, "Please check your details and try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {/* Not a KeyboardAvoidingView: it measures from the top of this sheet
          rather than the screen, so it leaves too little room. */}
      <ScrollView
        ref={scrollRef}
        style={{ flex: 1 }}
        automaticallyAdjustKeyboardInsets
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 8,
          // scrollToEnd stops short by the safe area iOS adds on its own, which
          // would leave Submit partly behind the keyboard.
          paddingBottom: 24 + bottomInset,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <PhotoSlot
          label="Front of check"
          hint="From a US bank, made out to Hack Club or The Hack Foundation"
          uri={front?.uri}
          onPress={() => pickImage(setFront)}
        />
        <PhotoSlot
          label="Back of check"
          hint="You don't need to sign it"
          uri={back?.uri}
          onPress={() => pickImage(setBack)}
        />

        <FormField
          label="Amount on check"
          accessibilityLabel="Amount on check, in dollars"
          description="Exactly as it's written on the check"
          prefix="$"
          placeholder="0.00"
          value={amount}
          onChangeText={setAmount}
          keyboardType="decimal-pad"
          inputAccessoryViewID={AMOUNT_ACCESSORY_ID}
        />

        <Button loading={submitting} onPress={handleSubmit}>
          Submit deposit
        </Button>
      </ScrollView>
      <KeyboardDoneBar nativeID={AMOUNT_ACCESSORY_ID} />
    </>
  );
}
