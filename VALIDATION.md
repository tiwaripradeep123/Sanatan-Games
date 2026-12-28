# Validation — initial MVP

- Node.js 22.16.0, local integration tests (`npm test`): 3/3 passing.
- Content count, 300 balanced unique 12-name tickets, host access code, server validation, SSE events, late-join rejection, pause/resume, all 60 unique reveals, same-call prize ties, duplicate claims, result history, and persistence across server restart.
- 300 simulated participants joined a room; all 300 opened SSE connections and received the start, clue and reveal events. A 301st player was rejected. Local test only, not a production benchmark or venue network test.
- Browser rendering: Chromium with mock network responses using server-generated room snapshots; host and player screens checked at 320, 375, 390, 768 and 1280 px with no horizontal overflow or JS page errors. This was isolated UI validation, not full browser end-to-end testing (browser direct localhost navigation was blocked by the execution environment).
- Live Supabase archival, public hosting, actual physical phones, production load/security and accessibility audit remain pending. The database schema is supplied but has not been applied.
