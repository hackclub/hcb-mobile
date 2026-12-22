import { useEffect, useRef } from "react";
import { Animated, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { fillColor, radii } from "@/styles/theme";

export default function TransactionSkeleton() {
  const { bottom: tabBarHeight } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const isDark = useIsDark();
  const opacity = useRef(new Animated.Value(0.5)).current;

  useEffect(() => {
    const animation = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.5,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    );
    animation.start();
    return () => animation.stop();
  }, [opacity]);

  const bar = {
    height: 14,
    borderRadius: radii.sm,
    backgroundColor: fillColor(isDark),
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: 20,
        paddingTop: 20 + headerInset,
        paddingBottom: tabBarHeight + 20,
      }}
      scrollIndicatorInsets={{ bottom: tabBarHeight - 20 }}
    >
      <Animated.View style={{ opacity }}>
        <View style={{ alignItems: "center", gap: 10, marginBottom: 28 }}>
          <View style={[bar, { width: "70%", height: 26 }]} />
          <View style={[bar, { width: "45%", height: 26 }]} />
        </View>

        <Card style={{ marginBottom: 28 }}>
          {["45%", "30%", "55%", "40%", "35%"].map((width, index) => (
            <View key={index}>
              {index > 0 && <ListSeparator />}
              <View
                style={{
                  flexDirection: "row",
                  alignItems: "center",
                  justifyContent: "space-between",
                  minHeight: 48,
                  paddingHorizontal: 16,
                }}
              >
                <View style={[bar, { width: "22%" }]} />
                <View style={[bar, { width: width as `${number}%` }]} />
              </View>
            </View>
          ))}
        </Card>

        <View
          style={[bar, { width: "25%", marginLeft: 4, marginBottom: 12 }]}
        />
        <Card style={{ padding: 16, gap: 12 }}>
          <View style={[bar, { width: "80%" }]} />
          <View style={[bar, { width: "55%" }]} />
        </Card>
      </Animated.View>
    </ScrollView>
  );
}
