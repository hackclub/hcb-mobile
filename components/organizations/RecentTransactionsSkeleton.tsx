import { useEffect, useRef } from "react";
import { Animated, View } from "react-native";

import Card from "@/components/ui/Card";
import { ListSeparator } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { fillColor, radii } from "@/styles/theme";

export default function RecentTransactionsSkeleton() {
  const isDark = useIsDark();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1000,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [shimmerAnim]);

  const shimmerOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.5, 1],
  });

  const shapeColor = fillColor(isDark);

  return (
    <View>
      <Card>
        <Animated.View
          style={{
            height: 18,
            width: "50%",
            margin: 16,
            backgroundColor: shapeColor,
            borderRadius: radii.sm,
            opacity: shimmerOpacity,
          }}
        />
        {[1, 2, 3, 4].map((item) => (
          <View key={item}>
            <ListSeparator inset={0} />
            <Animated.View
              style={{
                flexDirection: "row",
                alignItems: "center",
                gap: 12,
                minHeight: 56,
                paddingHorizontal: 12,
                paddingVertical: 8,
                opacity: shimmerOpacity,
              }}
            >
              <View
                style={{
                  width: 24,
                  height: 24,
                  borderRadius: radii.sm,
                  backgroundColor: shapeColor,
                }}
              />
              <View style={{ flex: 1, gap: 6 }}>
                <View
                  style={{
                    height: 13,
                    width: "60%",
                    backgroundColor: shapeColor,
                    borderRadius: radii.sm,
                  }}
                />
                <View
                  style={{
                    height: 11,
                    width: "35%",
                    backgroundColor: shapeColor,
                    borderRadius: radii.sm,
                  }}
                />
              </View>
              <View
                style={{
                  height: 13,
                  width: 50,
                  backgroundColor: shapeColor,
                  borderRadius: radii.sm,
                }}
              />
            </Animated.View>
          </View>
        ))}
      </Card>
    </View>
  );
}
