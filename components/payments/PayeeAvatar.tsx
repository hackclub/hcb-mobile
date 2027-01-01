import { View } from "react-native";

import { Text } from "@/components/Text";
import { Payee } from "@/lib/types/Payment";
import { userColor, userInitials } from "@/lib/userUtils";

export default function PayeeAvatar({
  payee,
  size = 40,
}: {
  payee: Payee;
  size?: number;
}) {
  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        // Only the ID's characters are used, whatever its prefix.
        backgroundColor: userColor(payee.id as unknown as `usr_${string}`),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        maxFontSizeMultiplier={1}
        style={{ color: "white", fontSize: size * 0.4, fontWeight: "600" }}
      >
        {userInitials(payee.name.trim()).toUpperCase()}
      </Text>
    </View>
  );
}
