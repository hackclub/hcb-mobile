import { Stack } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ScrollView, Switch } from "react-native";

import { ListRow, ListSection } from "@/components/ui/List";
import { useLinkingPref } from "@/lib/providers/LinkingContext";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { palette, screenPadding } from "@/styles/theme";
import * as Haptics from "@/utils/haptics";

export default function Page() {
  const { enabled, setEnabled } = useLinkingPref();
  const { colors } = useTheme();
  const headerInset = useHeaderInset();

  return (
    <ScrollView
      style={{ backgroundColor: colors.background }}
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 4 + headerInset,
        paddingBottom: 40,
      }}
    >
      <Stack.Screen options={{ headerLargeTitle: true, title: "HCB links" }} />
      <ListSection footer="When you tap a link to HCB, such as a transaction someone sent you, it opens here instead of in your browser.">
        <ListRow
          title="Open HCB links in the app"
          loading={enabled === null}
          trailing={
            <Switch
              accessibilityLabel="Open HCB links in the app"
              trackColor={{ true: palette.green }}
              onValueChange={() => {
                Haptics.toggleAsync(!enabled);
                setEnabled(!enabled);
              }}
              value={!!enabled}
            />
          }
        />
      </ListSection>
    </ScrollView>
  );
}
