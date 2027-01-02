# Sanatan Games — Bhakti Tambola

> **License — public source, restricted reuse.** New project-owned material is subject to the [Sanatan Games Proprietary, Source-Available License](LICENSE). Public viewing and personal, noncommercial evaluation are allowed; unauthorized competing deployments, commercial reuse and redistribution of protected new material require separate written permission. Previously Apache-2.0-licensed material retains its existing rights, and third-party license terms remain in effect. See [historical Apache license](LICENSE-APACHE-2.0.txt). This is not an open-source license for new material.


A responsive HTML, CSS and vanilla JavaScript web application with a Node.js 20+ backend. No npm runtime dependencies or build step. The first game uses 60 names, 12-name balanced tickets, host-controlled clue/reveal, manual marking, server-verified prizes, QR joining, live projector, and guest score history. All play is free, with no wagering.

## Run locally

```sh
npm test
npm start
```

Open http://localhost:8080. Create a room in a host browser; open another browser/private window to join as a player (one guest identity per browser profile). On a shared Wi-Fi network, use the host computer's LAN IP in the browser rather than localhost; QR codes use the current public origin. Test Wi-Fi isolation and firewall access. Never expose an unsecured development server to the public internet.

## Deployment

Use a **single persistent Node.js instance** with a mounted volume for `DATA_DIR`, HTTPS, and a reverse proxy that allows streaming responses (disable buffering, set idle timeout > 30 seconds). Cloudflare can provide DNS/HTTPS/proxy in front of the Node origin; this Node process cannot be deployed unchanged to Cloudflare Workers/Durable Objects. A container or Node hosting service with persistent disk is required. No autoscaling or replicas with the file store. Railway uses native Node.js (Railpack). An optional container recipe is available at `deploy/Dockerfile`; build from the repository root using `docker build -f deploy/Dockerfile .`. Set secrets through the host, not GitHub or chat.

```sh
cp .env.example .env
# edit values locally
node --env-file=.env server.js
```

Production requires `NODE_ENV=production`, `HOST_CODE` (long random organizer secret) and `APP_ORIGIN` (exact HTTPS origin). Set `MAX_PLAYERS` (default 300) after rehearsing on actual hardware; not a guaranteed capacity. Persistent state includes hashed random guest session credentials, room state, ticket marks and results. Back up the volume and restrict access. Do not delete it while guests still need their history. Room codes are discoverable; avoid personal information in display names. Public deployment should add edge rate limiting for creation/join, retention/deletion controls and stronger authenticated host accounts before wider use. A guest can lose identity by clearing cookies or moving devices; registered accounts and multi-device linking are not implemented.

## Optional Supabase history archive

