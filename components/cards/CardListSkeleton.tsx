import { ScrollView, useWindowDimensions, View } from "react-native";

import Pulse from "./Pulse";

import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { fillColor, screenPadding } from "@/styles/theme";

export default function CardListSkeleton() {
  const { width } = useWindowDimensions();
  const headerInset = useHeaderInset();
  const backgroundColor = fillColor(useIsDark());

  return (
    <ScrollView
      scrollEnabled={false}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: headerInset,
      }}
      accessibilityLabel="Loading cards"
    >
      <Pulse style={{ gap: 10 }}>
        {[1, 2, 3].map((key) => (
          <View
            key={key}
            style={{
              height: (width - 2 * screenPadding) / 1.588,
              borderRadius: 15,
              backgroundColor,
            }}
          />
        ))}
      </Pulse>
    </ScrollView>
  );
}
