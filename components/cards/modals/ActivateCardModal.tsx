import { View } from "react-native";

import CardDialog from "./CardDialog";

import Button from "@/components/Button";
import { FormField } from "@/components/organizations/transfer/TransferFormUI";

interface ActivateCardModalProps {
  visible: boolean;
  onClose: () => void;
  onActivate: () => void;
  last4: string;
  setLast4: (value: string) => void;
  activating: boolean;
}

export default function ActivateCardModal({
  visible,
  onClose,
  onActivate,
  last4,
  setLast4,
  activating,
}: ActivateCardModalProps) {
  return (
    <CardDialog
      visible={visible}
      onClose={onClose}
      title="Activate your card"
      message="Enter the last 4 digits printed on the card to start using it."
    >
      <FormField
        label="Last 4 digits"
        accessibilityLabel="Last 4 digits"
        style={{ fontFamily: "JetBrainsMono-Regular" }}
        placeholder="0000"
        keyboardType="number-pad"
        maxLength={4}
        value={last4}
        onChangeText={setLast4}
        autoFocus
      />
      <View style={{ gap: 10 }}>
        <Button onPress={onActivate} loading={activating}>
          Activate card
        </Button>
        <Button variant="ghost" onPress={onClose}>
          Cancel
        </Button>
      </View>
    </CardDialog>
  );
}
