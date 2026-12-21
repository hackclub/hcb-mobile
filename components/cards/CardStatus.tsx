import { Ionicons } from "@expo/vector-icons";
import { View } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/lib/types/Card";
import { useIsDark } from "@/lib/useColorScheme";
import { palette, readableTextColor } from "@/styles/theme";

const STATUSES: Partial<
  Record<
    Card["status"],
    {
      label: string;
      icon: React.ComponentProps<typeof Ionicons>["name"];
      color: string;
    }
  >
> = {
  active: { label: "Active", icon: "checkmark-circle", color: palette.green },
  frozen: { label: "Frozen", icon: "snow", color: palette.blue },
  canceled: { label: "Canceled", icon: "close-circle", color: palette.red },
  expired: { label: "Expired", icon: "time", color: palette.orange },
};

export const CardStatus = ({ card }: { card: Card }) => {
  const isDark = useIsDark();
  const status = STATUSES[card?.status];
  if (!status) return null;

  const color = readableTextColor(status.color, isDark);

  return (
    <View
      style={{
        position: "absolute",
        top: 15,
        right: 15,
        flexDirection: "row",
        alignItems: "center",
        backgroundColor: "rgba(0, 0, 0, 0.05)",
        borderRadius: 20,
        paddingHorizontal: 10,
        paddingVertical: 5,
      }}
    >
      <Ionicons name={status.icon} size={14} color={color} />
      <Text style={{ marginLeft: 5, fontSize: 14, fontWeight: "500", color }}>
        {status.label}
      </Text>
    </View>
  );
};
