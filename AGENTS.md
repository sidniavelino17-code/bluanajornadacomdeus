<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules
- Meetings and their categories are fixed constants in `src/lib/meetings.ts`; the database stores only their string ids. Why: the list is part of the product, not user data.
- All data access goes through `src/lib/library.ts` (browser Supabase client + RLS, rows scoped by `user_id`). Why: one place for queries, keys and cache invalidation.
- Audio lives in the private `audio` bucket under `<user id>/…` and is played through signed URLs. Why: files are private to the account.
- One `<audio>` element owned by `PlayerProvider` (`src/lib/player.tsx`), mounted in the `_authenticated` layout. Why: playback must survive navigation.
- Queue stepping rules are pure functions in `src/lib/queue.ts`, covered by tests in `src/test/`. Why: next/previous/shuffle/repeat must be testable without audio.
- PWA is manifest-only (no service worker). Why: installable without stale-cache risk in previews.
- Volume fades (pause, resume, Música/Fundo switch, prayer fade) live in `PlayerProvider`; their timing and curve are pure in `src/lib/fade.ts`. `pause()` stays instant. Why: one owner for `audio.volume`, testable without audio.
- The audio size limit is `MAX_AUDIO_MB` in `src/lib/library.ts` and must equal the `audio` bucket limit. Why: the screen and storage must agree.
- AI calls run only in `src/lib/*.functions.ts` behind `requireSupabaseAuth`, through `@lovable.dev/ai-gateway`; the server re-reads the meeting's songs and filters the model's answer with `cleanSuggestions` (`src/lib/setlist-ai.ts`). Why: the AI must never place a song in a meeting it is not linked to.
- UI copy is Brazilian Portuguese.
- Optional chorus audio is `songs.chorus_path`; include it in every audio lifecycle path. Why: upload, playback, deletion, backup and restore must agree.
- Chorus end decisions and variant positions live in `src/lib/chorus.ts`, tested in `src/test/chorus.test.ts`; stop is default, loop and backing return are mutually exclusive and reset on queue changes. Why: automated backing is only an explicit operator choice.

- Bible catalog and 365-day partition are pure rules in `src/lib/bible.ts`, covered by `src/test/bible.test.ts`; only read chapters are stored, so plan/checklist progress cannot diverge. Why: one source of completion truth.
- Bible reads/writes go through `src/lib/library.ts` and owner RLS; backup merges valid chapters and restores the start date only when present. Why: old backups remain compatible and newer reading marks are not erased.

- Session audio preparation uses object URLs in `src/lib/offline.ts`; Cloud remains the source and no service worker is added. Why: connection-loss protection must not cache stale app code or promise offline reopening.
- `RecorderProvider` lives in the authenticated layout and owns microphone-only MediaRecorder; saved recordings use library.ts and owner RLS in the private audio bucket. Why: recording survives internal navigation without controlling the music player.

- User-facing text wraps naturally; text controls use minimum heights, and the fixed mini-player is scrollable within 10rem with matching page clearance. Why: full titles and labels must remain accessible on narrow phones.

- Mini-player dismissal is owned by PlayerProvider; closing cancels pending playback and pauses, while starting/resuming music reveals it. Why: dismissal survives route navigation without clearing the queue.
- Independent sermon drafts use `sermons`, owner RLS and paginated queries in `library.ts`; backup restores merge them without deleting newer account-only drafts. Why: messages are private, growing user data, not meeting constants.
- `/mensagens/$sermonId/pulpito` is the immersive reading surface; the authenticated layout hides navigation there without unmounting the player. Why: preaching needs a clean screen while explicitly selected prayer backing keeps working.
- Independent prayer backgrounds live in `prayer_backgrounds` with owner RLS; `prayerSong` adapts them for the single player but they never enter songs or song history. Why: quick prayer audio must not mix meeting libraries or create invalid song references.
