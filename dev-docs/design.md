# Design rules

HCB Mobile is hcb.hackclub.com in a native app: the website's look and words,
with the system's navigation, sheets and gestures. When you're not sure how
something should look, open the same page on the website at phone width and match
it. Reach for a shared piece before styling something by hand.

## Color

| Color                   | Means                                                            |
| ----------------------- | ---------------------------------------------------------------- |
| Red (`palette.red`)     | HCB itself, where you are (tabs), unread. Money out, destructive |
| Blue                    | Submit, continue, focus, a person's role                         |
| Green                   | Create, add, send. Money in                                      |
| Orange                  | Needs you, such as a missing receipt                             |
| Muted (`palette.muted`) | Labels, dates, icons, anything pending                           |

- Transaction rows are colored with `rowTints`: green for money in, red for money
  out. Color never says it alone, so the amount keeps its minus sign and the row
  its icon. Other tables have plain rows and show status in a `Badge`.
- Red is never the fill of an everyday button. Sign-in screens are the exception.
- `Text` swaps palette colors for shades that are readable at small sizes. For
  icons, call `readableTextColor` yourself. The swap is keyed by the exact
  palette values, so don't inline or tweak them.

## Layout

- Screens have 20pt side padding (`screenPadding`) and 24pt between sections.
- Content sits on a `Card`: white or dark surface, hairline border, no shadow.
- Corners are small and come from `radii`: 6 for buttons and inputs, 8 for cards
  and tables, 12 for square icon buttons, 18 for sheets. Only badges and shortcuts
  are pills.
- Text sizes come from `typography`. Groups of content get a 20pt heading. Groups
  of settings, fields or months get a small muted one (`<SectionTitle small>`).
- Rows with two lines are 56pt or so, and anything tappable is at least 44pt,
  counting `hitSlop`.
- Never fix the height of something with text in it. Text can be very large.

## Shared pieces

| For                                  | Use                                              |
| ------------------------------------ | ------------------------------------------------ |
| Transactions                         | `TransactionWrapper`                             |
| Shortcuts under a balance            | `QuickActions` + `QuickAction`                   |
| Things you can do to a card or grant | `ActionList` + `ActionItem`                      |
| One small action on a card           | `IconButton`                                     |
| Rows of settings, links, data        | `ListSection` + `ListRow` (`components/ui/List`) |
| A long table in a virtualized list   | `TablePiece`                                     |
| Label and value pairs                | `TransactionDetails`                             |
| Totals over a list                   | `Statset`                                        |
| Picking 1 of 2–4                     | `SegmentedControl`                               |
| Narrowing a list                     | `SearchField`, then `FilterBar`                  |
| Something to know before going on    | `Callout`                                        |
| Receipts                             | `AddReceiptCard`, `ReceiptCards`                 |
| Nothing to show                      | `EmptyMessage`                                   |
| Data didn't arrive                   | `LoadFailed` in a screen, `ErrorHandoff` as one  |
| Form fields                          | `TransferFormUI`                                 |
| A screen in a sheet                  | `sheetOptions` (`lib/sheetOptions`)              |

A failed or offline load must never look like an empty list.

## Buttons

One filled button per screen, except a list whose rows each need something, such
as missing receipts. `blue` (the default) submits, `green` creates or sends,
`secondary` is everything else, `error` is destructive. `primary` is the brand
red, for signing in. Use `size="small"` beside other content.

Destructive actions are red and ask for confirmation.

## Money

`renderMoney`, with tabular figures, at the right edge of a row. The balance comes
first on an organization's page, then its shortcuts, always in the same order.
Pending transactions come before settled ones and are muted.

## Dates

- Format dates with `renderShortDate` and `renderDate`. Pass `{ local: true }`
  for a moment, such as when a donation was made, so a list shows the same day
  as the item's own page. Leave it out for a plain date, such as a
  transaction's, which would otherwise shift by a day.

## Words

- Sentence case everywhere: "Order a card", not "Order a Card".
- Use the website's words: "Freeze", "Burn", "Deposit a check".
- Buttons are verbs. Say what happens: "Submit deposit", "Send invite".
- Errors say what happened and what to do next.
- Empty states say what will show up there, or how to add the first one.
- "Hack Club" is two words.
