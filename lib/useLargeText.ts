import { useWindowDimensions } from "react-native";

/** Whether the person's text size is large enough that rows need more room. */
export const useLargeText = () => useWindowDimensions().fontScale >= 1.4;
