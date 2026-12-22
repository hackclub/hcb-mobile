import { useActionSheet } from "@expo/react-native-action-sheet";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { useState } from "react";
import {
  Alert,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import {
  FormField,
  FormSection,
  SelectField,
} from "@/components/organizations/transfer/TransferFormUI";
import PhotoSlot from "@/components/PhotoSlot";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import { takePhoto } from "@/lib/camera";
import useClient from "@/lib/client";
import {
  EXPENSE_CATEGORIES,
  ExpenseCategory,
  reimbursementReportsKey,
} from "@/lib/types/Reimbursement";
import { useIsDark } from "@/lib/useColorScheme";
import { screenPadding } from "@/styles/theme";
import { AMOUNT_FORMAT_HINT, parseAmountCents } from "@/utils/amount";

type ReceiptImage = {
  uri: string;
  fileName?: string;
  mimeType?: string;
} | null;

export default function NewExpensePage() {
  const { id, reportId } = useLocalSearchParams<{
    id: string;
    reportId: string;
  }>();
  const { bottom: bottomInset } = useSafeAreaInsets();
  const isDark = useIsDark();
  const hcb = useClient();
  const { mutate } = useSWRConfig();
  const { showActionSheetWithOptions } = useActionSheet();

  const [memo, setMemo] = useState("");
  const [amount, setAmount] = useState("");
  const [category, setCategory] = useState<ExpenseCategory | null>(null);
  const [description, setDescription] = useState("");
  const [receipt, setReceipt] = useState<ReceiptImage>(null);
  const [submitting, setSubmitting] = useState(false);

  const pickReceipt = () => {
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
            setReceipt({
              uri: photo.uri,
              fileName: photo.fileName ?? "receipt.jpg",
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
            setReceipt({
              uri: asset.uri,
              fileName: asset.fileName ?? "receipt.jpg",
              mimeType: asset.mimeType ?? "image/jpeg",
            });
          }
        }
      },
    );
  };

  const pickCategory = () => {
    const options = [...EXPENSE_CATEGORIES, "Cancel"];
    showActionSheetWithOptions(
      {
        options,
        cancelButtonIndex: options.length - 1,
        userInterfaceStyle: isDark ? "dark" : "light",
        title: "Category",
      },
      (index) => {
        if (index !== undefined && index < EXPENSE_CATEGORIES.length) {
          setCategory(EXPENSE_CATEGORIES[index]);
        }
      },
    );
  };

  const handleSubmit = async () => {
    if (!memo.trim()) {
      showAlert("Memo required", "Please say what this expense was for.");
      return;
    }
    const amountCents = parseAmountCents(amount);
    if (!amountCents) {
      showAlert("Invalid amount", AMOUNT_FORMAT_HINT);
      return;
    }

    setSubmitting(true);
    try {
      const body = new FormData();
      body.append("reimbursement_expense[memo]", memo.trim());
      body.append("reimbursement_expense[value]", String(amountCents / 100));
      if (category) {
        body.append("reimbursement_expense[category]", category);
      }
      if (description.trim()) {
        body.append("reimbursement_expense[description]", description.trim());
      }

      if (receipt) {
        const compressed = await manipulateAsync(receipt.uri, [], {
          compress: 0.85,
          format: SaveFormat.JPEG,
        });
        body.append("receipt", {
          uri: compressed.uri,
          name: "receipt.jpeg",
          type: "image/jpeg",
        } as unknown as Blob);
      }

      await hcb.post(`reimbursement_expenses`, { body }).json();

      await mutate(`reimbursement_expenses?report_id=${reportId}`);
      await mutate(`reimbursement_reports/${reportId}`);
      await mutate(reimbursementReportsKey(id));

      router.back();
    } catch (err) {
      Alert.alert(
        "Couldn't add the expense",
        await parseApiError(err, "Please check your details and try again."),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 8,
          paddingBottom: 24 + bottomInset,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <PhotoSlot
          label="Receipt"
          hint="You need one before you can submit the report"
          uri={receipt?.uri}
          onPress={pickReceipt}
        />

        <FormSection>
          <FormField
            label="Memo"
            accessibilityLabel="Memo"
            value={memo}
            onChangeText={setMemo}
            placeholder="Train tickets"
            returnKeyType="next"
          />
          <FormField
            label="Amount"
            accessibilityLabel="Amount, in dollars"
            prefix="$"
            value={amount}
            onChangeText={setAmount}
            placeholder="0.00"
            keyboardType="decimal-pad"
          />
          <SelectField
            label="Category"
            value={category ?? undefined}
            placeholder="Optional"
            onPress={pickCategory}
          />
          <FormField
            label="Description"
            accessibilityLabel="Description"
            optional
            value={description}
            onChangeText={setDescription}
            placeholder="Anything a reviewer should know"
            multiline
            numberOfLines={3}
            style={{ minHeight: 64, textAlignVertical: "top" }}
          />
        </FormSection>

        <Button variant="green" loading={submitting} onPress={handleSubmit}>
          Add expense
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