Existing project: `mandir-games`, URL `https://likktejuvgcitlidsegb.supabase.co`. Apply `supabase/migrations/001_game_history.sql` using the Supabase SQL editor or a controlled migration workflow. This creates server-only tables for profiles, sessions and results with RLS, plus a transactional, idempotent archive function. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` (server-only; never a publishable key). Finished sessions are queued in local state and retried on transient failures. The local volume remains authoritative for guest identity and active rooms; this is not a cross-instance state backend. Migration and actual remote archive integration have not been run or validated on the live project. If enabled, check server logs for archive errors and inspect game_results after a round. No real accounts, OAuth, public leaderboards or automated data deletion are included yet.

## Game rules

- 12 unique names: 5 Bhagwan, 5 Bharat, 2 world; shuffled positions. No duplicate ticket combinations within a room.
- Host starts once players join. Late joining is closed, existing players may reconnect. Draw then reveal. Server rejects invalid/uncalled marks and false claims. Host may pause/resume/finish. Players can share a prize when they claim on the same revealed call; no later claims for that prize. After a successful claim, existing marks lock to preserve award integrity. Each award earns 100 XP; luck-based XP is not a measure of religious knowledge.
- Host and projector display the same live state. Guests may reload and reconnect. The projector can be opened from the host dashboard. History is stored after finish.
- Content and transliterations are original starter material; temple committee should review all 60 names and clues before use.

## Structure and extension

- `public/`: responsive UI, no frameworks, same-origin fetch + Server-Sent Events (SSE).
- `server.js`: HTTP API, guest sessions, room lifecycle, live broadcast, server validation.
- `games/tambola/`: game module, content, ticket generation, scoring and claim rules. Add future modules through registry; shared lifecycle exists, but a new game also needs its own action validation/snapshot/UI integration. Do not treat current Tambola-specific routes as a universal plug-in API.
- `lib/`: persistence, QR and optional database archiving.
- `supabase/migrations/`: optional long-term SQL schema.
- `tests/`: automated server integration checks and concurrency simulation.

## Before temple use

Rehearse on iPhone and Android, confirm actual internet/mobile coverage, test 300 simultaneous participants on deployed hardware, check reconnect and host recovery, confirm projector and accessibility, agree on tie rules, and review temple committee content/privacy approval. For multiple hosts, use separate host accounts/roles in a future release. The host can recover by reopening the same room on the original browser; separate co-host credentials are not implemented.

Third-party QR generator: vendored QRCode for JavaScript by Kazuhiko Arase (MIT header in sources), as modified in qrcode-terminal 0.12.0 (Apache-2.0 license in `lib/vendor`).

## v0.2.0 — Host participation and early guesses

Before starting, the organizer may select **Play along** and enter a nickname to receive a unique ticket. Switch between **Host dashboard** and **My player ticket** on the same device; controls remain available in the ticket view. The organizer counts toward room capacity and earns prizes under the same rules as other players. While a clue is open, each player can select one unrevealed name on their own ticket, change it, or tap again to clear it. A correct guess automatically marks that name when the host reveals the answer; an incorrect guess is cleared. Players can still mark revealed names manually. Guess selections are private and never count toward a prize before reveal. Existing room data is compatible; hosts can opt in only during the lobby.

## v0.3.0 — Organizer area and automatic rooms

Open `/admin` directly and sign in with your existing host access code. The public homepage has no organizer link or host form; the organizer API verifies server-side authentication. Organizer sessions expire after 12 hours. The organizer can manage rooms from the same browser or another authenticated browser. Keep the access code private; the route name alone is not a security measure.

Create a manual or automatic room, and share its usual QR/link. An automatic room starts its countdown when the first player joins (default 120 seconds), then alternates a clue (20 seconds) with a reveal/claim window (15 seconds). All durations are adjustable. The server keeps the game moving without an organizer browser and stores the next scheduled time in persistent room state. Pause, resume, start now, and finish/cancel remain available to organizers. There can be only one unfinished automatic room, including a paused room or lobby; manual rooms may coexist. After all 60 answers and the final claim window the room finishes. A new automatic room must be created by an organizer; there is no recurring unattended room creation. Restart recovery advances one step at a time rather than skipping missed clues. Keep the Railway service online and on a single replica.

## v0.4.0 — Calm play and organizer dashboard

Tap-to-guess is now off by default, including existing rooms without an explicit setting. Enable it in Game settings while creating a room, or in the authenticated host's Game settings panel during a game. Turning it off clears pending guesses but preserves already marked answers. Players can join manual or automatic games through the tenth revealed answer, until question eleven begins; late arrivals can mark matching previously revealed answers from the call history. Existing players can reconnect even after joining closes. Finished games are collapsed in a dedicated dashboard section, while active games remain visible. Automatic timing fields are shown only for automatic rooms.

## v0.5.0 — Expanded question bank

100 active questions: 50 Bhagwan, Itihasa and devotional figures; 45 sacred places in Bharat; 5 overseas sites (BAPS Akshardham USA, Pashupatinath, Janaki Mandir, Muktinath and Angkor Wat). New rooms randomly select 30, 27 and 3 respectively, for 60 distinct answers per game. New tickets contain 6, 5 and 1 answers from that room's deck, including already revealed answers for late joiners. Retired international entries remain available to existing rooms and saved tickets. Individual questions may repeat across games, but the subset and order are randomized. Existing rooms retain their original decks. Review clues with temple organizers before play.

## v0.6.0 — Early guesses, winners per prize, sharing and optional accounts

New rooms enable tap-to-guess by default; organizers may turn it off. Existing room preferences are preserved. One winner per prize by default; organizers can set 1–20 winners per prize at creation or during play. Valid claims fill slots in submission order, even on later calls; duplicate claims are rejected and already-awarded prizes cannot be removed by lowering the cap. Older rooms with multiple awarded winners retain those awards.

Share invites through the native share sheet or WhatsApp. Achievement messages and downloadable 1080×1920 status/story PNGs omit the player's nickname and room code. The user chooses where to post; no automatic social-media publishing is attempted.

Google sign-in remains optional and disabled until configured. In Google Cloud create a Web OAuth client and register https://likktejuvgcitlidsegb.supabase.co/auth/v1/callback as its authorized redirect URI. In Supabase Auth, enable Google with that client ID and secret; set Site URL to https://sanatan-games-production.up.railway.app and allow https://sanatan-games-production.up.railway.app/auth/callback. Set SUPABASE_AUTH_URL to https://likktejuvgcitlidsegb.supabase.co, SUPABASE_PUBLISHABLE_KEY to the project's publishable key, and GOOGLE_SIGNIN_ENABLED=true in Railway. Keep the Google secret in Supabase, never GitHub. Test Google consent and callback before promoting sign-in. The application uses PKCE and server-verified Supabase identity, then a rotating HttpOnly local session. Google accounts link to the guest profile on first sign-in; subsequent logins recover the linked profile from durable local storage. Existing guest data is not automatically merged into an already-linked account. Google accounts do not confer organizer privileges. Organizer permissions are session-scoped and existing organizers must sign in again after upgrade. Guest play remains available. Google login has not been tested with live credentials; do not enable until configuration is complete. Authentication does not replace the need for a durable storage backup and privacy/retention review.

## v0.6.1 — Compact room and OAuth recovery

Host board and Player ticket sit beside the room count, with shorter single-row controls. Pause is removed from the UI; Resume remains for previously paused rooms. Guessing retains visual selection instead of instructional text. Google callbacks are accepted at /auth/callback and the production root only with a valid browser-bound PKCE flow; the verifier survives a restart and expires after ten minutes. Logs omit codes and tokens. Hosted Supabase Site URL and allowed redirect URLs must still point to production. Guest play remains available.

## v0.6.2 — Google organizers

Google sign-in from the organizer page returns to /admin. The server grants 12-hour, session-bound organizer access only to verified Google identities pinned by Supabase user UUID and Google provider subject in GOOGLE_ADMIN_IDENTITIES. Identity pins are configured in Railway, not public source or browser metadata. Signing out of organizer access revokes the grant. Existing Google sessions need a fresh sign-in; the host access code remains a fallback. Additional Google administrators can be added to the server allowlist after identity verification. No self-service administrator editing is enabled.

## v0.7.0 — Box Breathing and My Sanatan Journey

Open `/practice/box-breathing` for an independent solo activity, or `/journey` for personal progress. The default rhythm is 5 seconds per phase, 5 rounds (100 seconds). Inhale/exhale can be 2–6 seconds, holds 0–6 seconds, and rounds 1–15. Audio is opt-in; reduced motion and pause when the tab is hidden are supported. Do not treat completion as a measure of breathing ability or health. The browser runs the animation; the server checks ownership, minimum elapsed time and duplicate completion requests, not actual breathing. The first completed practice each UTC day earns 20 XP; further practices still count toward private milestones. Tambola prize XP is derived from existing finished rooms, not copied into the ledger, so it is counted once.

Practice sessions, XP events and preferences use the existing persistent state file and guest/Google-linked profile. No new Supabase schema or secrets are needed for this version; long-term database migration is deferred. Guest activity history is not silently merged into an already linked Google account. Existing Google authentication settings are unchanged. No public breathing leaderboard or competitive breath-holding rewards. Personal progress is private to the current session. Back up the mounted volume and review retention/deletion policies before broad public use. Run `npm test` (includes practice API and reward tests).

## v0.7.2 — Owner-managed administrators

Configure `GOOGLE_ADMIN_OWNER_IDENTITY` with the verified Supabase UUID and Google provider subject separated by a colon, and `GOOGLE_ADMIN_OWNER_EMAIL` with its display email. Only this pinned Google identity, with a valid organizer session, can open Manage administrators on `/admin`. The owner can add a Gmail address, share the ordinary organizer link, track pending or active enrollment and revoke invited Google access. Enrollment requires verified Google UserInfo matching the invited email and immutable Google subject. Invitations and identity pins persist in the existing state file. The owner and separately configured identity pins cannot be removed through this panel. Access-code authorization is separate; keep the code private. No invitation email is automatically sent. No new database migration is required.

## v0.7.4 — Trusted custom domains

`APP_ORIGIN` remains the canonical OAuth callback origin. `APP_ALLOWED_ORIGINS` optionally lists additional exact, comma-separated first-party origins (HTTPS in production), for example `https://sanatan.games,https://sanatan-games-production.up.railway.app`. Browser POST requests from other origins remain rejected. This allows practice, game, and organizer writes on a verified custom domain without requiring a simultaneous OAuth configuration migration.

