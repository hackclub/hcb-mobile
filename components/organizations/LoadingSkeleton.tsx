import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";

import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, radii } from "@/styles/theme";

/** Placeholder for titled cards of rows, such as transactions by day. */
export const LoadingSkeleton = ({ sections = 4 }: { sections?: number }) => {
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
    <Animated.View style={{ opacity }}>
      {Array.from({ length: sections }, (_, section) => (
        <View key={section} style={{ marginBottom: 24 }}>
          <View
            style={[bar, { width: "30%", marginLeft: 4, marginBottom: 12 }]}
          />
          <Card>
            {[0, 1].map((row) => (
              <View key={row}>
                {row > 0 && <ListSeparator inset={60} />}
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    gap: 12,
                    minHeight: 60,
                    paddingHorizontal: 16,
                  }}
                >
                  <View
                    style={[bar, { width: 32, height: 32, borderRadius: 16 }]}
                  />
                  <View style={{ flex: 1 }}>
                    <View style={[bar, { width: row === 0 ? "70%" : "50%" }]} />
                  </View>
                  <View style={[bar, { width: 56 }]} />
                </View>
              </View>
            ))}
          </Card>
        </View>
      ))}
    </Animated.View>
  );
};
