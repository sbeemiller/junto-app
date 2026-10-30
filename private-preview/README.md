# Owner-only Sheet preview

Read-only Apps Script proof of concept. Separate from the public GitHub Pages demo. No roster or real meeting data is bundled in these source files.

- Deploy with `access: MYSELF` and `executeAs: USER_DEPLOYING`.
- `requireOwner_` also checks the server-observed Google account before reading data.
- A private deployment file named `Config.gs` supplies `JUNTO_CONFIG` with `ownerEmail` and `spreadsheetId`. Keep it outside this public repository.
- Build `Style.html` from the current app CSS and replace local landscape URLs with a neutral background, so the standalone preview needs no external assets.
- The server reads the existing Sheet through the advanced Sheets API with the existing read-only scope. There are no save functions.
- Frontend rendering escapes Sheet text and accepts only HTTPS source links.
- The public demo’s local data is neither imported nor mixed into the Sheet.

Member access and edits are not implemented in this owner-only test. Do not change the deployment to allow anyone or all Google users without designing and testing member authorization first.

Build with `node private-preview/build.mjs /absolute/tmp/output` after supplying `JUNTO_OWNER_EMAIL` and `JUNTO_SHEET_ID` in the ignored `.env.local`. Local script/deployment IDs are recorded there too. No new dependencies are required.

Run the authorization checks with `node tests/private-preview.cjs`. Google authorization and a successful live Sheet read must still be verified before calling the preview connected.

## Imported meeting metadata

The Meetings tab can supply summary, themes, takeaways, suggested reflection questions, transcript links, next steps, source document ID, document revision, and import time. Imported Gemini content remains pending leader review. Suggested next steps are displayed separately from confirmed commitments. Transcript text stays in Google Docs.

The current preview uses the same read-only Sheet access; it does not directly read original documents or run scheduled imports. See `Planning/google-access.md` for the proposed separate importer and required permissions. Test the card rendering with `node tests/private-preview-cards.cjs`.

## Commitment writes (prepared, not enabled by default)

`Commitments.gs` supplies owner-authorized save, progress, and archive endpoints. They reject all writes unless private configuration explicitly sets `writesEnabled: true`. Requests authenticate the owner, resolve the active member from the Sheet, enforce ownership and valid fields, reject stale versions, lock concurrent app writes, and commit the commitment/progress/history changes in a single Sheets batch. A request ID prevents duplicate progress or creations on retries. User-entered text is written as literal strings, not formulas.

The frontend supports adding/editing commitments, timeframes and partners, binary checkboxes, counted-goal minus/plus controls, progress history, and archive confirmation. A new period should be a new commitment. No data is deleted by archiving. Partner selection is limited to the confirmed active roster.

After the owner approves the permission change, set `JUNTO_ENABLE_WRITES=true` in the ignored `.env.local` and rebuild. The builder then emits the `spreadsheets` scope instead of `spreadsheets.readonly`, while retaining owner-only deployment access. That Google scope permits spreadsheet editing across the authorized account; code restricts writes to the configured group Sheet. Re-deploying requires the owner to review Google's updated authorization request. Do not claim saving works until a live create, progress change, edit, refresh, and archive have been verified against the Sheet.

Direct manual Sheet edits can bypass app rules and the Apps Script lock. Prefer the app for commitment updates; refresh before changing a record that was edited directly.

Checks: `node tests/commitment-writes.cjs` and `node tests/private-preview-commitments.cjs`.