## v0.8.0 — Sanatan learning library

New routes: `/learn`, `/learn/shlokas`, `/learn/kids`, `/learn/daily` and `/admin/content`. Nine starter lessons cover two verified traditional morning prayers, gratitude, family activities and devotional symbols. A correct quiz answer (or self-confirmed activity without a quiz) awards 15 XP once per lesson through the existing reward ledger. Daily suggestions rotate, but revisiting does not award duplicate XP. No child photos, recordings or personal stories are collected. Sanskrit audio is not included pending reviewed recordings.

Content is stored in the existing Railway persistent data directory (`state.json`, `learning-media/`). No database migration or new hosting service is needed. Verified Google organizers can save private drafts, attach PNG/JPEG/WebP/PDF (6 MB per file, 120 MB media cap), and import from a configured Drive folder; only the pinned Google owner may publish or unpublish. Edits remain drafts until published. PDFs are downloaded, images displayed, and plain text lessons rendered without HTML. Review rights, accuracy, age suitability and attribution before publishing. Original private files and Drive credentials must never be committed to the public repository.

For optional direct Drive import, enable the Google Drive API in a Google Cloud project, create a dedicated service account, share only the intended learning folder with that service account as Viewer, and set secret environment variable `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON` plus `GOOGLE_DRIVE_LIBRARY_FOLDER_ID` in Railway. Use a dedicated folder (not a personal Drive root). The importer uses read-only scope and enumerates only the configured folder tree. If not configured, manually download approved files from Drive, then upload to saved drafts. Never change the whole Drive folder to public. Direct import supports native Docs (plain text up to 4,000 characters), PNG/JPEG/WebP and PDF (up to 6 MB), and imports drafts only. It is not automatic sync or OCR. Supabase migration, curated audio, full Ramayana conversion, image-based matching and family accounts remain future work.

