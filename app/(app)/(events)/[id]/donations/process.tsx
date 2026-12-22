import { Ionicons } from "@expo/vector-icons";
import Icon from "@thedev132/hackclub-icons-rn";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import { router, useNavigation } from "expo-router";
import { useTheme } from "expo-router/react-navigation";
import { ReactNode, useEffect, useState } from "react";
import { Alert, Platform, StatusBar, View } from "react-native";
// @ts-expect-error react-native-qrcode-styled has no TypeScript definitions
import QRCodeStyled from "react-native-qrcode-styled";
import {
  SafeAreaView,
  useSafeAreaInsets,
} from "react-native-safe-area-context";

import Button from "@/components/Button";
import HeaderTextButton from "@/components/HeaderTextButton";
import { Text } from "@/components/Text";
import Card from "@/components/ui/Card";
import { clearPaymentData, getPaymentData } from "@/lib/paymentStore";
import { TerminalErrorCopy } from "@/lib/stripeTerminalErrors";
import { useIsDark } from "@/lib/useColorScheme";
import {
  fillColor,
  palette,
  readableTextColor,
  typography,
} from "@/styles/theme";
import { buildDonationStartUrl } from "@/utils/donationLink";
import { renderMoney } from "@/utils/format";

function QRCodeCard({
  donationUrl,
  amount,
}: {
  donationUrl: string;
  amount?: string;
}) {
  return (
    <Card
      style={{
        alignItems: "center",
        // White in dark mode too, or cameras can't read the code.
        backgroundColor: "#fff",
        padding: 24,
        marginBottom: Platform.OS === "android" ? 96 : 64,
      }}
    >
      <QRCodeStyled
        data={donationUrl}
        style={{ backgroundColor: "#fff" }}
        padding={16}
        pieceSize={6}
        pieceCornerType="rounded"
        isPiecesGlued={true}
        pieceBorderRadius={2}
        color={palette.black}
      />
      {amount && (
        <Text
          style={{
            ...typography.title,
            color: palette.black,
            marginTop: 12,
            textAlign: "center",
            fontSize: 28,
          }}
        >
          {amount}
        </Text>
      )}
      <Text
        style={{
          color: palette.slate,
          marginTop: 4,
          textAlign: "center",
          fontSize: 15,
        }}
      >
        Scan to complete donation
      </Text>
    </Card>
  );
}

function StatusIcon({ status }: { status: "ready" | "success" | "error" }) {
  const isDark = useIsDark();
  const { colors: themeColors } = useTheme();
  const { name, color, fill } = {
    ready: {
      name: "card-outline" as const,
      color: themeColors.text,
      fill: fillColor(isDark),
    },
    success: {
      name: "checkmark" as const,
      color: readableTextColor(palette.green, isDark),
      fill: `${palette.green}26`,
    },
    error: {
      name: "close" as const,
      color: readableTextColor(palette.red, isDark),
      fill: `${palette.red}26`,
    },
  }[status];

  return (
    <View
      style={{
        width: 88,
        height: 88,
        borderRadius: 44,
        backgroundColor: fill,
        justifyContent: "center",
        alignItems: "center",
        marginBottom: 24,
      }}
    >
      <Ionicons name={name} size={44} color={color} />
    </View>
  );
}

function ButtonGroup({ children }: { children: ReactNode }) {
  const insets = useSafeAreaInsets();
  // On Android, safe area insets at bottom are often 0, so add minimum padding
  const bottomPadding =
    Platform.OS === "android" ? Math.max(insets.bottom, 48) : insets.bottom;
  return (
    <View
      style={{
        width: "100%",
        position: "absolute",
        bottom: bottomPadding,
        gap: 10,
      }}
    >
      {children}
    </View>
  );
}

