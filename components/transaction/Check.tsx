import {
  Image,
  StyleSheet,
  TextProps,
  useWindowDimensions,
  View,
} from "react-native";
import useSWR from "swr";
import { ToWords } from "to-words";

import { Text } from "@/components/Text";
import { OrganizationExpanded } from "@/lib/types/Organization";
import { useIsDark } from "@/lib/useColorScheme";
import palette from "@/styles/palette";
import { cardBorderColor, radii, screenPadding } from "@/styles/theme";
import { renderMoney } from "@/utils/format";

const CHECK_RATIO = 3.2 / 6;

interface CheckComponentProps {
  checkNumber?: string;
  date: string;
  recipientName?: string | null;
  amount: number;
  memo?: string;
  orgId?: string;
}

export default function CheckComponent({
  checkNumber,
  date,
  recipientName,
  amount,
  memo,
  orgId,
}: CheckComponentProps) {
  amount = Math.abs(amount);
  date = new Date(date).toLocaleDateString("en-US", {
    year: "numeric",
    month: "short",
    day: "numeric",
    timeZone: "UTC", // It's a plain date, so it must not shift a day
  });

  const { data: organization } = useSWR<OrganizationExpanded>(
    `organizations/${orgId}`,
  );

  const isDark = useIsDark();
  const { width: windowWidth } = useWindowDimensions();

  const toWords = new ToWords({
    localeCode: "en-US",
    converterOptions: {
      ignoreDecimal: false,
      ignoreZeroCurrency: false,
    },
  });
  const amountInWords = toWords.convert(amount);
  const styles = getStyles(isDark);

  return (
    <View
      style={[
        styles.container,
        { minHeight: (windowWidth - 2 * screenPadding) * CHECK_RATIO },
      ]}
    >
      <View style={styles.row}>
        <CheckText style={styles.checkNumber}>
          {checkNumber || "----"}
        </CheckText>
        <View style={{ flexDirection: "row", alignItems: "flex-end", gap: 6 }}>
          <CheckText style={styles.label}>Date</CheckText>
          <View style={styles.line}>
            <CheckText style={styles.handwriting}>{date}</CheckText>
          </View>
        </View>
      </View>

      <View style={styles.row}>
        <CheckText style={styles.label}>Pay to the{"\n"}order of</CheckText>
        <View style={[styles.line, styles.fill]}>
          <CheckText numberOfLines={1} style={styles.handwriting}>
            {recipientName}
          </CheckText>
        </View>
        <View style={styles.amountBox}>
          <CheckText style={styles.handwriting}>
            {renderMoney(Math.round(amount * 100))}
          </CheckText>
        </View>
      </View>

      <View style={styles.row}>
        <View style={[styles.line, styles.fill]}>
          <CheckText numberOfLines={1} style={styles.handwriting}>
            {amountInWords}
          </CheckText>
        </View>
        <CheckText style={styles.label}>Dollars</CheckText>
      </View>

      <View style={styles.row}>
        <CheckText style={styles.label}>Memo</CheckText>
        <View style={[styles.line, styles.fill]}>
          <CheckText numberOfLines={1} style={styles.handwriting}>
            {memo}
          </CheckText>
        </View>
        <Image
          source={require("../../assets/zach-signature.png")}
          style={styles.signature}
        />
      </View>

      <CheckText numberOfLines={1} style={styles.accountDetails}>
        &#9286;
        {checkNumber?.padStart(10, "0") || "0000000000"} &#9286;
        {organization?.routing_number || "111111111"} &#9286;
        {organization?.account_number?.slice(0, 3) || "123"}[HIDDEN] &#9286;
      </CheckText>
    </View>
  );
}

/** The check is a drawing with a set shape, so its text only grows a little. */
function CheckText(props: TextProps) {
  return <Text maxFontSizeMultiplier={1.2} {...props} />;
}

const getStyles = (isDark: boolean) => {
  const printColor = isDark ? palette.slate[300] : palette.slate[700];
  const lineColor = isDark ? palette.slate[500] : palette.slate[400];

  return StyleSheet.create({
    container: {
      width: "100%",
      justifyContent: "space-between",
      gap: 8,
      paddingHorizontal: 16,
      paddingVertical: 14,
      borderRadius: radii.md,
      borderWidth: StyleSheet.hairlineWidth,
      borderColor: cardBorderColor(isDark),
      backgroundColor: isDark ? "#193046" : "#E2ECF5",
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-end",
      justifyContent: "space-between",
      gap: 10,
    },
    fill: { flex: 1 },
    line: {
      minHeight: 24,
      borderBottomWidth: 1,
      borderBottomColor: lineColor,
      paddingRight: 8,
    },
    checkNumber: {
      fontFamily: "check-font",
      fontSize: 14,
      color: printColor,
    },
    label: {
      fontSize: 11,
      fontWeight: "600",
      color: printColor,
    },
    handwriting: {
      fontFamily: "Damion",
      fontSize: 18,
      color: isDark ? "#fff" : "#000",
    },
    amountBox: {
      borderWidth: 1,
      borderColor: lineColor,
      borderRadius: 4,
      paddingHorizontal: 6,
    },
    signature: {
      height: 40,
      width: 60,
      tintColor: isDark ? palette.slate[100] : palette.slate[500],
    },
    accountDetails: {
      fontFamily: "check-font",
      fontSize: 12,
      color: printColor,
    },
  });
};
