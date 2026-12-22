import { useTheme } from "expo-router/react-navigation";
import { ScrollView, useWindowDimensions, View } from "react-native";

import Pulse from "./Pulse";

import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { fillColor, radii, screenPadding } from "@/styles/theme";

export default function CardSkeleton() {
  const { colors: themeColors } = useTheme();
  const { width } = useWindowDimensions();
  const headerInset = useHeaderInset();
  const backgroundColor = fillColor(useIsDark());

  const bar = (barWidth: number) => (
    <View
      style={{
        width: barWidth,
        height: 14,
        borderRadius: radii.sm,
        backgroundColor,
      }}
    />
  );

  const rows = (count: number) => (
    <Card>
      {Array.from({ length: count }, (_, index) => (
        <View key={index}>
          {index > 0 && <ListSeparator />}
          <View
            style={{
              minHeight: 48,
              paddingHorizontal: 16,
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
            }}
          >
            {bar(90)}
            {bar(index === 0 ? 150 : 60)}
          </View>
        </View>
      ))}
    </Card>
  );

  return (
    <ScrollView
      scrollEnabled={false}
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: themeColors.background }}
      contentContainerStyle={{
        padding: screenPadding,
        paddingTop: 20 + headerInset,
      }}
      accessibilityLabel="Loading card"
    >
      <Pulse style={{ gap: 28 }}>
        <View
          style={{
            height: (width - 2 * screenPadding) / 1.588,
            borderRadius: 15,
            backgroundColor,
          }}
        />
        <View style={{ flexDirection: "row", gap: 10 }}>
          {[1, 2].map((key) => (
            <Card key={key} style={{ flex: 1, height: 76 }} />
          ))}
        </View>
        {rows(3)}
        {rows(5)}
      </Pulse>
    </ScrollView>
  );
}
