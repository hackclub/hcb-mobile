import { Ionicons } from "@expo/vector-icons";
import { useTheme } from "expo-router/react-navigation";
import { useRef, useState } from "react";
import {
  KeyboardAvoidingView,
  Modal,
  Pressable,
  ScrollView,
  View,
} from "react-native";

import Button from "./Button";

import { FormField } from "@/components/organizations/transfer/TransferFormUI";
import { Text } from "@/components/Text";
import SegmentedControl from "@/components/ui/SegmentedControl";
import { palette, radii, typography } from "@/styles/theme";

interface FeedbackModalProps {
  visible: boolean;
  onClose: () => void;
  onSubmit?: (feedback: { category: string; message: string }) => void;
}

const feedbackCategories = [
  { key: "bug", label: "Bug" },
  { key: "feature", label: "Feature" },
  { key: "improvement", label: "Improve" },
  { key: "other", label: "Other" },
];

export default function FeedbackModal({
  visible,
  onClose,
  onSubmit,
}: FeedbackModalProps) {
  const { colors } = useTheme();
  const scrollViewRef = useRef<ScrollView>(null);
  const [selectedCategory, setSelectedCategory] = useState<string>("feature");
  const [feedbackText, setFeedbackText] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = () => {
    if (!feedbackText.trim()) {
      return;
    }

    setIsSubmitting(true);
    try {
      if (onSubmit) {
        onSubmit({
          category: selectedCategory,
          message: feedbackText.trim(),
        });
      }

      setFeedbackText("");
      setSelectedCategory("feature");
      onClose();
    } catch (error) {
      console.error("Error submitting feedback", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    setFeedbackText("");
    setSelectedCategory("feature");
    onClose();
  };

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={handleClose}
    >
      <Pressable
        // Not one element for screen readers, or the form inside is unreachable.
        accessible={false}
        style={{
          flex: 1,
          backgroundColor: "rgba(0, 0, 0, 0.5)",
          justifyContent: "center",
          alignItems: "center",
          padding: 20,
        }}
        onPress={handleClose}
      >
        <KeyboardAvoidingView
          behavior={"padding"}
          style={{ width: "100%", minHeight: "60%" }}
        >
          <Pressable
            accessible={false}
            style={{
              backgroundColor: colors.card,
              borderRadius: radii.xl,
              borderCurve: "continuous",
              padding: 20,
              width: "100%",
              maxHeight: "80%",
            }}
          >
            <ScrollView
              ref={scrollViewRef}
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
              bounces={false}
              contentContainerStyle={{ gap: 20 }}
            >
              <View style={{ gap: 6 }}>
                <View
                  style={{
                    flexDirection: "row",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                  }}
                >
                  <Text
                    accessibilityRole="header"
                    style={{
                      ...typography.title,
                      flex: 1,
                      color: colors.text,
                    }}
                  >
                    Send feedback
                  </Text>
                  <Pressable
                    onPress={handleClose}
                    hitSlop={10}
                    accessibilityRole="button"
                    accessibilityLabel="Close"
                  >
                    <Ionicons name="close" size={28} color={palette.muted} />
                  </Pressable>
                </View>
                <Text
                  style={{ color: palette.muted, fontSize: 15, lineHeight: 21 }}
                >
                  Report a bug, ask for a feature, or tell us what could be
                  better.
                </Text>
              </View>

              <SegmentedControl
                accessibilityLabel="Category"
                options={feedbackCategories}
                value={selectedCategory}
                onChange={setSelectedCategory}
              />

              <FormField
                label="Your feedback"
                placeholder="What's on your mind?"
                multiline
                style={{ minHeight: 120, textAlignVertical: "top" }}
                value={feedbackText}
                onChangeText={setFeedbackText}
                onFocus={() => {
                  setTimeout(() => {
                    scrollViewRef.current?.scrollToEnd({ animated: true });
                  }, 100);
                }}
              />

              <Button
                onPress={handleSubmit}
                loading={isSubmitting}
                disabled={!feedbackText.trim() || isSubmitting}
              >
                Send feedback
              </Button>
            </ScrollView>
          </Pressable>
        </KeyboardAvoidingView>
      </Pressable>
    </Modal>
  );
}
