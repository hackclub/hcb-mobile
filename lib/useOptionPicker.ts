import { useActionSheet } from "@expo/react-native-action-sheet";

import { useIsDark } from "@/lib/useColorScheme";

/** Opens an action sheet of labels and reports the one that was picked. */
export function useOptionPicker() {
  const { showActionSheetWithOptions } = useActionSheet();
  const isDark = useIsDark();

  return (
    labels: string[],
    onPick: (index: number) => void,
    { destructive }: { destructive?: number } = {},
  ) =>
    showActionSheetWithOptions(
      {
        options: [...labels, "Cancel"],
        cancelButtonIndex: labels.length,
        destructiveButtonIndex: destructive,
        userInterfaceStyle: isDark ? "dark" : "light",
        containerStyle: { backgroundColor: isDark ? "#252429" : "white" },
        textStyle: { color: isDark ? "white" : "black" },
      },
      (index) => {
        if (index !== undefined && index < labels.length) onPick(index);
      },
    );
}
