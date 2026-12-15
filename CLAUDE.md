# CLAUDE.md

## Testing PRs on EAS cloud simulators

Claude can test a PR by publishing its JS as an EAS Update and running it on an
EAS cloud simulator through the Expo MCP tools.

### Simulator budget: be conservative

The account gets only **60 simulator minutes per month**. Every session counts.

- Prepare everything before booting: read the PR diff, decide exactly which
  screens to visit, and publish the update first.
- Start sessions with `maxDurationMinutes` 6–8 and `maxIdleTimeMinutes` 2.
  Call `simulator_stop` as soon as you have what you need.
- Test on iOS only unless the PR is Android-specific or the user asks for both.
- Take screenshots only where they show something the user needs to review;
  tap known coordinates (below) without screenshotting first.
- Never start a second session to retry something you could fix in the first.
  Target 3–5 minutes per PR.

### One-time setup (already done)

- `eas.json` has a `development-simulator` profile (the dev client with
  `ios.simulator: true`). Find the latest build with `build_list`
  (`buildProfile: development-simulator`, `status: FINISHED`, per platform).
  Rebuild only when a PR changes native code or dependencies (the update's
  runtime version must match the build's, policy `appVersion`).
- The cloud environment has an Expo token saved as a network secret for
  `api.expo.dev`; run EAS CLI with `EXPO_TOKEN=proxy-injected`.
- The test account's email is in the `HCB_TEST_ACCOUNT_EMAIL` environment
  variable. Its login codes are forwarded to the Gmail connector's inbox.

### Per-PR flow

1. Check out the PR branch and run `npm ci`.
2. Publish the update to a per-PR branch. **Never** use `npm run publish:update`
   or the `production` channel: those ship to real users.

   ```bash
   EXPO_TOKEN=proxy-injected npx -y eas-cli@latest update --branch pr-<number> --platform ios --environment development --message "PR <number>" --non-interactive --json
   ```

   Note the `group` id from the JSON output.

3. `simulator_start` with the `buildId` and
   `openUrl: exp+hcb-mobile://expo-development-client/?url=https%3A%2F%2Fu.expo.dev%2Fdfc97c77-31b1-4267-896f-9472c87f166c%2Fgroup%2F<group-id>`,
   and tags `pr-<number>`. Booting takes ~90s; poll `simulator_get`.
4. Log in (iPhone 17, points):
   - Dev menu sheet: tap Continue (201, 798), then close X (361, 419).
   - Tap Log In (201, 812), allow the sign-in sheet: Continue (284, 515).
   - Wait for the web page, type `$HCB_TEST_ACCOUNT_EMAIL` into the focused
     field, tap Continue (326, 423).
   - Search Gmail for `from:hcb@hackclub.com newer_than:10m`, type the 6 digits
     of the code, tap Continue (326, 370), then Connect (201, 488).
   - Notifications prompt: Don't Allow (127, 518).
5. Visit only the screens the PR changes, then stop the session and report
   screenshots plus the session's `dashboardUrl` (it has a recording).
