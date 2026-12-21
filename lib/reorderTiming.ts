/**
 * When a held row in a reorderable list lifts, and when the drag takes over.
 *
 * The row lifts from a JS long press, and a native pan gesture then moves it.
 * When the pan activates, it cancels the JS press. So if JS runs late and the
 * two are close together, the row never lifts and the list scrolls instead.
 */
export const REORDER_LONG_PRESS_MS = 400;
export const REORDER_PAN_MS = 520;