## v0.9.0 — Brand, navigation and community foundation

Uses the owner-provided Hanuman logo as an optimized local WebP (180×165 px), a cropped header icon, browser favicon and social preview image. Retains the original Play · Learn · Grow tagline. Shared desktop navigation and mobile bottom tabs link to Home, Play, Learn, Connect and Journey; Account is accessible from the header. Live-room navigation is hidden to avoid interfering with games.

Shape Sanatan (`/community/ideas`) allows adult Google-account holders to submit suggestions and upvote other members' published suggestions once, or withdraw a vote or their own suggestion. Verified Google organizers moderate private pending submissions; only the pinned owner marks roadmap commitments. The public board never returns email addresses, names, voter IDs, or internal notes. No sample votes are fabricated. `/admin/community` includes aggregate counts and review tools, not email addresses. No unrestricted messages or public child profiles.

`/account` lets signed-in adults choose five optional email categories, frequency, skip, or unsubscribe all. Defaults are off, consent changes are recorded privately in the existing persistent store with version and timestamps, and an email address change withdraws consent. Verified email comes only from the trusted Google identity response; existing accounts may need to reauthenticate. Email delivery is deliberately disabled: configuring a provider, sender authentication, unsubscribe delivery flow, privacy/parental-consent legal review, and scheduling is a separate release. No emails are sent, no existing users auto-enrolled. `/privacy` explains current behavior; it is not a complete legal privacy policy. Private family circles, shared challenges, full analytics and communications sending remain future milestones.

## v0.10.0 — Responsive brand, practice and optional telemetry

