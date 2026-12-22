import { Ionicons } from "@expo/vector-icons";
import { getAppIconName, setAlternateAppIcon } from "expo-alternate-app-icons";
import Constants from "expo-constants";
import { Stack } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useEffect, useState } from "react";
import { Image, ScrollView } from "react-native";

import { ListRow, ListSection } from "@/components/ui/List";
import { useIsDark } from "@/lib/useColorScheme";
import { useHeaderInset } from "@/lib/useHeaderInset";
import { useOfflineSWR } from "@/lib/useOfflineSWR";
import { palette, readableTextColor, screenPadding } from "@/styles/theme";

const icons: { [key: string]: number | null } = {
  default: require("../../../assets/icons/default.png"),
  cashmoney: require("../../../assets/icons/cash-money.png"),
  hacknight: Constants.platform?.ios
    ? require("../../../assets/icons/hack-night.png")
    : null,
  testflight: Constants.platform?.ios
    ? require("../../../assets/icons/testflight.png")
    : null,
  premium: Constants.platform?.ios
    ? require("../../../assets/icons/premium.png")
    : null,
  hackathongrant: Constants.platform?.ios
    ? require("../../../assets/icons/hackathongrant.png")
    : null,
  "admin light": Constants.platform?.ios
    ? require("../../../assets/icons/admin.png")
    : null,
  "admin dark": Constants.platform?.ios
    ? require("../../../assets/icons/admin-dark.png")
    : null,
  platinum: Constants.platform?.ios
    ? require("../../../assets/icons/platinum.png")
    : null,
  christmas: Constants.platform?.ios
    ? require("../../../assets/icons/christmas.png")
    : null,
  frc: Constants.platform?.ios
    ? require("../../../assets/icons/frc.png")
    : null,
};

const iconKeyMap: { [key: string]: string } = {
  frc: "frc",
  admin: "admin light",
  platinum: "platinum",
  testflight: "testflight",
  hackathon_grant: "hackathongrant",
  premium: "premium",
};

const getDisplayName = (key: string) => {
  const nameMap: { [key: string]: string } = {
    default: "Default",
    hackathongrant: "Hackathon grant",
    cashmoney: "Cash money",
    christmas: "Christmas",
    frc: "FRC",
    "admin light": "Admin light",
    "admin dark": "Admin dark",
    platinum: "Platinum",
    testflight: "TestFlight",
    hacknight: "Hacknight",
    premium: "Premium",
  };

  return nameMap[key] || key.charAt(0).toUpperCase() + key.slice(1);
};

const isChristmasSeason = () => {
  const now = new Date();
  const month = now.getMonth();
  return month === 11; // December
};

export default function Page() {
  const { colors } = useTheme();
  const isDark = useIsDark();
  const headerInset = useHeaderInset();
  const [currentIcon, setCurrentIcon] = useState<string>("default");
  const { data: availableIcons } = useOfflineSWR<Record<string, boolean>>(
    "user/available_icons",
  );

  useEffect(() => {
    const iconName = getAppIconName();

    if (!iconName || iconName === "Default") {
      setCurrentIcon("default");
    } else if (iconName === "Admin") {
      setCurrentIcon("admin light");
    } else if (iconName === "AdminDark") {
      setCurrentIcon("admin dark");
    } else {
      setCurrentIcon(iconName.toLowerCase());
    }
  }, []);

  const handleSelect = async (iconName: string) => {
    // Convert display name back to the format expected by expo-alternate-app-icons
    let configIconName: string | null = iconName;

    if (iconName === "default") {
      configIconName = null;
    } else if (iconName === "admin light") {
      configIconName = "Admin";
    } else if (iconName === "admin dark") {
      configIconName = "AdminDark";
    } else {
      configIconName = iconName.charAt(0).toUpperCase() + iconName.slice(1);
    }

    try {
      await setAlternateAppIcon(configIconName);
      setCurrentIcon(iconName);
    } catch (error) {
      console.error(`Failed to set icon:`, error);
    }
  };

  const getAvailableIcons = () => {
    if (!availableIcons) {
      return Object.entries(icons)
        .filter(([key, value]) => {
          if (value === null) return false;
          if (key === "christmas") return isChristmasSeason();
          if (key === "admin light" || key === "admin dark") return false;
          if (key === "premium") return false;
          return true;
        })
        .map(([key, value]) => ({
          key,
          value: value as number,
        }));
    }

    return Object.entries(icons)
      .filter(([key, value]) => {
        if (value === null) return false;
        if (key.startsWith("default")) return true;
        if (key === "christmas") return isChristmasSeason();

        if (key === "admin light" || key === "admin dark") {
          return availableIcons["admin"];
        }
        if (key === "premium") return availableIcons["premium"];

        if (key === "testflight") return availableIcons["testflight"];
        const mappedApiKey = Object.entries(iconKeyMap).find(
          ([_, localKey]) => localKey === key,
        )?.[0];

        if (!mappedApiKey) return true;
        return availableIcons[mappedApiKey];
      })
      .map(([key, value]) => ({
        key,
        value: value as number,
      }));
  };

  const iconList = getAvailableIcons();

  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      style={{ flex: 1, backgroundColor: colors.background }}
      contentContainerStyle={{
        paddingHorizontal: screenPadding,
        paddingTop: 4 + headerInset,
        paddingBottom: 40,
      }}
    >
      <Stack.Screen options={{ headerLargeTitle: true, title: "App icon" }} />
      <ListSection inset="avatar">
        {iconList.map(({ key, value }) => (
          <ListRow
            key={key}
            leading={
              <Image
                source={value}
                style={{ width: 40, height: 40, borderRadius: 9 }}
              />
            }
            title={getDisplayName(key)}
            trailing={
              currentIcon === key && (
                <Ionicons
                  name="checkmark"
                  size={24}
                  color={readableTextColor(palette.blue, isDark)}
                />
              )
            }
            chevron={false}
            accessibilityRole="radio"
            accessibilityState={{ selected: currentIcon === key }}
            onPress={() => handleSelect(key)}
          />
        ))}
      </ListSection>
    </ScrollView>
  );
}
