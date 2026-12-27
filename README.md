# CATAN Scoreboard

An unofficial companion for a physical table. Choose expansions and scenarios, start a room and share the invite. Each player claims one seat. The host can score for anyone, free seats and end or restart the game. No sign-in or game archive.

## At the table

- The scorecard starts with the setup pieces. When upgrading a settlement, subtract it and add the city. For a metropolis in Cities & Knights, keep the underlying city. For an Oil Springs metropolis, replace the city.
- Select a name in the standings to see that breakdown. Use the label on a scoring row for the relevant guide. Read the [official books](https://www.catan.com/understand-catan/game-rules) for board conditions and exact wording.
- Assign awards when earned and tap again to clear. The table judges route lengths, who holds gold, turn order, event resolution and special endings. The app suggests winners from the recorded totals and tracked conditions. The host confirms a single winner, a tie or no winner.
- Use **Custom game** above the map for house rules and combinations without a verified preset. Review the suggested goal and scoring rows before starting.
- A room code grants viewing and access to unclaimed seats. Share only with the table. Save the private host recovery link separately. Unrevealed points stay in browser storage. They cannot be recovered from another device. Active rooms expire after 48 hours without edits. The game refreshes every four seconds while visible. Rapid counter taps are saved in order. Keep the page open while a row shows Saving. If the connection fails, check the shared score before entering any missed taps. Undo, transfers, seat releases and result confirmations check the version of the board you reviewed. A conflicting update refreshes the table before you try again.

## Maps and scoring previews

Seafarers and Traders & Barbarians start with **No scenario**. With Seafarers alone, setup generates a map using the New World frame. Ships and the pirate are in play. Island VP bonuses stay off. Agree on a goal for this house setup. The scoreboard suggests 10 VP, or 13 with Cities & Knights. Traders & Barbarians only adds the variants or scenario you select. Strongest Ports adds 1 to the goal and awards 2 VP to its holder. Named Seafarers scenarios use their own goals and bonuses.

Hover or focus a scenario selector for its rule changes. Open it on a phone to compare each option and its suggested VP goal. **View setup** opens the interactive board with the publisher’s instructions available below it.

**Custom game** shows the source, value and instructions for every scoring option in the selected rules. Uncheck a category to omit it. House rules can use a repeatable counter, a single transferable award or a per-player toggle. Negative values deduct points. Remove deletes a house rule from setup. Unchecking one keeps it available if you change your mind. The rules guide identifies omitted categories and your chosen goal.

**Map size** starts with the layout for your player count. Select a different size to keep it when the player count changes. **Match players** returns to automatic sizing. Only layouts available for that scenario appear. **Board layout** in Custom game lets you pair a selected scenario or Custom islands with your scoring rules.

Setup displays the current map. **View setup** opens the same interactive editor with extra space. Both views share changes. Expand Illustrated rules and starting pieces for the relevant pages from the [official books](https://www.catan.com/understand-catan/game-rules). A named scenario takes priority over Seafarers with no scenario. When combining several named scenarios in Custom game, check the displayed map name. The app shows one layout at a time. Switching back to a previous board or size restores your edits during setup. **Undo map change** steps back up to 20 changes on that board. Starting shares the resulting board with the room. Open **Board map** to see it during play.

- **Whole map** rearranges the permitted terrain and discs. Scenario water, face-down areas and fixed pieces stay in place. Some scenarios limit exchanges to one island or region. Boards with a prescribed layout such as The Pirate Islands start from the printed terrain and numbers. Reshuffling these creates a house variation. **Restore printed setup** returns to that layout.
- **Shuffle terrain** changes resource hexes while preserving every number position, the coastline, rivers, hidden areas and special pieces.
- **Pip balance** leaves every tile and river in place. It reuses the existing discs and favors similar production per terrain and less extreme intersections. Printed number positions are locked. On spiral boards, only legal starting corners are considered. Unlock fixed positions to deal the numbers freely. If the 5–6 player spiral forces identical numbers together, the display shows the letter sides for physical setup.
- **Edit map** lets you select a hex and tap a highlighted destination. Choose **Tiles and discs**, **Terrain only** or **Numbers only**. If the numbers are locked, terrain moves under them. **Unlock fixed positions** allows manual exchanges across boundaries, including water. Connected rivers stay together. Tap the first hex again to cancel.
- **Seafarers → New World** starts with the printed terrain and number inventories. The custom builder assumes one copy each of the base game, Seafarers and Traders & Barbarians, plus their 5–6 player extensions for the 63-hex frame. Counts show used / available pieces. Adding land uses water. At the water limit, add another tile before removing land. A river uses its own printed terrain. Choose either frame regardless of player count. Reset tiles restores the starting mix. Whole map replaces the coastline and clears custom port locations.
- Random placement avoids neighboring equal numbers and neighboring red numbers. It minimizes terrain clusters where possible. New World keeps red discs off gold. Some scenarios prescribe specific discs on fixed terrain. Use the illustrated rules for starting pieces, port types and other scenario markers. Special terrain added to a custom layout does not activate scoring rules. Select the corresponding expansion or scenario separately.

- **Edit ports** marks Seafarers trade locations. A gold line with an anchor shows the exact side of the hex. Tap an anchor to remove it or select a land hex to see available edge buttons. Leave an edge free between ports. Printed VP and card edges remain reserved in The Forgotten Tribe.
- Blue fish markers show fishing grounds. Fishing on Catan uses inland lakes. The standalone Fishermen edition keeps the desert. In Oil Springs, drops mark springs on the desert, forest and pasture. The standard board opens with the printed arrangement. Variable placement recalculates the overlays after shuffles.

## Development

Use Node 24 and npm. Run `npm ci`, `npm test`, `npm run build` and `npm run dev`. The UI calls the deployed Supabase function, so use a separate test project for isolated development. The Vite and Vercel configurations route individual book requests to CATAN’s official PDFs. No rulebooks are stored in the repository.

The hosted database schema is in [schema.sql](schema.sql). It grants direct access only to the service role. The Supabase Edge Function named score uses [the entry point](src/index.js), [room operations](src/room.js) and the shared [scoring model](src/model.js). Deploy those files together. The function verifies room and seat capabilities itself, with no account JWT. Conditional updates retry against the latest version to preserve concurrent edits. Keep service credentials inside Supabase. Update the endpoint and connection policy for a different deployment.

After building, run `node tests/setup.browser.js` and `node tests/scoring.browser.js` with Chrome installed. Both use isolated test data. They cover responsive setup, board editing, recovery, scoring, conflicts and reset. The service tests exercise the Edge Function against an in-memory store.

The [scoring tests](tests/room.test.js) cover scenario goals, transfers, seat permissions, reset and selected exceptions. No board state is inferred from resources or dice.

CATAN was designed by Klaus Teuber. CATAN and related marks and official materials belong to their respective owners. This project is independent and unaffiliated.
