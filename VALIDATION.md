# Validation — initial MVP

- Node.js 22.16.0, local integration tests (`npm test`): 3/3 passing.
- Content count, 300 balanced unique 12-name tickets, host access code, server validation, SSE events, late-join rejection, pause/resume, all 60 unique reveals, same-call prize ties, duplicate claims, result history, and persistence across server restart.
- 300 simulated participants joined a room; all 300 opened SSE connections and received the start, clue and reveal events. A 301st player was rejected. Local test only, not a production benchmark or venue network test.
- Browser rendering: Chromium with mock network responses using server-generated room snapshots; host and player screens checked at 320, 375, 390, 768 and 1280 px with no horizontal overflow or JS page errors. This was isolated UI validation, not full browser end-to-end testing (browser direct localhost navigation was blocked by the execution environment).
- Live Supabase archival, public hosting, actual physical phones, production load/security and accessibility audit remain pending. The database schema is supplied but has not been applied.

## v0.2.0

Local Node.js 22.16.0: 4/4 automated tests passed, including the existing 300-player SSE simulation, host participation, private guess selection/change/clear, automatic correct marking, incorrect guess removal, pre-reveal claim rejection, pause/resume and stale-guess rejection. JavaScript syntax checked. Production browser/device rehearsal remains necessary.

## v0.3.0

Local tests cover organizer authentication, logout, role restrictions, singleton automatic room enforcement, manual coexistence, guest joining, timed draws/reveals, pause/resume, guess resolution, restart recovery and automatic finish. Existing regression and 300-player tests retained. Public browser and venue rehearsal remain required.

## v0.4.0

Local Node.js 22.16.0: 6/6 automated tests passed, including the 300-player simulation, default-off guessing, organizer-only settings, clearing pending guesses when disabled, late joining through question ten, closure at question eleven, and reconnect after the cutoff. JavaScript syntax checks passed. Production load testing remains separate.

## v0.5.0

Local Node.js 22.16.0: 6/6 tests passed, including the 100-entry bank, 60-entry balanced random decks, 300 unique balanced tickets restricted to the room deck, legacy IDs, late joining, automatic mode, guessing settings and the 300-client SSE simulation. Public-device and venue rehearsal remain separate.

## v0.6.0

Added integration tests for first-come prize capacity, increasing capacity during a game, rejecting invalid limits and unauthorized changes, default early guessing, disabled Google sign-in and session-scoped organizer access. Railway pre-deploy command runs JavaScript syntax check and the full Node test suite. Live Google OAuth and device-specific share-sheet behavior require separate verification.

## v0.6.1

Added a mock-provider regression test for root callback fallback, restart recovery, invite preservation, session rotation, replay rejection and admin isolation. Railway pre-deployment syntax and test checks remain enabled. Real Google OAuth requires hosted redirect settings and an end-to-end browser test.
