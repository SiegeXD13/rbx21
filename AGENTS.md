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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

- Keep player low-life pulse timing in a browser-safe pure helper, with its threshold and progression tested separately from CSS; this keeps the warning tied to player lives without changing game rules.
- Classify total highlights with a pure current-target helper and pass null for hidden scores; this supports target-changing trumps without leaking the opponent's hidden card.
- AI decisions use aiKnowledge's public face-up cards and unknown-card pool, never the player's hidden card or actual deck membership; only executing a chosen card effect may inspect the deck, so exact-target information stays private during play.
- Keep multiplayer state authoritative in server-only room storage; authenticate guest seats with hashed HttpOnly cookies, return only roomPlayerView projections, and use version-checked updates to prevent conflicting moves. No direct browser table grants are allowed for hidden game state.
- GameMenu owns mode selection and room synchronization; TwentyOne renders either local AI state or a caller-scoped room view, never running AI or local actions in multiplayer.
- Read menu progress from browser storage only after hydration; signed-in server rendering must never access localStorage.
- Reward-code generation verifies the protected admin role and the designated owner's stable Lovable Auth ID server-side; never authorize it with an email or UI visibility alone.
- Store reward codes as hashes with private server-only access, and redeem via a row-locking transaction that updates every balance and consumes the code together; this prevents duplicate rewards across devices.
- Keep code-generation schemas and normalization in the client-safe reward-codes module and privileged calls in reward-codes.functions; this shares validation without exposing private storage.
