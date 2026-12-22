import { router, useLocalSearchParams } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { useState } from "react";
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useSWRConfig } from "swr";

import Button from "@/components/Button";
import {
  Field,
  FormField,
  FormSection,
} from "@/components/organizations/transfer/TransferFormUI";
import TagChip, { TAG_COLORS } from "@/components/tags/TagChip";
import { parseApiError, showAlert } from "@/lib/alertUtils";
import useClient from "@/lib/client";
import { TagColor } from "@/lib/types/Tag";
import { screenPadding } from "@/styles/theme";
import { capitalize } from "@/utils/format";

const COLORS = Object.keys(TAG_COLORS) as TagColor[];

export default function NewTagPage() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { colors: themeColors } = useTheme();
  const { bottom } = useSafeAreaInsets();
  const hcb = useClient();
  const { mutate } = useSWRConfig();

  const [label, setLabel] = useState("");
  const [color, setColor] = useState<TagColor>("blue");
  const [emoji, setEmoji] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!label.trim()) {
      showAlert("Missing field", "Please enter a tag label.");
      return;
    }

    setSubmitting(true);
    try {
      await hcb.post("tags", {
        json: {
          organization_id: id,
          label: label.trim(),
          color,
          ...(emoji.trim() && { emoji: emoji.trim() }),
        },
      });
      mutate(`tags?organization_id=${id}`);
      router.back();
    } catch (err) {
      console.error("Tag creation failed", err, {
        context: { organizationId: id, action: "create_tag" },
      });
      showAlert("Error", await parseApiError(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    // No backgroundColor: the formSheet's own material shows through.
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={{
          paddingHorizontal: screenPadding,
          paddingTop: 8,
          paddingBottom: bottom + 24,
          gap: 20,
        }}
        keyboardShouldPersistTaps="handled"
      >
        <View
          style={{
            flexDirection: "row",
            justifyContent: "center",
            paddingVertical: 8,
          }}
        >
          <TagChip
            tag={{
              label: label.trim() || "Tag label",
              color,
              emoji: emoji.trim() || null,
            }}
          />
        </View>

        <FormSection>
          <FormField
            label="Label"
            value={label}
            onChangeText={setLabel}
            placeholder="Travel, equipment…"
            autoFocus
            maxLength={50}
          />
          <Field label="Color">
            <View
              accessibilityRole="radiogroup"
              accessibilityLabel="Color"
              style={{ flexDirection: "row", flexWrap: "wrap" }}
            >
              {COLORS.map((c) => (
                <Pressable
                  key={c}
                  onPress={() => setColor(c)}
                  accessibilityRole="radio"
                  accessibilityLabel={c === "muted" ? "Gray" : capitalize(c)}
                  accessibilityState={{
                    selected: color === c,
                    checked: color === c,
                  }}
                  style={({ pressed }) => ({
                    width: "25%",
                    height: 48,
                    alignItems: "center",
                    justifyContent: "center",
                    opacity: pressed ? 0.6 : 1,
                  })}
                >
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      padding: 3,
                      borderRadius: 20,
                      borderWidth: 2,
                      borderColor:
                        color === c ? themeColors.text : "transparent",
                    }}
                  >
                    <View
                      style={{
                        flex: 1,
                        borderRadius: 15,
                        backgroundColor: TAG_COLORS[c],
                      }}
                    />
                  </View>
                </Pressable>
              ))}
            </View>
          </Field>
          <FormField
            label="Emoji"
            optional
            description="Shown instead of the color dot."
            value={emoji}
            onChangeText={(t) => {
              // keep only the first grapheme cluster (emoji or char)
              const chars = [...t];
              setEmoji(chars.slice(0, 1).join(""));
            }}
            placeholder="🚀"
          />
        </FormSection>

        <Button variant="green" loading={submitting} onPress={handleSubmit}>
          Create tag
        </Button>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
