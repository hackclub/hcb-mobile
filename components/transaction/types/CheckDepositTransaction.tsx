import { Image } from "expo-image";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import { Platform, Pressable, View } from "react-native";
import ImageView from "react-native-image-viewing";

import { TransactionViewProps } from "./TransactionViewProps";

import Badge from "@/components/Badge";
import TransactionDetails, {
  descriptionDetail,
} from "@/components/transaction/TransactionDetails";
import TransactionTitle, {
  Muted,
} from "@/components/transaction/TransactionTitle";
import UserMention from "@/components/UserMention";
import { TransactionCheckDeposit } from "@/lib/types/Transaction";
import { renderMoney, statusColor } from "@/utils/format";

export default function CheckDepositTransaction(
  props: TransactionViewProps<TransactionCheckDeposit>,
) {
  const { colors: themeColors } = useTheme();
  const [viewerIndex, setViewerIndex] = useState<number | null>(null);

  const { front_url, back_url } = props.transaction.check_deposit;
  const images = [
    { side: "front", uri: front_url },
    { side: "back", uri: back_url },
  ].filter(({ uri }) => uri);

  return (
    <View>
      <TransactionTitle
        badge={
          <Badge color={statusColor(props.transaction.check_deposit.status)}>
            {props.transaction.check_deposit.status}
          </Badge>
        }
      >
        Check deposit <Muted>of</Muted>{" "}
        {renderMoney(props.transaction.amount_cents)}
      </TransactionTitle>

      <View style={{ flex: 1 }}>
        {images.map(({ uri, side }, index) => (
          <Pressable
            key={side}
            onPress={() => setViewerIndex(index)}
            accessibilityRole="button"
            accessibilityLabel={`View ${side} of check`}
            style={({ pressed }) => ({
              marginBottom: 30,
              opacity: pressed ? 0.85 : 1,
            })}
          >
            <Image
              source={{ uri }}
              style={{
                width: "100%",
                height: 150,
                borderRadius: 8,
                backgroundColor: themeColors.card,
              }}
              contentFit="cover"
            />
          </Pressable>
        ))}
      </View>

      <TransactionDetails
        details={[
          descriptionDetail(props.orgId, props.transaction),
          {
            label: "Deposited by",
            value: (
              <UserMention user={props.transaction.check_deposit.submitter} />
            ),
          },
        ]}
      />

      <ImageView
        images={images.map(({ uri }) => ({ uri }))}
        imageIndex={viewerIndex ?? 0}
        visible={viewerIndex !== null}
        onRequestClose={() => setViewerIndex(null)}
        presentationStyle={
          Platform.OS === "android" ? "overFullScreen" : "fullScreen"
        }
      />
    </View>
  );
}
