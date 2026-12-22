import { Ionicons } from "@expo/vector-icons";
import { Stack } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { Platform, ScrollView, TouchableOpacity, View } from "react-native";

import { Text } from "@/components/Text";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { radii } from "@/styles/theme";
const ExpoTtpEdu = Platform.OS === "ios" ? require("expo-ttp-edu") : null;

export default function Page() {
  const { colors } = useTheme();
  const headerInset = useHeaderInset();

  const handleTapToPayEducation = async () => {
    await ExpoTtpEdu.showTapToPayEducation();
  };

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ backgroundColor: colors.background }}
      contentContainerStyle={{
        flexGrow: 1,
        paddingHorizontal: 20,
        paddingTop: headerInset,
      }}
    >
      <Stack.Screen options={{ headerLargeTitle: true, title: "Tutorials" }} />
      <View style={{ width: "100%" }}>
        <TouchableOpacity
          accessibilityRole="button"
          onPress={handleTapToPayEducation}
          style={{
            backgroundColor: colors.card,
            borderRadius: radii.lg,
            padding: 24,
            width: "100%",
            shadowColor: "#000",
            shadowOpacity: 0.06,
            shadowRadius: 8,
            elevation: 2,
          }}
        >
          <View
            style={{
              flexDirection: "row",
              alignItems: "center",
              marginBottom: 10,
            }}
          >
            <Ionicons
              name="card-outline"
              size={22}
              color={colors.primary}
              style={{ marginRight: 10 }}
            />
            <Text
              style={{ fontSize: 18, color: colors.text, fontWeight: "600" }}
            >
              Learn how to use Tap to Pay
            </Text>
          </View>
          <Text
            style={{
              fontSize: 15,
              color: colors.text,
              marginBottom: 0,
              textAlign: "left",
            }}
          >
            Discover how to accept payments quickly and securely using your
            device. Step-by-step instructions and tips included.
          </Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}
