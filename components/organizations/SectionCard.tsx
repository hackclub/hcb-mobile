import { Ionicons } from "@expo/vector-icons";
import { Pressable } from "react-native";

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
    <Card>
      <SectionTitle
        style={{ paddingHorizontal: 16, paddingTop: 14 }}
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
                gap: 4,
                opacity: pressed ? 0.5 : 1,
              })}
            >
              <Text style={{ color: palette.muted }}>See all</Text>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={palette.muted}
              />
            </Pressable>
          )
        }
      >
        {title}
      </SectionTitle>
      {children}
    </Card>
  );
}
