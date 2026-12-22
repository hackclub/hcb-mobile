import { useTheme } from "expo-router/react-navigation";
import { useEffect, useRef } from "react";
import { View, ScrollView, Animated, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { cardBorderColor, radii } from "@/styles/theme";

export const HomeLoadingSkeleton = () => {
  const { colors: themeColors } = useTheme();
  const { bottom: tabBarHeight } = useSafeAreaInsets();
  const headerInset = useHeaderInset();
  const isDark = useIsDark();
  const shimmerAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(shimmerAnim, {
          toValue: 1,
          duration: 1200,
          useNativeDriver: true,
        }),
        Animated.timing(shimmerAnim, {
          toValue: 0,
          duration: 1200,
          useNativeDriver: true,
        }),
      ]),
    ).start();
  }, [shimmerAnim]);

  const shimmerOpacity = shimmerAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0.4, 0.8],
  });

  const skeletonBg = isDark
    ? "rgba(255, 255, 255, 0.06)"
    : "rgba(0, 0, 0, 0.04)";
  const skeletonItemBg = isDark
    ? "rgba(255, 255, 255, 0.08)"
    : "rgba(0, 0, 0, 0.06)";

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        padding: 20,
        paddingTop: 20 + headerInset,
        paddingBottom: tabBarHeight + 20,
      }}
    >
      {[1, 2, 3, 4, 5, 6].map((item) => (
        <View
          key={item}
          style={{
            backgroundColor: themeColors.card,
            borderRadius: radii.lg,
            padding: 16,
            marginBottom: 12,
            flexDirection: "row",
            alignItems: "center",
            borderWidth: StyleSheet.hairlineWidth,
            borderColor: cardBorderColor(isDark),
          }}
        >
          <Animated.View
            style={{
              width: 44,
              height: 44,
              borderRadius: radii.lg,
              backgroundColor: skeletonBg,
              marginRight: 14,
              opacity: shimmerOpacity,
            }}
          />
          <View style={{ flex: 1, gap: 8 }}>
            <Animated.View
              style={{
                height: 18,
                backgroundColor: skeletonItemBg,
                borderRadius: radii.sm,
                width: "65%",
                opacity: shimmerOpacity,
              }}
            />
            <Animated.View
              style={{
                height: 14,
                backgroundColor: skeletonBg,
                borderRadius: radii.sm,
                width: "35%",
                opacity: shimmerOpacity,
              }}
            />
          </View>
          <Animated.View
            style={{
              width: 30,
              height: 30,
              borderRadius: 15,
              backgroundColor: skeletonBg,
              opacity: shimmerOpacity,
            }}
          />
        </View>
      ))}
    </ScrollView>
  );
};