The full logo is now contained at every breakpoint, without circular clipping, image translations or duplicate embedded lettering. `/practice/alternate-nostril` adds Anulom Vilom, with left-in/right-out/right-in/left-out, 4-second inhale and exhale, five rounds by default, no breath holds, adjustable timing, mute, pause and stop, and night mode. Night mode is a dim on-screen practice view, not a physical screen-off or background playback feature; hidden tabs auto-pause. Both practices retain separate settings, histories and first daily completion rewards of 20 XP. Existing box breathing data remains compatible.

Optional analytics is separately off by default and available only for signed-in adults who affirm consent at `/account`. It records coarse section and viewport buckets, broad OS/browser/device categories, and counts of distinct opted-in accounts per UTC day. It does not store raw user-agent strings, IP addresses, exact device fingerprints or precise location in analytics. Daily pseudonymous deduplication and counts are pruned to a rolling 30-day window on analytics activity or dashboard access. `/admin/analytics` is owner-only and shows aggregate counts; account-days are not unique monthly users or unique devices. No third-party trackers or email delivery are added. Existing operational logs remain subject to hosting policies. No database migration is required.

## Coloring resource library

Public catalog: `/learn/coloring`. Individual permanent Sanatan.games links, search, topic and age filters, recent and most-downloaded sort, previews when available, and direct file downloads without sign-in.

Use a **dedicated restricted Google Drive folder**, not a mixed or personal folder. Place only material approved for public distribution there, including nested folders. Rename files using `Title__Tag+Tag__4-8.pdf`; supported extensions PDF, PNG, JPEG, WebP. Use `All`, `10+`, or an age range. Files without a valid convention get a readable title, Uncategorized tag and unspecified age. Owner can override or reset metadata from Content Manager.

One-time setup: enable Drive API, create a read-only service account, share only the approved folder with that account as Viewer, and store its JSON key securely in Railway as `GOOGLE_DRIVE_SERVICE_ACCOUNT_JSON`. The optional `GOOGLE_DRIVE_COLORING_FOLDER_ID` is the initial source only until the owner saves a folder. At `/admin/content#coloring-settings`, confirm the folder is approved for public distribution, enable automatic publishing and save. Only the pinned owner can change settings, override metadata or trigger Sync now. Automatic sync checks every 30 minutes while the server runs; the admin screen shows progress and last success. Changing/disabling the source hides its indexed sheets; previous manual publications remain unless superseded by an indexed file with the same recorded source. The old per-file coloring Drive browse/import actions are removed. The separate general lesson importer remains unchanged.

The app verifies the root and recursively lists up to 200 supported files with depth and request bounds. It rejects incomplete listings; 6 MB per file and 120 MB total original-file cache limits apply. New or modified content is copied atomically to the persistent private volume, and only the last successful catalog is served. Files removed from a successful scan are unpublished, and unreferenced generated cache files are cleaned up, not source files. Drive errors preserve the last successful catalog for the same enabled folder; disable the source if it must be withdrawn immediately. Images preview inline; PDF thumbnails use Drive-generated thumbnails when available, otherwise a PDF placeholder. The public never sees the source URL, Drive IDs, credentials or thumbnail URLs. Counts are aggregate completed download responses, not unique users. Existing legacy manual sheets remain compatible with their URLs; matching imported sheets keep their existing ID and are hidden from the old manual listing. No child-level download telemetry or YouTube integration.

### Google sign-in recovery and coloring access

Google organizer sign-in can return directly to `/admin/content`. If a guest browser contains activity and the selected Google identity already has its own profile, the first attempt reports that conflict; an explicit retry with the existing account preserves the separate guest session in a secure, HTTP-only browser cookie and restores it on Google account sign-out. Neither profile is merged or deleted, and guest organizer grants are cleared. Google accounts without a verified organizer grant cannot access content settings. The content manager shows the coloring source first and offers a direct Drive-folder link even when server-side Drive access is not configured. The public coloring catalog is also linked from the homepage.

## v0.11.0 — New home, festivals, adult accounts and one hosted game at a time

