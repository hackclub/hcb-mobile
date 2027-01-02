import { Image } from "expo-image";
import { useState } from "react";
import { PixelRatio, View } from "react-native";

import { Text } from "@/components/Text";
import { Payee } from "@/lib/types/Payment";
import { useGravatar } from "@/lib/useGravatar";
import { userColor, userInitials } from "@/lib/userUtils";

/** The recipient's Gravatar, or their initials when they don't have one. */
export default function PayeeAvatar({
  payee,
  size = 40,
}: {
  payee: Payee;
  size?: number;
}) {
  const gravatar = useGravatar(payee.email, size * PixelRatio.get());
  const [loaded, setLoaded] = useState<string | null>(null);
  const showsPicture = gravatar !== null && loaded === gravatar;

  return (
    <View
      accessible={false}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        overflow: "hidden",
        backgroundColor: showsPicture
          ? "transparent"
          : // Only the ID's characters are used, whatever its prefix.
            userColor(payee.id as unknown as `usr_${string}`),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      {showsPicture ? null : (
        <Text
          maxFontSizeMultiplier={1}
          style={{ color: "white", fontSize: size * 0.4, fontWeight: "600" }}
        >
          {userInitials(payee.name.trim()).toUpperCase()}
        </Text>
      )}
      {gravatar ? (
        <Image
          // Without this, the last recipient's picture stays when the next one
          // doesn't have any.
          key={gravatar}
          source={gravatar}
          cachePolicy="disk"
          accessible={false}
          onLoad={() => setLoaded(gravatar)}
          style={{ position: "absolute", width: size, height: size }}
        />
      ) : null}
    </View>
  );
}
