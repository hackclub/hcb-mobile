import {
  ActionSheetOptions,
  useActionSheet,
} from "@expo/react-native-action-sheet";
import { requireOptionalNativeModule } from "expo";
import { useCallback } from "react";
import {
  findNodeHandle,
  GestureResponderEvent,
  HostInstance,
} from "react-native";

interface AnchoredActionSheetModule {
  show(options: {
    options: string[];
    title?: string;
    message?: string;
    cancelButtonIndex?: number;
    destructiveButtonIndices: number[];
    userInterfaceStyle?: "light" | "dark";
    anchor?: number;
  }): Promise<number>;
}

export type ActionSheetAnchor =
  | GestureResponderEvent["currentTarget"]
  | HostInstance
  | null
  | undefined;

const nativeSheet = requireOptionalNativeModule<AnchoredActionSheetModule>(
  "AnchoredActionSheet",
);

export function useAnchoredActionSheet() {
  const { showActionSheetWithOptions } = useActionSheet();

  return useCallback(
    (
      anchor: ActionSheetAnchor,
      options: Omit<ActionSheetOptions, "anchor">,
      onSelect: (index?: number) => void | Promise<void>,
    ) => {
      const anchorTag =
        findNodeHandle(anchor as Parameters<typeof findNodeHandle>[0]) ??
        undefined;

      if (!nativeSheet) {
        showActionSheetWithOptions({ ...options, anchor: anchorTag }, onSelect);
        return;
      }

      const destructive = options.destructiveButtonIndex;
      nativeSheet
        .show({
          options: options.options,
          title: options.title,
          message: options.message,
          cancelButtonIndex: options.cancelButtonIndex,
          destructiveButtonIndices:
            destructive === undefined ? [] : [destructive].flat(),
          userInterfaceStyle: options.userInterfaceStyle,
          anchor: anchorTag,
        })
        .then(onSelect)
        .catch((error) => console.error("Action sheet failed", error));
    },
    [showActionSheetWithOptions],
  );
}
