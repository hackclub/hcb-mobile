import { useEffect, useMemo, useState } from "react";
import {
  LayoutChangeEvent,
  StyleProp,
  StyleSheet,
  Text,
  TextStyle,
  View,
} from "react-native";
import Animated, {
  Easing,
  interpolate,
  interpolateColor,
  ReduceMotion,
  runOnJS,
  SharedValue,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withSequence,
  withTiming,
} from "react-native-reanimated";

import { useIsDark } from "@/lib/useColorScheme";
import { useReduceMotion } from "@/lib/useReduceMotion";
import { palette, readableTextColor } from "@/styles/theme";
import { renderMoney } from "@/utils/format";
import { RollingCell, rollingCells, splitMoney } from "@/utils/rollingDigits";

const ROLL_MS = 800;
const TINT_IN_MS = 150;
const TINT_OUT_MS = 500;
const MIN_SCALE = 0.5;
// Room for text that must not wrap or shrink to its parent's width.
const UNBOUNDED = 4000;

interface Size {
  width: number;
  height: number;
}

type AnimatedColor = ReturnType<typeof useAnimatedStyle>;

/**
 * An amount of money that rolls to its new value when it changes on screen,
 * tinted green on the way up and red on the way down. The first amount it gets
 * is shown as is. Give it a `key` when it can switch to a different account.
 */
export default function RollingMoney({
  cents,
  style,
}: {
  cents: number;
  style: StyleProp<TextStyle>;
}) {
  const reduceMotion = useReduceMotion();
  const [current, setCurrent] = useState(cents);
  const [roll, setRoll] = useState<{
    id: number;
    from: number;
    to: number;
  } | null>(null);
  const [box, setBox] = useState<Size | null>(null);

  // Set while rendering, not in an effect, so the new amount is never drawn
  // before the roll to it starts.
  if (cents !== current) {
    setCurrent(cents);
    setRoll(
      reduceMotion
        ? null
        : { id: (roll?.id ?? 0) + 1, from: current, to: cents },
    );
  }

  const isRolling = roll !== null && box !== null && !reduceMotion;

  return (
    <View onLayout={(e) => setBox(e.nativeEvent.layout)}>
      {/* Stays in place during a roll to hold the space and to be what screen
          readers find. */}
      <Text
        numberOfLines={1}
        adjustsFontSizeToFit
        minimumFontScale={MIN_SCALE}
        style={[style, isRolling && { color: "transparent" }]}
      >
        {renderMoney(cents)}
      </Text>
      {isRolling && (
        <Roll
          key={roll.id}
          from={roll.from}
          to={roll.to}
          box={box}
          style={style}
          onDone={() => setRoll((r) => (r?.id === roll.id ? null : r))}
        />
      )}
    </View>
  );
}

