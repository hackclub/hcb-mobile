import Checkbox from "expo-checkbox";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { Linking, Pressable, View } from "react-native";

import Button from "@/components/Button";
import CardDialog from "@/components/cards/modals/CardDialog";
import { Text } from "@/components/Text";
import { palette, radii } from "@/styles/theme";

const CONDUCT_URL = "https://hackclub.com/conduct";
const ISSUING_TERMS_URL =
  "https://stripe.com/legal/issuing/celtic-authorized-user-terms";

interface GrantTermsModalProps {
  visible: boolean;
  onClose: () => void;
  onAgree: () => void;
  organizationName: string;
  activating: boolean;
}

function TermRow({
  checked,
  onToggle,
  children,
}: {
  checked: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  const { colors: themeColors } = useTheme();

  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="checkbox"
      accessibilityState={{ checked }}
      style={{ flexDirection: "row", alignItems: "flex-start", gap: 12 }}
    >
      <Checkbox
        value={checked}
        onValueChange={onToggle}
        color={checked ? palette.blue : undefined}
        style={{ marginTop: 2, borderRadius: radii.sm }}
      />
      <Text
        style={{
          color: themeColors.text,
          fontSize: 14,
          lineHeight: 20,
          flex: 1,
        }}
      >
        {children}
      </Text>
    </Pressable>
  );
}

export default function GrantTermsModal({
  visible,
  onClose,
  onAgree,
  organizationName,
  activating,
}: GrantTermsModalProps) {
  const [purposeChecked, setPurposeChecked] = useState(false);
  const [conductChecked, setConductChecked] = useState(false);
  const [termsChecked, setTermsChecked] = useState(false);

  useEffect(() => {
    if (visible) {
      setPurposeChecked(false);
      setConductChecked(false);
      setTermsChecked(false);
    }
  }, [visible]);

  const allChecked = purposeChecked && conductChecked && termsChecked;

  const linkStyle = {
    fontSize: 14,
    color: palette.blue,
    textDecorationLine: "underline" as const,
  };

  return (
    <CardDialog
      visible={visible}
      onClose={onClose}
      title="Activate your grant card"
      message="Before you can start spending, you need to agree to the Card Issuing Terms and pledge to use the card responsibly."
    >
      <View style={{ gap: 16 }}>
        <TermRow
          checked={purposeChecked}
          onToggle={() => setPurposeChecked((c) => !c)}
        >
          I will only use this card for the intended purpose and adhere to the
          instructions provided by {organizationName}
        </TermRow>
        <TermRow
          checked={conductChecked}
          onToggle={() => setConductChecked((c) => !c)}
        >
          I will abide by the{" "}
          <Text style={linkStyle} onPress={() => Linking.openURL(CONDUCT_URL)}>
            Code of Conduct
          </Text>{" "}
          and understand that fraudulent activity will result in a ban
        </TermRow>
        <TermRow
          checked={termsChecked}
          onToggle={() => setTermsChecked((c) => !c)}
        >
          I agree to the{" "}
          <Text
            style={linkStyle}
            onPress={() => Linking.openURL(ISSUING_TERMS_URL)}
          >
            Card Issuing Terms
          </Text>
        </TermRow>
      </View>

      <View style={{ gap: 10 }}>
        <Button onPress={onAgree} loading={activating} disabled={!allChecked}>
          Start spending
        </Button>
        <Button variant="ghost" onPress={onClose} disabled={activating}>
          Cancel
        </Button>
      </View>
    </CardDialog>
  );
}