- **Accounts are for adults.** `/auth/google` first sends people to `/signin`, which asks for a birth month and year plus consent. Only the result is stored: `adultConfirmedAt` on the account, or a 24-hour mark on a browser that did not pass. Existing accounts are asked once. The month and year are never stored or logged.
- **Hosting.** Rooms that others join by code (Bhakti Tambola, online Moksha Patam, Guess the Bhagwan) need a signed-in adult, one open room per person across all games (`lib/hosting.js`). Guests join by code. Solo and pass-and-play stay open to everyone. When Google sign-in is off, the organizer code still creates Tambola rooms.
- **New pages.** `/play/today` (five questions, the same for everyone that day), `/play/kite-quiz`, `/play/bhakti-tambola`, `/festivals`, `/festivals/makar-sankranti`, `/festivals/makar-sankranti/kite` (printable), `/learn/shlokas/<lesson id>` (one shloka lesson), `/festivals.ics`, `/robots.txt`, `/sitemap.xml`. Festival dates live in `lib/festivals.js` and need a review each year; Diwali 2027 stays out of the calendar file until its date is confirmed.
- **Days follow the visitor.** The `sg_tz` cookie holds the browser's time zone, so streaks and daily limits change at local midnight.
- **Festivals follow a chosen place.** People pick a time zone once, on Home, a festival page or `/account#festival-place`; the device's zone is the preselected guess. `sg_festival_tz` carries it to the server. `INDIA` in `lib/festivals.js` lists the dates that differ in India, and `/festivals.ics?place=india` downloads them. Holi 2027 in India stays unconfirmed because the government list and panchangs differ.
- **Deleting an account** at `/account` removes personal data and shows the person as "Former player" in shared games. The Supabase sign-in record is queued in `authDeletions` and removed only when `SUPABASE_SECRET_KEY` is set on the server.
- **Daily copies.** `DATA_DIR/backups/` keeps seven dated copies of `state.json`. They sit on the same volume, so they help undo a bad change but do not replace an off-volume backup.
- Fonts (Baloo 2, Mukta) are self-hosted under the SIL Open Font License; see `public/fonts/OFL-LICENSES.txt`.

## Staying signed in and guest history

- `/signin` offers "I have an account" first (`existing=1`), which skips the age question. The callback refuses any account without `adultConfirmedAt` and sends new people to the age step; no account is opened before it.
- A sign-in may take up to 60 minutes. The callback never opens a guest session, so a page loaded twice cannot replace the sign-in cookie. Sessions last 30 days and renew while people keep visiting. Organizer access still ends after 12 hours. A Private tab forgets every cookie when it closes.
- Signing in to an existing account from a browser with guest history shows "Add this to your account?". `lib/guest-merge.js` moves games, points, practice, lessons and hearts, keeps the daily point limits, and deletes the guest profile in the same step so it cannot be added twice. "No, not mine" leaves the guest history for the next sign-out. A first sign-in still turns the guest into the new account directly.

## Guess the Bhagwan pictures and timer

Clue pictures are familiar illustrations: some drawn for this site, some from Microsoft Fluent Emoji (MIT). `lib/clue-art.js` says which is which, only listed files are served, and the licence is at `/clues/LICENSE.txt`. Names use the respectful form (Maa, Bhagwan, Ji, Dev, Rani). The server owns the deadline: it scores the round and reveals the answer when time runs out, or as soon as everyone has answered.

Each question has three choices. Today's five and the kite quiz use the same pictures, box and celebration (`public/burst.js`).

## Shloka lessons

Every shloka is one lesson with the same layout: a script choice, the shloka shown once, and its meaning. Tapping a line shows that line's meaning. A new shloka needs only content, added in the Content Manager (`/admin/content`) under the Shlokas category: the Sanskrit verse, its English letters, the whole meaning, and optionally "Shloka languages and line meanings". Write those with one line for each part of the verse; saving explains any mismatch. A language button appears once its text exists. Choosing Nepali keeps the Devanagari shloka and shows the meaning in Nepali. `lib/shlokas.js` holds the shared shape. Have a knowledgeable person check each script and translation before publishing.

## New Year 2027

`public/newyear.js` swaps the main Home tile on the visitor's own December 31 (countdown) and January 1 (greeting and party popper), and runs the card maker at `/new-year`. The date comes from `SanatanDay.today()`. Cards are drawn in the browser; names and wishes are never sent to the server. The tile turns itself off on January 2 and the Home link to the cards after January 7. There is no stored data, so reverting the commit removes everything.

