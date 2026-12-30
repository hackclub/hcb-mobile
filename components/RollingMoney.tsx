import { useEffect, useMemo, useState } from "react";
import { StyleProp, StyleSheet, Text, TextStyle, View } from "react-native";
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
// Shared by every copy of the amount, so they all shrink to fit the same way.
const fitProps = {
  numberOfLines: 1,
  adjustsFontSizeToFit: true,
  minimumFontScale: 0.5,
} as const;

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
        {...fitProps}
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

interface RollProps {
  from: number;
  to: number;
  box: Size;
  style: StyleProp<TextStyle>;
  onDone: () => void;
}

/** Measures both amounts, then rolls from one to the other. */
function Roll(props: RollProps) {
  const { from, to, style } = props;
  const [fromWidth, setFromWidth] = useState<number | null>(null);
  const [toWidth, setToWidth] = useState<number | null>(null);

  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <View style={styles.measure}>
        <Text
          style={style}
          onLayout={(e) => setFromWidth(e.nativeEvent.layout.width)}
        >
          {renderMoney(from)}
        </Text>
        <Text
          style={style}
          onLayout={(e) => setToWidth(e.nativeEvent.layout.width)}
        >
          {renderMoney(to)}
        </Text>
      </View>

      {fromWidth !== null && toWidth !== null ? (
        // Mounted only now, so its first frame already has the right widths.
        <RollingLine {...props} fromWidth={fromWidth} toWidth={toWidth} />
      ) : (
        <Text {...fitProps} style={style}>
          {renderMoney(from)}
        </Text>
      )}
    </View>
  );
}

/**
 * Every moving part is drawn as the whole amount with the other characters
 * see-through, not as a separate piece of text. Phones round each piece of text
 * up to a whole pixel, so separate digits end up wider apart than in the
 * resting amount, and it snaps back together when the roll ends.
 */
function RollingLine({
  from,
  to,
  box,
  style,
  onDone,
  fromWidth,
  toWidth,
}: RollProps & { fromWidth: number; toWidth: number }) {
  const isDark = useIsDark();
  const progress = useSharedValue(0);
  const tint = useSharedValue(0);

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
  const samePrefix = oldPrefix === newPrefix;

  useEffect(() => {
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
  }, []);

  const baseColor = (StyleSheet.flatten(style).color ??
    palette.muted) as string;
  const tintColor = readableTextColor(
    to > from ? palette.success : palette.red,
    isDark,
  );
  const color = useAnimatedStyle(() => ({
    color: interpolateColor(tint.value, [0, 1], [baseColor, tintColor]),
  }));

  // The digits line up on the right, so when the amount gets longer or shorter
  // they start where they were and slide over.
  const shift = Math.min(fromWidth, box.width) - Math.min(toWidth, box.width);
  const digitsShift = useAnimatedStyle(() => ({
    transform: [{ translateX: shift * (1 - progress.value) }],
  }));
  const removedShift = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [1, 0], "clamp"),
    transform: [{ translateX: -shift * progress.value }],
  }));
  const fadeIn = useAnimatedStyle(() => ({ opacity: progress.value }));
  const fadeOut = useAnimatedStyle(() => ({
    opacity: interpolate(progress.value, [0, 0.5], [1, 0], "clamp"),
  }));

  const lineProps = { style, color };

  return (
    <>
      <Animated.View style={[styles.layer, !samePrefix && fadeIn]}>
        <Line {...lineProps} text={toText} start={0} end={newPrefix.length} />
      </Animated.View>
      {!samePrefix && (
        <Animated.View style={[styles.layer, fadeOut]}>
          <Line
            {...lineProps}
            text={fromText}
            start={0}
            end={oldPrefix.length}
          />
        </Animated.View>
      )}
      {removed !== "" && (
        <Animated.View style={[styles.layer, removedShift]}>
          <Line
            {...lineProps}
            text={fromText}
            start={oldPrefix.length}
            end={oldPrefix.length + removed.length}
          />
        </Animated.View>
      )}
      <Animated.View style={[styles.layer, digitsShift]}>
        {cells.map((cell, i) => (
          <Cell
            key={i}
            {...lineProps}
            cell={cell}
            text={toText}
            index={newPrefix.length + i}
            growing={growing}
            height={box.height}
            progress={progress}
          />
        ))}
      </Animated.View>
    </>
  );
}

/** The whole amount, with only the characters from `start` to `end` showing. */
function Line({
  text,
  start,
  end,
  style,
  color,
}: {
  text: string;
  start: number;
  end: number;
  style: StyleProp<TextStyle>;
  color: AnimatedColor;
}) {
  return (
    <Animated.Text {...fitProps} style={[style, color]}>
      <Text style={styles.hidden}>{text.slice(0, start)}</Text>
      {text.slice(start, end)}
      <Text style={styles.hidden}>{text.slice(end)}</Text>
    </Animated.Text>
  );
}

/** One position in the amount, rolling through the characters it passes. */
function Cell({
  cell,
  text,
  index,
  growing,
  height,
  progress,
  style,
  color,
}: {
  cell: RollingCell;
  text: string;
  index: number;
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

  const strip = growing ? steps : [...steps].reverse();

  return (
    <Animated.View style={[styles.layer, roll]}>
      {strip.map((char, i) => (
        <View key={i} style={{ height }}>
          <Line
            text={text.slice(0, index) + char + text.slice(index + 1)}
            start={index}
            end={index + 1}
            style={style}
            color={color}
          />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  measure: {
    position: "absolute",
    top: 0,
    left: 0,
    // Wide enough that long amounts don't wrap.
    width: 4000,
    alignItems: "flex-start",
    opacity: 0,
  },
  layer: { position: "absolute", top: 0, left: 0, right: 0 },
  hidden: { color: "transparent" },
});
