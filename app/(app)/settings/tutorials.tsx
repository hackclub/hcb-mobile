import { Stack } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { Platform, ScrollView } from "react-native";

import { ListRow, ListSection } from "@/components/ui/List";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { screenPadding } from "@/styles/theme";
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
        paddingHorizontal: screenPadding,
        paddingTop: 4 + headerInset,
        paddingBottom: 40,
      }}
    >
      <Stack.Screen options={{ headerLargeTitle: true, title: "Tutorials" }} />
      <ListSection inset="icon">
        <ListRow
          ionicon="card-outline"
          title="Tap to Pay on iPhone"
          subtitle="Take donations in person using only your phone"
          onPress={handleTapToPayEducation}
        />
      </ListSection>
    </ScrollView>
  );
}
