import { Stack } from "expo-router";

import { sheetOptions } from "@/lib/sheetOptions";

export default function Layout() {
  return (
    <Stack
      screenOptions={{
        headerTransparent: true,
        headerBlurEffect: "none",
        headerShadowVisible: false,
        headerLargeTitleShadowVisible: false,
        headerLargeStyle: { backgroundColor: "transparent" },
        headerBackButtonDisplayMode: "minimal",
      }}
    >
      <Stack.Screen
        name="index"
        options={{ title: "Cards", headerLargeTitle: true }}
      />
      <Stack.Screen name="[id]" options={{ title: "Card" }} />
      <Stack.Screen
        name="card-grants/[id]/index"
        options={{ title: "Grant card" }}
      />
      <Stack.Screen
        name="card-grants/[id]/manage"
        options={sheetOptions("Manage grant")}
      />
      <Stack.Screen
        name="transactions/[transactionId]"
        options={{ title: "Transaction" }}
      />
      <Stack.Screen name="order/index" options={{ title: "Order a card" }} />
      <Stack.Screen name="order/[id]" options={{ title: "Order a card" }} />
      <Stack.Screen
        name="select-org"
        options={sheetOptions("Select organization")}
      />
    </Stack>
  );
}
