import Constants from "expo-constants";
import { useTheme } from "expo-router/react-navigation";
import * as Updates from "expo-updates";
import { Image, Platform, ScrollView, View } from "react-native";

import { Text } from "@/components/Text";
import TransactionDetails from "@/components/transaction/TransactionDetails";
import { useThemeContext } from "@/lib/providers/ThemeContext";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { palette, radii, screenPadding, typography } from "@/styles/theme";
import { capitalize } from "@/utils/format";

export default function About() {
  const { colors } = useTheme();
  const { theme } = useThemeContext();
  const headerInset = useHeaderInset();
  const version = Constants.expoConfig?.version || "1.0.0";
  const buildNumber =
    Constants.expoConfig?.ios?.buildNumber ||
    Constants.expoConfig?.android?.versionCode ||
    "1";
  const appName = Constants.expoConfig?.name || "HCB Mobile";
  const appId =
    Constants.expoConfig?.ios?.bundleIdentifier ||
    Constants.expoConfig?.android?.package ||
    "";
  const apiBase = process.env.EXPO_PUBLIC_API_BASE || "N/A";
  const deviceModel = Constants.deviceName || "Unknown";
  const os = Platform.OS;
  const osVersion = Platform.Version;
  const updateId = Updates.updateId;

  const sections = [
    {
      title: "App",
      rows: [
        { label: "Name", value: appName },
        { label: "Version", value: `${version} (build ${buildNumber})` },
        { label: "Update ID", value: updateId || "Embedded" },
        { label: "App ID", value: appId },
      ],
    },
    {
      title: "Device",
      rows: [
        { label: "Model", value: deviceModel },
        { label: "OS", value: `${os} ${osVersion}` },
      ],
    },
    {
      title: "Configuration",
      rows: [
        { label: "Theme", value: capitalize(theme) },
        { label: "API base", value: apiBase },
      ],
    },
  ];

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        padding: screenPadding,
        paddingTop: screenPadding + headerInset,
        paddingBottom: 60,
      }}
      showsVerticalScrollIndicator={false}
    >
      <View style={{ alignItems: "center", marginBottom: 28 }}>
        <Image
          source={require("../../../assets/icons/default.png")}
          style={{ width: 76, height: 76, borderRadius: radii.lg }}
        />
        <Text
          accessibilityRole="header"
          style={{ ...typography.title, color: colors.text, marginTop: 12 }}
        >
          HCB
        </Text>
        <Text style={{ color: palette.muted, fontSize: 15, marginTop: 2 }}>
          Version {version} (build {buildNumber})
        </Text>
      </View>

      {sections.map((section) => (
        <TransactionDetails
          key={section.title}
          title={section.title}
          details={section.rows}
        />
      ))}

      <Text style={{ color: palette.muted, fontSize: 13, textAlign: "center" }}>
        © {new Date().getFullYear()} Hack Club. All rights reserved.
      </Text>
    </ScrollView>
  );
}
