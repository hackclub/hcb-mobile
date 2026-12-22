import {
  AddToWalletButton,
  GooglePayCardToken,
} from "@stripe/stripe-react-native";
import { Image } from "expo-image";
import { View } from "react-native";

import CardDialog from "./CardDialog";

import Button from "@/components/Button";
import { useIsDark } from "@/lib/useColorScheme";

interface WalletModalProps {
  visible: boolean;
  onClose: () => void;
  ableToAddToWallet: boolean;
  cardAddedToWallet: boolean;
  androidCardToken: GooglePayCardToken | null;
  ephemeralKey: {
    id: string;
    object: string;
    created: number;
    expires: number;
    livemode: boolean;
    secret: string;
    associated_objects: unknown[];
  } | null;
  walletCard: {
    cardholder?: { name?: string };
    wallets?: { primary_account_identifier?: string };
    last4?: string;
  } | null;
  user: { name?: string } | null;
  cardStatus: string | null;
  onComplete: (result: { error: unknown }) => void;
}

export default function WalletModal({
  visible,
  onClose,
  ableToAddToWallet,
  cardAddedToWallet,
  androidCardToken,
  ephemeralKey,
  walletCard,
  user,
  cardStatus,
  onComplete,
}: WalletModalProps) {
  const isDark = useIsDark();

  return (
    <CardDialog
      visible={visible}
      onClose={onClose}
      title="Add to Google Wallet"
      message="Pay with your phone, and find your card quickly."
    >
      {cardStatus === "CARD_ALREADY_EXISTS" && androidCardToken == null && (
        <View style={{ alignItems: "center" }}>
          <Image
            source={
              isDark
                ? require("../../../assets/gwallet-added-white.png")
                : require("../../../assets/gwallet-added-black.png")
            }
            style={{
              aspectRatio: 1449 / 326,
              width: "90%",
            }}
          />
        </View>
      )}
      {((ableToAddToWallet && !cardAddedToWallet) || androidCardToken) &&
        ephemeralKey &&
        walletCard && (
          <AddToWalletButton
            {...(androidCardToken ? { token: androidCardToken } : {})}
            androidAssetSource={require("../../../assets/google-wallet.png")}
            style={{
              alignSelf: "center",
              width: "70%",
              aspectRatio: 199 / 55,
            }}
            cardDetails={{
              name: walletCard?.cardholder?.name || user?.name || "",
              primaryAccountIdentifier:
                walletCard?.wallets?.primary_account_identifier || null,
              lastFour: walletCard?.last4,
              description: "HCB Card",
            }}
            ephemeralKey={ephemeralKey}
            onComplete={onComplete}
          />
        )}

      <Button variant="secondary" onPress={onClose}>
        Cancel
      </Button>
    </CardDialog>
  );
}