### New Year Sankalp

`/sankalp` (`public/sankalp.js`) is for adults' year-long resolutions: pick up to five, or write your own, pour water on a plant and send a wish card. Each resolution can be ticked once per local day and shows how many days it was ticked; the first tick of a day opens one flower. Flowers are never taken away and missed days are not shown. Everything lives only in `localStorage` (`sg-sankalp`) and is never sent to the server, so clearing browser data removes it. Home shows eight common resolutions to select from New Year's Eve to January 14, 2027, on the visitor's own date, and passes them on as `/sankalp?pick=<id>,<id>`. Once a plant is growing, that tile shows the plant instead. The Practice page links to it all year.

### Reactions while waiting

Players waiting in Moksha Patam, Guess the Bhagwan and Bhakti Tambola can tap emojis or chants (Jai Shri Ram, Radha Radha, Jai Jagannath, Har Har Mahadev, Jai Mata Di). The list is fixed in `lib/reactions.js` and there is no free text. Each person can send one every 1.8 seconds. Reactions are kept in memory for a few seconds and never saved. In Guess the Bhagwan they are hidden from anyone still choosing an answer, and in Tambola chants wait until the reveal, because a chant can give the answer away.

## Story cards

Finishing a game, Today's five, a lesson or a breathing practice lets a player pick one of four short stories and keep it in `/stories`. Stories from what was just played are offered first. A player can pick two a day, and a picked story gets a star; a pick that is not used waits, and winning makes no difference.

Anyone can also read straight from the book, with no game and no daily limit. Stories open in the order of `CARDS`, skipping ones already picked, and opening one keeps it (`POST /api/cards` with `read`). `storyStars` records which stories were picked after playing.

The 24 cards, with their pictures and text, are in `lib/cards.js`. Pictures are familiar objects from `public/clues`, never deities. Have a knowledgeable person read any story before it goes live.

Guess the Bhagwan now saves each player's result when the game ends (25 XP for taking part, up to 35 a day), and Today's five saves the first try of each day (15 XP). Both appear in My Journey. Picks and results are kept in `state.json` (`storyCards`, `storyStars`, `cardOffers`, `bhagwanResults`, `dailyResults`), move with a guest who signs in, and are removed when an account is deleted.

Makar Sankranti adds three festival cards on its own page: read the story, finish the kite quiz, and make something. They can be earned at any time and do not use up a daily pick. `EXTRA` in `lib/cards.js` holds them.

## Child profiles

One phone, several players. A signed-in adult adds up to six children on `/family`; a child has a nickname, a picture and a starting level, and no login. `/players` asks "Who is playing?". Code: `lib/family.js`, `public/family.js`, pictures in `public/faces`.

- **Behind a switch.** See "Features being tried" below. It starts as admins only. Opening it to everyone is a launch decision that needs a check of children's privacy law (COPPA in the United States, the DPDP Act in India) and a decision on whether the signed-in adult's tick box is enough consent. The site cannot send email, so there is no confirmation email step. Switching it off hides the children and keeps their progress.
- **A child is a profile.** Points, lessons, story cards, daily results and games are stored under the child's own profile id, so nothing else needs to know about children. The session points at whoever is playing, and `grownUps` remembers the adult behind it.
- **PIN.** Child to child is one tap. Going back to the adult needs the four-number PIN, with a ten-minute wait after five wrong tries. Someone who forgot it signs out and signs in with Google again.
- **While a child plays** the account, hosting, community and organizer pages and their APIs are closed on the server. Other players in a room see the picture's name, not the nickname.
- **Wrong face?** For 15 minutes after Today's five, a lesson or a practice, "Saved for ..." can move the result to another player.
- **Deleting.** An adult can delete a child at any time, deleting the adult's account deletes their children, and a child nobody has played as for 365 days is removed. Daily copies follow within seven days.
- The sankalp and the Today streak still live in the browser, now under one key per child.
- Changing what is kept about a child means a new `NOTICE` version in `lib/family.js` and new wording in `public/family.js` and on `/privacy`.

### The same shloka at three levels

