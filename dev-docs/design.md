# Design rules

HCB Mobile should feel like a native app that belongs to HCB: system layout and
gestures, HCB's colors and words. Reach for a shared piece before styling
something by hand.

## Color

| Color                   | Means                                                          |
| ----------------------- | -------------------------------------------------------------- |
| Red (`palette.red`)     | HCB itself, where you are (tabs), unread. As text: destructive |
| Blue                    | Submit, continue, focus, selected                              |
| Green                   | Create, add, send, money in                                    |
| Orange                  | Needs you, such as a missing receipt                           |
| Muted (`palette.muted`) | Labels, dates, icons, anything pending                         |

- Red is never the fill of an everyday button. Sign-in screens are the exception.
- Color carries status in a `Badge` or in the amount, not in a row's background.
- `Text` swaps palette colors for shades that are readable at small sizes. For
  icons, call `readableTextColor` yourself. The swap is keyed by the exact
  palette values, so don't inline or tweak them.

## Layout

- Screens have 20pt side padding (`screenPadding`) and 28pt between sections.
- Content sits on a `Card`: white or dark surface, hairline border, no shadow.
- Radii come from `radii`: 12 for controls, 16 for cards, 24 for sheets.
- Rows are at least 54pt tall, and anything tappable is at least 44pt.
- Never fix the height of something with text in it. Text can be very large.

## Shared pieces

| For                           | Use                                              |
| ----------------------------- | ------------------------------------------------ |
| Rows of settings, links, data | `ListSection` + `ListRow` (`components/ui/List`) |
| Label and value pairs         | `TransactionDetails`                             |
| A heading                     | `SectionTitle`                                   |
| Picking 1 of 2–4              | `SegmentedControl`                               |
| Narrowing a list              | `FilterChips`                                    |
| Nothing to show               | `EmptyMessage`                                   |
| Data didn't arrive            | `LoadFailed` in a screen, `ErrorHandoff` as one  |
| Form fields                   | `TransferFormUI`                                 |
| A screen in a sheet           | `sheetOptions` (`lib/sheetOptions`)              |

A failed or offline load must never look like an empty list.

## Buttons

One filled button per screen. `blue` (the default) submits, `green` creates or
sends, `secondary` is everything else, `error` is destructive. `primary` is the
brand red, for signing in. Use `size="small"` beside other content.

Rare or destructive actions go at the bottom as a red row or in a menu, and ask
for confirmation.

## Money

`renderMoney`, with tabular figures, at the right edge of a row. Money in is
green, money out is plain text, and money that hasn't moved is muted. One big
number per screen.

## Words

- Sentence case everywhere: "Order a card", not "Order a Card".
- Buttons are verbs. Say what happens: "Freeze card", "Send invite".
- Errors say what happened and what to do next.
- Empty states say what will show up there, or how to add the first one.
- "Hack Club" is two words.
