import Icon from "@thedev132/hackclub-icons-rn";
import { useTheme } from "expo-router/react-navigation";
import { View } from "react-native";

import EmptyMessage from "@/components/ui/EmptyMessage";

interface ComingSoonProps {
  icon?: React.ComponentProps<typeof Icon>["glyph"];
  title?: string;
  description?: string;
}

export default function ComingSoon({
  icon = "clock",
  title = "Coming soon",
  description = "This feature isn't ready yet. Check back in a future update.",
}: ComingSoonProps) {
  const { colors: themeColors } = useTheme();

  return (
    <View
      style={{
        flex: 1,
        justifyContent: "center",
        backgroundColor: themeColors.background,
      }}
    >
      <EmptyMessage icon={icon} title={title} message={description} />
    </View>
  );
}
