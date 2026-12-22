import { Ionicons } from "@expo/vector-icons";
import { Pressable, View } from "react-native";

import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import SectionTitle from "@/components/ui/SectionTitle";
import { palette } from "@/styles/theme";

interface SectionCardProps {
  title: string;
  onSeeAll?: () => void;
  children: React.ReactNode;
}

export default function SectionCard({
  title,
  onSeeAll,
  children,
}: SectionCardProps) {
  return (
    <View>
      <SectionTitle
        trailing={
          onSeeAll && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`See all ${title.toLowerCase()}`}
              onPress={onSeeAll}
              hitSlop={12}
              style={({ pressed }) => ({
                flexDirection: "row",
                alignItems: "center",
                gap: 2,
                opacity: pressed ? 0.5 : 1,
              })}
            >
              <Text style={{ color: palette.muted, fontSize: 15 }}>
                See all
              </Text>
              <Ionicons
                name="chevron-forward"
                size={16}
                color={palette.muted}
              />
            </Pressable>
          )
        }
      >
        {title}
      </SectionTitle>
      <Card>{children}</Card>
    </View>
  );
}
