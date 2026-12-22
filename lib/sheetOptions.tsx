import { Stack } from "expo-router";
import { ComponentProps } from "react";

import HeaderCloseButton from "@/components/HeaderCloseButton";
import { radii } from "@/styles/theme";

/** Options shared by every screen presented as a sheet. */
export function sheetOptions(
  title: string,
  /** Heights the sheet rests at, as shares of the screen, smallest first. */
  detents: number[] = [0.75, 1],
): Exclude<
  ComponentProps<typeof Stack.Screen>["options"],
  // The function form, which nothing here needs.
  (...args: never[]) => unknown
> {
  return {
    presentation: "formSheet",
    title,
    headerShown: true,
    headerTransparent: false,
    headerBlurEffect: "systemMaterial",
    sheetAllowedDetents: detents,
    sheetGrabberVisible: true,
    sheetCornerRadius: radii.xxl,
    headerRight: () => <HeaderCloseButton />,
  };
}
