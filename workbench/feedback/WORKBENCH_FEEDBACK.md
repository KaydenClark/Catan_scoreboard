| Date | Doc / section | What happened | Impact | Proposed change | Status |
|---|---|---|---|---|---|
| 2026-12-26 | src/World.jsx, scenario setup | Fixed boards opened only the rulebook. A check for document pages missed the absent map controls. | High, players could not customize their scenario. | Render each board in the editor and verify the shuffles in tests/setup.browser.js. | [PR #5](https://github.com/KaydenClark/Catan_scoreboard/pull/5) |