function Roll({
  from,
  to,
  box,
  style,
  onDone,
}: {
  from: number;
  to: number;
  box: Size;
  style: StyleProp<TextStyle>;
  onDone: () => void;
}) {
  const isDark = useIsDark();
  const progress = useSharedValue(0);
  const tint = useSharedValue(0);
  const [fromSize, setFromSize] = useState<Size | null>(null);
  const [toSize, setToSize] = useState<Size | null>(null);
  const isMeasured = fromSize !== null && toSize !== null;

  const fromText = renderMoney(from);
  const toText = renderMoney(to);
  const growing = Math.abs(to) > Math.abs(from);
  const { oldPrefix, newPrefix, cells, removed } = useMemo(() => {
    const old = splitMoney(fromText);
    const next = splitMoney(toText);
    return {
      oldPrefix: old.prefix,
      newPrefix: next.prefix,
      ...rollingCells(old.digits, next.digits, growing),
    };
  }, [fromText, toText, growing]);

  useEffect(() => {
    if (!isMeasured) return;
    // `useReduceMotion` already decided; Reanimated only reads the setting once.
    const reduceMotion = ReduceMotion.Never;
    progress.value = withTiming(1, {
      duration: ROLL_MS,
      easing: Easing.out(Easing.cubic),
      reduceMotion,
    });
    tint.value = withSequence(
      reduceMotion,
      withTiming(1, { duration: TINT_IN_MS, reduceMotion }),
      withDelay(
        ROLL_MS - TINT_IN_MS,
        withTiming(0, { duration: TINT_OUT_MS, reduceMotion }, (finished) => {
          if (finished) runOnJS(onDone)();
        }),
        reduceMotion,
      ),
    );
    // Runs once per roll: each one is a new component.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isMeasured]);

  const baseColor = (StyleSheet.flatten(style).color ??
    palette.muted) as string;
  const tintColor = readableTextColor(
    to > from ? palette.success : palette.red,
    isDark,
  );
  const color = useAnimatedStyle(() => ({
    color: interpolateColor(tint.value, [0, 1], [baseColor, tintColor]),
  }));

  // The resting text shrinks to fit its box, so match it at both ends.
  const fit = (size: Size | null) =>
    size && size.width > box.width
      ? Math.max(box.width / size.width, MIN_SCALE)
      : 1;
  const fromScale = fit(fromSize);
  const toScale = fit(toSize);
  const lineScale = useAnimatedStyle(() => ({
    transform: [
      { scale: interpolate(progress.value, [0, 1], [fromScale, toScale]) },
    ],
  }));

  // The digits line up on the right, so when the amount gets longer or shorter
  // they start where they were and slide over.
  const shift = isMeasured ? fromSize.width - toSize.width : 0;
  const digitsShift = useAnimatedStyle(() => ({
    transform: [{ translateX: shift * (1 - progress.value) }],
  }));
  const fadeIn = useAnimatedStyle(() => ({ opacity: progress.value }));
  const fadeOut = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [1, 0], "clamp"),
  }));

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[
        StyleSheet.absoluteFill,
        { overflow: "hidden", justifyContent: "center" },
      ]}
    >
      <View style={styles.measure}>
        <Text
          style={style}
          onLayout={(e: LayoutChangeEvent) => setFromSize(e.nativeEvent.layout)}
        >
          {fromText}
        </Text>
        <Text
          style={style}
          onLayout={(e: LayoutChangeEvent) => setToSize(e.nativeEvent.layout)}
        >
          {toText}
        </Text>
      </View>

      {isMeasured ? (
        <Animated.View
          style={[styles.line, { height: toSize.height }, lineScale]}
        >
          <View>
            {newPrefix === oldPrefix ? (
              <Animated.Text style={[style, color]}>{newPrefix}</Animated.Text>
            ) : (
              <>
                <Animated.Text style={[style, color, fadeIn]}>
                  {newPrefix}
                </Animated.Text>
                <Animated.View style={[styles.overlay, fadeOut]}>
                  <Animated.Text style={[style, color]}>
                    {oldPrefix}
                  </Animated.Text>
                </Animated.View>
              </>
            )}
          </View>
          <Animated.View style={[styles.digits, digitsShift]}>
            {removed !== "" && (
              <Animated.View style={[styles.removed, fadeOut]}>
                <Animated.Text style={[style, color]}>{removed}</Animated.Text>
              </Animated.View>
            )}
            {cells.map((cell, i) => (
              <Cell
                key={i}
                cell={cell}
                growing={growing}
                height={toSize.height}
                progress={progress}
                style={style}
                color={color}
              />
            ))}
          </Animated.View>
        </Animated.View>
      ) : (
        // The first frame, before there are sizes to start from.
        <Text
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={MIN_SCALE}
          style={style}
        >
          {fromText}
        </Text>
      )}
    </View>
  );
}

function Cell({
  cell,
  growing,
  height,
  progress,
  style,
  color,
}: {
  cell: RollingCell;
  growing: boolean;
  height: number;
  progress: SharedValue<number>;
  style: StyleProp<TextStyle>;
  color: AnimatedColor;
}) {
  const { steps, isNew } = cell;
  const travel = (steps.length - 1) * height;

  // Growing amounts roll upward, shrinking ones downward.
  const roll = useAnimatedStyle(() => ({
    opacity: isNew ? progress.value : 1,
    transform: [
      {
        translateY: growing
          ? -travel * progress.value
          : -travel * (1 - progress.value),
      },
    ],
  }));

  const last = steps[steps.length - 1];
  const strip = growing ? steps : [...steps].reverse();

  return (
    <View>
      {/* Gives the cell the width of the character it ends on. */}
      <Text style={[style, { color: "transparent" }]}>{last}</Text>
      <Animated.View style={[styles.overlay, roll]}>
        {strip.map((char, i) => (
          <Animated.Text key={i} style={[style, color, { height }]}>
            {char}
          </Animated.Text>
        ))}
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: "absolute",
    top: 0,
    left: 0,
    width: UNBOUNDED,
    alignItems: "flex-start",
    opacity: 0,
  },
  line: {
    flexDirection: "row",
    width: UNBOUNDED,
    transformOrigin: "left center",
  },
  overlay: {
    position: "absolute",
    top: 0,
    left: 0,
    width: UNBOUNDED,
    alignItems: "flex-start",
  },
  digits: { flexDirection: "row" },
  removed: {
    position: "absolute",
    top: 0,
    right: "100%",
    flexDirection: "row",
  },
});
