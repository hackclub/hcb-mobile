import { Image } from "expo-image";
import { View } from "react-native";

import { SelectField } from "./TransferFormUI";

import { Text } from "@/components/Text";
import Organization from "@/lib/types/Organization";
import { radii } from "@/styles/theme";
import { orgColor } from "@/utils/org";

function initials(name: string): string {
  const words = name.trim().split(/\s+/);
  // Array.from, because an emoji is more than one character in a string.
  const letters =
    words.length === 1
      ? Array.from(words[0]).slice(0, 2)
      : [Array.from(words[0])[0], Array.from(words[1])[0]];
  return letters.join("").toUpperCase();
}

/** An organization's logo, or its initials on a color of its own. */
export function OrgAvatar({
  org,
  size = 40,
}: {
  org: Pick<Organization, "name" | "icon"> & { id: string };
  size?: number;
}) {
  const shape = {
    width: size,
    height: size,
    borderRadius: size < 32 ? radii.sm : radii.lg,
  } as const;

  if (org.icon) {
    return (
      <Image
        source={{ uri: org.icon }}
        cachePolicy="memory-disk"
        contentFit="cover"
        style={shape}
      />
    );
  }
  return (
    <View
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={{
        ...shape,
        backgroundColor: orgColor(org.id),
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text
        maxFontSizeMultiplier={1}
        style={{ color: "white", fontSize: size * 0.4, fontWeight: "700" }}
      >
        {initials(org.name)}
      </Text>
    </View>
  );
}

/** Shows the chosen organization, and opens the organization picker on tap. */
export function OrgSelectField({
  label,
  description,
  selectedOrg,
  onPress,
  placeholder = "Select an organization",
}: {
  label: string;
  description?: string;
  selectedOrg?: Organization;
  onPress: () => void;
  placeholder?: string;
}) {
  return (
    <SelectField
      label={label}
      description={description}
      value={selectedOrg?.name}
      placeholder={placeholder}
      leading={selectedOrg && <OrgAvatar org={selectedOrg} size={24} />}
      onPress={onPress}
    />
  );
}
