# CATAN Scoreboard

An unofficial companion for a physical table. Choose expansions and scenarios, start a room and share the invite. Each player claims one seat. The host can score for anyone, free seats and end or restart the game. No sign-in or game archive.

## At the table

- The scorecard starts with the setup pieces. When upgrading a settlement, subtract it and add the city. For a metropolis in Cities & Knights, keep the underlying city. For an Oil Springs metropolis, replace the city.
- Select a name in the standings to see that breakdown. Use the label on a scoring row for the relevant guide. Read the [official books](https://www.catan.com/understand-catan/game-rules) for board conditions and exact wording.
- Assign awards when earned and tap again to clear. The table judges route lengths, who holds gold, turn order, event resolution and special endings. The app suggests winners from the recorded totals and tracked conditions. The host confirms a single winner, a tie or no winner.
- Use Custom game for house rules and combinations without a verified preset. Review the suggested goal and scoring rows before starting.
- A room code grants viewing and access to unclaimed seats. Share only with the table. Save the private host recovery link separately. Unrevealed points stay in browser storage. They cannot be recovered from another device. Active rooms expire after 48 hours without edits. The game refreshes every four seconds while visible.

## Maps and scoring previews

Seafarers and Traders & Barbarians start with **No scenario**. With Seafarers alone, choose your own map or generate one using the New World frame. Ships and the pirate are in play. Island VP bonuses stay off. Agree on a goal for this house setup. The scoreboard suggests 10 VP, or 13 with Cities & Knights. Traders & Barbarians only adds the variants or scenario you select. Strongest Ports adds 1 to the goal and awards 2 VP to its holder. Named Seafarers scenarios use their own goals and bonuses.

Hover or focus a scenario selector for its rule changes. Open it on a phone to compare each option and its suggested VP goal. **View setup** opens the publisher's board instructions.

Choose **Seafarers → New World** for a shared random map. The 42- and 63-hex frames start with the printed terrain and number inventories. Adding a tile uses a water space. Each river moves as one straight strip. **Whole map** rearranges terrain, rivers and numbers while keeping the tile mix. **Pip balance** redistributes only the existing number discs and leaves every tile and river in place. Changing frames or resetting tiles restores the printed counts. Starting shares the resulting board with the room. Open **Board map** to see it during play.

The generator separates red discs and keeps them off gold. It scores layouts for resource variety, then distributes discs to balance average pips per terrain and avoid extreme intersections. It cannot guarantee equally strong starting positions. Changing the number of productive hexes scales the disc mix. If red discs cannot be placed, the generator substitutes black discs. Check the displayed quantities against your physical supply. Place ports and starting pieces at the table. Extra pieces are for house layouts and do not turn on scoring rules by themselves.

## Development

Use Node 24 and npm. Run `npm ci`, `npm test`, `npm run build` and `npm run dev`. The UI calls the deployed Supabase function, so use a separate test project for isolated development. The Vite and Vercel configurations route individual book requests to CATAN’s official PDFs. No rulebooks are stored in the repository.

The hosted database schema is in [schema.sql](schema.sql). It grants direct access only to the service role. The Supabase Edge Function named score uses [the entry point](src/index.js), [room operations](src/room.js) and the shared [scoring model](src/model.js). Deploy those files together. The function verifies room and seat capabilities itself, with no account JWT. Conditional updates retry against the latest version to preserve concurrent edits. Keep service credentials inside Supabase. Update the endpoint and connection policy for a different deployment.

The [scoring tests](tests/room.test.js) cover scenario goals, transfers, seat permissions, reset and selected exceptions. No board state is inferred from resources or dice.

CATAN was designed by Klaus Teuber. CATAN and related marks and official materials belong to their respective owners. This project is independent and unaffiliated.