`/learn/path` is a child's own page: each shloka in `lib/shloka-path.js` is four steps, one per line. `listens` taps a picture for one word, `reads-a-little` finds the missing word and `reads-well` picks the line's meaning. The level comes from the child's profile. Finishing all four steps completes the shloka lesson once (15 XP). A grown-up with children sees the words, a thought and a question for home inside the normal lesson.

- To add a shloka, publish it in the Content Manager and add an entry with the same id to `SHLOKAS`. Pictures are `public/faces/word-*.svg`. Ask a knowledgeable person to check the words and meanings.
- Words are read aloud by the phone's own Hindi voice. It is not a trained Sanskrit voice; a phone without one shows "Say it out loud together". Recorded chanting would be better.

### A second grown-up

On `/family` a grown-up can send one invite at a time. The link is `/family#invite=<code>`: the code sits after the `#`, so it never reaches server logs, only its fingerprint is stored, and it works once within 48 hours. Before accepting, the other person sees only who sent it. They sign in with their own Google account, tick a box and choose their own PIN. Both then see the same children, including ones added later, and never each other's own progress. The adult who added a child (`child.adults[0]`) is the only one who can delete that child or invite others; either adult can stop sharing. If that adult deletes their account, the other keeps the child. While the switch is on admins only, only another admin can accept an invite.

## Moksha Patam boards

There are two boards: Moksha Patam (54 squares) and Lotus Pond (28 pads, for kids). `lib/moksha.js` holds the links and rules; `public/moksha-boards.js` holds the drawing, with a searched path for every snake and ladder so that none crosses a number, a name or another path. Change both together: `tests/moksha.test.js` checks that they agree and measures the gaps. The 36, 64 and 100 square boards are retired. A room that began on one keeps its links and can be finished, and its rematch uses the 54-square board.

## One screen Play page

`/play` can show one page with the game, the players, the options and the start button together (`public/play.js`, `public/play.css`). It is behind the `one-play` switch and starts as admins only; `tests/play-browser.cjs` covers it in a real browser. While it is on, the game setup pages and the Home posters lead to `/play?game=moksha|guess|tambola`. Links with a room or a code still open the game itself.

The page creates games through the same addresses as before and adds no server data. The last setup of each game is kept in the browser under `sg-play`, and each child has a separate one (`sg-play:<child id>`). Children are saved in it by id, never by name. A child sees no hosting choices. If two games on one phone are unfinished, the page asks which one to end before starting a third.

## Features being tried

The owner has a "Features being tried" panel at `/admin`. Each feature is off, admins only or everyone, and a change takes effect at once. `lib/features.js` lists them, each with a `start` that applies until the owner saves a choice; the choice is saved in `state.json` under `features`. Admins are the accounts that manage the site (owner, server-configured and enrolled), so it works whenever they are signed in, not only during a 12-hour organizer session. On the server ask `featureOn(req, key)`, also while rendering a page; in the browser read `features` from `/api/nav-profile`, which lists what this visitor may see.

## Ideas board

`/admin/ideas` is a private board where Claude suggests features and the owner answers each one: build it, explore more, ask a question, maybe later, or abandon. Every verified Google admin can read it; only the owner can decide, add an idea or change how often new ones arrive. The organizer access code does not open it. Nothing on the board changes the site by itself: an approved idea is built behind a switch for admins first (see "Features being tried"), and opening it to everyone is a separate yes.

- **Ideas are never in this repository**, because it is public. They live in the Supabase project in the `admin_ideas` schema, which its API does not expose (`supabase/migrations/002_admin_ideas.sql`). `lib/ideas.js` reaches them through two database functions, using the existing `SUPABASE_AUTH_URL` and `SUPABASE_PUBLISHABLE_KEY`.
- **Connecting.** The site makes its own random key (`ideasKey` in `state.json`) and shows only its SHA-256 fingerprint at `/api/ideas-fingerprint`. Save that fingerprint in `admin_ideas.access` once. If `state.json` is ever replaced and the key changes, delete the old row and add the new fingerprint.
- **The rhythm.** Claude's scheduled check runs once a day. It always answers ideas marked `waiting`, and adds new ones only when `admin_ideas.round_due()` is true, which follows the setting on the board. It records `last_check_at` each time, and `last_round_at` (clearing `asked_at`) after a round.