export default function Page() {
  const paymentData = getPaymentData();
  const {
    payment,
    collectPayment,
    name,
    email,
    slug,
    message,
    receivingGoods,
  } = {
    payment: paymentData?.paymentIntent,
    collectPayment: paymentData?.collectPayment,
    name: paymentData?.name ?? "",
    email: paymentData?.email ?? "",
    slug: paymentData?.slug ?? "",
    message: paymentData?.message ?? "",
    receivingGoods: paymentData?.receivingGoods ?? false,
  };

  const [status, setStatus] = useState<
    "ready" | "loading" | "success" | "error"
  >("ready");
  const [showQR, setShowQR] = useState(false);
  const [failure, setFailure] = useState<TerminalErrorCopy | null>(null);
  const theme = useTheme();
  const isDark = useIsDark();
  const navigation = useNavigation();

  const donationUrl = buildDonationStartUrl(slug, {
    name,
    email,
    amountCents: payment?.amount,
    message,
    receivingGoods,
  });
  const donationAmount = renderMoney(payment?.amount ?? 0);

  const handlePayment = async () => {
    if (!collectPayment) return;
    setStatus("loading");
    const result = await collectPayment();
    setFailure(result.success ? null : (result.error ?? null));
    setStatus(result.success ? "success" : "error");
    Haptics.notificationAsync(
      result.success
        ? Haptics.NotificationFeedbackType.Success
        : Haptics.NotificationFeedbackType.Error,
    );
  };

  const handleCopyLink = async () => {
    await Clipboard.setStringAsync(donationUrl);
    Alert.alert("Link copied", "The donation link is on your clipboard.");
  };

  useEffect(() => {
    navigation.setOptions({
      title: showQR ? "Donation link" : "Process donation",
      headerLeft: () => (
        <>
          {Platform.OS === "android" ? (
            <View style={{ marginRight: 20 }}>
              <Ionicons
                name="arrow-back"
                size={24}
                color={theme.colors.text}
                onPress={() => router.back()}
              />
            </View>
          ) : (
            <HeaderTextButton title="Done" onPress={() => router.back()} />
          )}
        </>
      ),
    });
  }, [showQR, status, navigation, theme.colors.text]);

  useEffect(() => {
    return () => {
      clearPaymentData();
    };
  }, []);

  const renderContent = () => {
    switch (status) {
      case "success":
        return (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              paddingBottom: 100,
            }}
          >
            <StatusIcon status="success" />
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ ...typography.display, marginBottom: 8 }}
            >
              {donationAmount}
            </Text>
            <Text
              style={{
                ...typography.headline,
                marginBottom: 4,
                textAlign: "center",
              }}
            >
              {name ? `Thank you, ${name}!` : "Thank you!"}
            </Text>
            <Text
              style={{
                fontSize: 15,
                color: palette.muted,
                textAlign: "center",
              }}
            >
              Donation completed successfully
            </Text>
            {email && (
              <Card
                style={{
                  marginTop: 24,
                  alignItems: "center",
                  paddingVertical: 12,
                  paddingHorizontal: 20,
                }}
              >
                <View
                  style={{ flexDirection: "row", alignItems: "center", gap: 8 }}
                >
                  <Icon
                    glyph="email"
                    size={20}
                    color={readableTextColor(palette.muted, isDark)}
                  />
                  <Text
                    style={{
                      fontSize: 14,
                      color: palette.muted,
                    }}
                  >
                    Receipt sent to
                  </Text>
                </View>
                <Text
                  style={{
                    fontSize: 15,
                    color: theme.colors.text,
                    fontWeight: "500",
                    marginTop: 4,
                  }}
                >
                  {email}
                </Text>
              </Card>
            )}
            <ButtonGroup>
              <Button onPress={router.back}>Done</Button>
            </ButtonGroup>
          </View>
        );

      case "error":
        return (
          <View style={{ flex: 1 }}>
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              {!showQR && (
                <>
                  <StatusIcon status="error" />
                  <Text
                    style={{
                      ...typography.title,
                      marginBottom: 8,
                      textAlign: "center",
                      paddingHorizontal: 24,
                    }}
                  >
                    {failure?.title || "Payment failed"}
                  </Text>
                  <Text
                    style={{
                      fontSize: 15,
                      color: palette.muted,
                      textAlign: "center",
                      marginBottom: 24,
                      paddingHorizontal: 32,
                      lineHeight: 22,
                    }}
                  >
                    {failure?.message ||
                      "The payment couldn't be processed. Please try again or use the QR code instead."}
                  </Text>
                </>
              )}
              {showQR && (
                <QRCodeCard donationUrl={donationUrl} amount={donationAmount} />
              )}
            </View>
            <ButtonGroup>
              {showQR ? (
                <>
                  <Button onPress={handleCopyLink}>Copy link</Button>
                  <Button onPress={() => setShowQR(false)} variant="ghost">
                    Back
                  </Button>
                </>
              ) : (
                <>
                  <Button onPress={handlePayment}>Try again</Button>
                  <Button onPress={() => setShowQR(true)} variant="secondary">
                    Use a QR code instead
                  </Button>
                </>
              )}
            </ButtonGroup>
          </View>
        );

      case "loading":
      case "ready":
      default: {
        const isProcessing = status === "loading";

        if (showQR) {
          return (
            <View
              style={{
                flex: 1,
                justifyContent: "center",
                alignItems: "center",
              }}
            >
              <QRCodeCard donationUrl={donationUrl} amount={donationAmount} />
              <ButtonGroup>
                <Button onPress={handleCopyLink}>Copy link</Button>
                <Button onPress={() => setShowQR(false)} variant="ghost">
                  Back to Tap to Pay
                </Button>
              </ButtonGroup>
            </View>
          );
        }

        return (
          <View
            style={{
              flex: 1,
              justifyContent: "center",
              alignItems: "center",
              // Leaves room for the absolutely-positioned button group below.
              paddingBottom: 140,
            }}
          >
            <StatusIcon status="ready" />
            <Text style={{ color: palette.muted, fontSize: 15 }}>
              Donation amount
            </Text>
            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={{ ...typography.display, fontSize: 56 }}
            >
              {donationAmount}
            </Text>
            {name && (
              <Text
                style={{
                  fontSize: 15,
                  color: palette.muted,
                  marginTop: 4,
                }}
              >
                from {name}
              </Text>
            )}
            <ButtonGroup>
              <Button onPress={handlePayment} loading={isProcessing}>
                Tap to Pay{Platform.OS === "ios" ? " on iPhone" : ""}
              </Button>
              <Button onPress={() => setShowQR(true)} variant="secondary">
                Show a QR code
              </Button>
            </ButtonGroup>
          </View>
        );
      }
    }
  };

  return (
    <SafeAreaView style={{ flex: 1, paddingHorizontal: 20 }}>
      <StatusBar barStyle="light-content" />
      {renderContent()}
    </SafeAreaView>
  );
}
