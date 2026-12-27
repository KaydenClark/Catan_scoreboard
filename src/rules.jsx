import { boardKey, boardSize, planFor } from "./boards.js";
import { scoreBook, scoreHelp, scoreValue } from "./scoreHelp.js";
import React, { useState } from "react";
import books from "../books.json";
import { groups, options, variants, profile, sailingOnly } from "./model.js";
import { BookOpen, ExternalLink } from "lucide-react";
export const Reader = React.lazy(() => import("./Reader.jsx"));
const numbers = {
  base: [0, 1],
  sea: [2, 3],
  city: [4, 5],
  trade: [6, 7],
  explore: [8, 9, 10],
  soccer: [11, 12],
  dragon: [13],
  crop: [14],
  robbers: [15],
  conquer: [16],
  helpers: [17],
  friends: [19],
  oil: [20],
  fish: [21],
};
const pages = {
  sea: [4, 6, 8, 10, 12, 14, 16, 18, 20],
  trade: [4, 9, 11, 13, 15, 20],
  dragon: [3, 5, 8, 11, 14, 17],
  robbers: [6, 12, 17, 22],
  conquer: [8, 18, 26],
  explore: [1, 4, 8, 14, 16],
};
export const sailingTip =
  "Use ships, the pirate and Longest Route on your own map. No island bonuses. Agree on a VP goal before starting.";
export function scenarioName(c, k, i) {
  return k === "sea" && i === 1 && c && boardSize(c) > 4
    ? "The Six Islands"
    : options[k][i];
}
const extended = {
  sea: [4, 5, 6, 7, 8, 9, 10, 11, 12],
  trade: [3, 5, 6, 7, 8, 10],
  explore: [7, 3, 4, 5, 6],
};
function oilPage(c) {
  if (boardSize(c) > 4) return 4;
  if (boardKey(c) !== "oil" || !c.layout?.cells) return 1;
  const printed = planFor(c)?.seed?.every(
    ([t, n], i) => c.layout.cells[i]?.[0] === t && c.layout.cells[i]?.[1] === n,
  );
  return printed ? 1 : 3;
}
export function boardGuide(c) {
  const key = boardKey(c);
  const i = c.pick[key] ?? 0,
    n = boardSize(c);
  if (key === "world")
    return {
      id: n > 4 ? 3 : 2,
      start: n > 4 ? 12 : 20,
      name: "Custom islands",
    };
  if (key === "sea" && sailingOnly(c))
    return { id: 2, start: 2, name: "Seafarers · General rules" };
  const name = options[key] ? scenarioName(c, key, i) : groups[key];
  if (key === "oil") return { name, id: 20, start: oilPage(c) };
  if (key === "fish") return { name, id: 21, start: 1 };
  if (key === "explore" && i === 1) return { name, id: 9, start: 4 };
  if (n > 4 && extended[key])
    return { id: numbers[key].at(-1), start: extended[key][i], name };
  if (key === "base" && n > 4) return { id: 1, start: 2, name };
  if (key === "explore")
    return { id: i ? 9 : 8, start: i ? pages.explore[i] : 6, name };
  const mapPages = {
    sea: [4, 6, 8, 10, 12, 14, 16, 18, 20].map(
      (p, j) => p + Number(j < 4 && n >= 4),
    ),
    trade: [4, 9, 11, 13, 15, 21],
    dragon: [3, n === 3 ? 5 : 6, n === 3 ? 8 : 9, n === 3 ? 11 : 12, 14, 17],
    robbers: [8, n === 3 ? 14 : 13, 18, n === 3 ? 23 : 22],
    conquer: [9, 19, 27].map((p) => p + Number(n === 4)),
    base: [4],
    crop: [3],
  };
  return {
    name,
    id: numbers[key][0],
    start: (mapPages[key] ?? pages[key])?.[i] ?? 1,
  };
}
const tips = {
  base: "Start with the buildings in your setup. Roll for production, then trade and build. Claim victory on your turn after resolving any scenario events.",
  sea: "Connect roads and ships at your own settlement or city. The pirate blocks building or moving ships along its hex.",
  city: "Use knights to defend Catan and spend commodities on city improvements.",
  trade:
    "Each variant or scenario has its own rules. The box itself adds no mandatory scoring categories.",
  explore:
    "Replace a coastal settlement with a harbor settlement for a net gain of 1. Ships transport settlers and crews.",
  soccer:
    "Finish the matchday before confirming victory. Assign 3, 2, 1 and 0 points by league rank. Tied players receive the same full value and skip the next rank. A tie for second gives 3, 2, 2, 0. Update each standing when the ranking changes.",
  dragon:
    "Check the chosen map and its player-count goal before the first turn. Follow the scenario’s setup and expansion requirements.",
  crop: "Each storage row scores at its third, fourth and fifth token. Resolve events before confirming a win. Three empty fields or two extinct species trigger a conservation ending. Check stored crops, responsibility for the collapse and the tie rules on page 7.",
  robbers:
    "Start with three settlements. Count each chapter’s earned chits separately from buildings. Use the standalone setup for the selected chapter.",
  conquer:
    "Count the bonus VP printed beside your marker on the Hero Track. Check the chapter’s early win and defeat conditions. At the end of the invasion compare VP totals, then use Hero Track position to break a tie. Select multiple winners if still tied, or none for a collective defeat.",
  helpers:
    "Use the ability on your helper card and follow its exchange instructions. Helpers do not add a separate scoring track.",
  friends:
    "Redeem matching favor tokens at a guild hall. The Master Builders’ reward adds a visible point. Keep the marker in front of you.",
  oil: "Exchange a city for a 3-point metropolis. Each three sequestered oil earn a point. Award Champion to the first to sequester three, then transfer when surpassed. Resolve disasters first. The island floods after 5 lost number tokens with 3–4 players or 8 with 5–6 players. Record no normal winner and recognize the Champion.",
  fish: "Fish pay for actions. The Old Shoe raises its holder’s target by 1 VP. After rolling on your turn, you may pass it to a player with at least as many VP as you.",
};
export const scenarioTips = {
  sea: [
    "Start on the main island. Your first settlement on each small island earns 2 extra VP.",
    "Start on one or two islands. Earn 2 extra VP for your first settlement on each other island.",
    "Reveal hexes as you build roads or ships. New land gives a resource. Discovery earns no VP.",
    "Earn 2 extra VP for your first settlement beyond the desert and on each small island.",
    "Settle only on numbered hexes. Sail onto marked edges to collect rewards, including tokens worth 1 VP each.",
    "No Longest Route. Each pair of cloth earns 1 VP. Five or more empty villages at turn end trigger a VP comparison, with cloth breaking ties.",
    "Win by retaking your fortress and reaching the target. The settlement counts again. No Longest Route or Largest Army.",
    "A completed fourth level wins immediately. Otherwise reach the goal while strictly ahead in wonder levels. Add one point per qualifying new island.",
    "Randomize land and sea. Earn 1 extra VP for your first settlement on each island outside your starting islands.",
  ],
  trade: [
    "Use only the variants you choose. Strongest Ports raises the goal by 1 VP and awards 2 VP to its holder.",
    "Spend fish for actions. The Old Boot raises its holder’s target by 1 VP. Pass it on your turn to someone with at least as many visible points.",
    "Build bridges and earn gold. The sole wealthiest player gets +1 VP. Each player with the least gold loses 2 VP, including ties.",
    "A building between two wagons earns one extra point. Count a road alongside a wagon twice for route length.",
    "No Largest Army. Each pair of prisoners scores 1 VP. Subtract the value of conquered buildings until liberated.",
    "No Longest Route. Earn 1 VP per delivery and 1 VP for upgrading your wagon to level four.",
  ],
  explore: [
    "Fight pirates, catch fish and trade spices. Score the VPs on all three tracks plus 1 per mission led.",
    "Explore by ship without missions. Settlements earn 1 VP and harbor settlements earn 2. No cities.",
    "Capture pirate lairs for mission VPs. Greatest Pirate Scourge adds 1 VP.",
    "Capture lairs and deliver fish. Score both tracks and 1 VP per mission led.",
    "Deliver fish and spices. Score both tracks and 1 VP per mission led. No pirate lair mission.",
  ],
  dragon: [
    "Earn 1 extra VP for your first settlement on each treasure island.",
    "Keep treasures instead of spending them. Three saved tokens score 1 VP. Four or more score the maximum 2 VP.",
    "Build extra cities and move number tokens offshore as you expand. Cities still score 2 VP each.",
    "No Largest Army. Subtract the value of each blocked building. Restore it when unblocked.",
    "Use knights to build the canal. Each canal chit earns 1 VP.",
    "Each defeated dragon earns 1 VP. Defeat your sixth dragon to win immediately.",
  ],
  conquer: [
    "Defend the coast. Everyone loses if the invaders occupy 7 numbered hexes with three players or 10 with four. Reach the goal for an early win.",
    "Hold the line. Everyone loses at 4 occupied numbered hexes with three players or 5 with four. Reach the goal for an early win.",
    "Win early at the goal. At invasion’s end, 3 remaining forts with three players or 4 with four mean defeat. Otherwise highest VP wins, then hero rank.",
  ],
  robbers: [
    "First to rescue three earns two chits. Others earn one for reaching three.",
    "Each outpost scores 1 VP. Collect a VP chit for every marked space you reach or pass on the mining track.",
    "Your first gold field settlement earns 1 VP. First to defeat three ships earns the 1 VP Nemesis award until surpassed.",
    "Once per turn, exchange three matching spices or three different spices for 2 VP chits.",
  ],
};
export const variantTips = {
  friendly:
    "Protect players on 2 VP or fewer from the robber as described on page 4.",
  ports:
    "First to three building points on ports claims Strongest Ports for 2 VP. Transfer when surpassed. The goal rises by one.",
  events:
    "Use the event deck to determine production and resolve the shown event.",
  two: "Use neutral colors and follow the two-player production and trading rules on pages 7–8.",
};
export function Rules({ c: config, row }) {
  const [library, setLibrary] = useState(false);
  const c = library ? null : config;
  const book = row ? scoreBook(row, config) : null;
  const [q, search] = useState(""),
    [reading, read] = useState(null);
  const active = c ? c.active : Object.keys(groups);
  const settings = c && profile(c);
  const rows =
    settings?.rows ??
    profile({
      players: [{}, {}, {}, {}],
      active: ["base"],
      pick: {},
      extra: [],
    }).rows;
  const modified = c && (c.custom || c.goal);
  const omitted = settings?.all.filter((x) => !rows.includes(x)) ?? [];
  const custom = rows.filter((x) => x.id.startsWith("custom"));
  const matchingCustom = custom.filter((x) =>
    x.label.toLowerCase().includes(q.trim().toLowerCase()),
  );
  const entries = active
    .map((k) => {
      const index =
          k === "sea" && c && sailingOnly(c) ? null : (c?.pick[k] ?? 0),
        replace =
          k === "sea" &&
          c?.active.some((x) => ["dragon", "robbers"].includes(x));
      let details =
        options[k]?.flatMap((title, i) =>
          !c || (!replace && i === index)
            ? [
                (modified ? "Printed scenario · " : "") +
                  scenarioName(c, k, i) +
                  " · " +
                  (scenarioTips[k]?.[i] ||
                    "See the chapter setup in the rulebook."),
              ]
            : [],
        ) || [];
      if (c && k === "trade" && index === 0) details = [];
      if (index === null) details.push(sailingTip);
      if (k === "trade")
        details.push(
          ...(c?.extra ?? Object.keys(variants)).map(
            (id) => variants[id] + " · " + variantTips[id],
          ),
        );
      const related = rows.filter(
        (x) => scoreBook(x, c ?? { active: [] }) === k,
      );
      const ids = related.map((x) => x.id);
      if (k === "base") {
        if (ids.includes("settle") && rows.some((x) => x.id === "cities"))
          details.push(
            "A settlement scores 1 VP. When upgrading, subtract one settlement and add one city for a gain of 1 VP.",
          );
        if (ids.includes("route"))
          details.push(
            "Longest Route · First continuous route of five segments. Transfer only for a longer route. Recheck after a break.",
          );
        if (ids.includes("army"))
          details.push(
            "Largest Army · First to play three Knight cards, then transfer only when surpassed.",
          );
        if (ids.includes("card"))
          details.push(
            "Victory point cards · Keep private until your winning turn. Reveal each once.",
          );
        if (!c || c.players.length > 4)
          details.push(
            "5–6 players · Use the paired turn rules. Check victory during each eligible player’s part.",
          );
      }
      if (k === "trade") {
        if (!c || index === 1)
          details.push(
            "Replace the desert with an inland lake, or both deserts with two lakes on the large board. Shuffle fishing grounds onto the coastal spaces without harbors. Mix the Old Boot with the fish tokens face down.",
          );
        if (!c || index === 2)
          details.push(
            "Everyone starts with a Poor Catanian tile. Check gold after setup and whenever anyone gains or spends it. Mark everyone tied for least. Only a sole leader takes Wealthiest Catanian.",
          );
        if (!c || (c.extra.includes("events") && c.active.includes("city")))
          details.push(
            "With Cities & Knights, roll the red die and event die when drawing an event card. Use the red die for progress card draws.",
          );
        if (
          !c ||
          (c.extra.includes("two") && rows.some((x) => x.id === "army"))
        )
          details.push(
            "Recheck Largest Army after a player trades a played Knight for trade tokens.",
          );
      }
      if (k === "fish")
        details.push(
          "Keep the desert and harbors. Shuffle the six fishery tiles and place them on the empty inner sea spaces, pointing inland. Mix the Old Shoe and fish tokens face down. The standalone edition uses the 3–4 player board. Large is a house layout with the same six fisheries.",
        );
      if (k === "oil") {
        details.push(
          "Start the robber off the board and set the disaster track to zero. Each spring replaces that hex’s usual production with oil.",
        );
        if (!c || oilPage(c) === 1)
          details.push(
            "Printed setup · Put oil springs on the desert, the forest numbered 9 and the northeastern pasture numbered 10.",
          );
        if (!c || oilPage(c) !== 1)
          details.push(
            "Variable setup · Put a numbered spring on each desert. Place an unnumbered spring on the second most productive pasture and another on the second least productive forest. Keep those hexes’ number discs. Adjust the numbers to separate the springs if needed. For the large board, see pages 3–4.",
          );
      }
      if (k === "soccer" && (!c || rows.some((x) => x.id === "army")))
        details.push("Converted Knights no longer count toward Largest Army.");
      if (k === "explore" && (!c || ids.some((x) => x.endsWith("Best"))))
        details.push(
          "Enter the VP shown next to your marker on each mission track. The leader gets the mission tile. On a tie the bottom marker keeps it.",
        );
      if (k === "city") {
        if (
          !c ||
          ids.some((id) => ["tradeMetro", "politics", "science"].includes(id))
        )
          details.push(
            "A metropolis adds 2 VP to its city. Transfer the marker if another player overtakes the holder in that development.",
          );
        if (!c || ids.includes("defend"))
          details.push("Track each Defender reward.");
        if (!c || ids.includes("printer") || ids.includes("constitution")) {
          const cards = [
            ["printer", "Printing"],
            ["constitution", "Constitution"],
          ]
            .filter(([id]) => !c || ids.includes(id))
            .map(([, name]) => name);
          details.push("Reveal " + cards.join(" and ") + " immediately.");
        }
        if (!c || !c.active.includes("conquer"))
          details.push("Return a pillaged city to a settlement.");
        const start = c ? rows.find((x) => x.id === "settle")?.initial : 1;
        if (
          start &&
          (!c || related.some((x) => x.id === "cities" && x.initial === 1))
        )
          details.unshift(
            "Start with " +
              start +
              (start === 1 ? " settlement" : " settlements") +
              " and 1 city.",
          );
      }
      if (k === "friends" && (!c || c.players.length > 4))
        details.push("5–6 players · Use two sets of Frenemies.");
      if (k !== "base" && ids.includes("route"))
        details.push("Longest Route · " + scoreHelp({ id: "route" }, c));
      if (k === "sea" && c?.active.includes("city") && !replace)
        details.push(
          "Cities & Knights · The pirate appears after the first barbarian attack. Count cities and knights across all islands. Knights can move along connected ships. " +
            (index === null
              ? "Use your agreed goal."
              : "The suggested scenario goal already includes 2 extra VP.") +
            " See page 12 of Cities & Knights.",
        );
      return {
        k,
        details,
        words: [groups[k], tips[k], ...details, ...related.map((x) => x.label)]
          .join(" ")
          .toLowerCase(),
        page:
          c && k === "oil"
            ? oilPage(c)
            : index === null
              ? 2
              : c && !replace
                ? pages[k]?.[index]
                : 1,
      };
    })
    .filter((x) => x.words.includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(b.k === book) - Number(a.k === book));
  if (reading)
    return (
      <>
        <div className="bar">
          <button onClick={() => read(null)}>← Back to guide</button>
          <a href={reading.url} target="_blank" rel="noreferrer">
            Open PDF <ExternalLink size={15} />
          </a>
        </div>
        <React.Suspense fallback={<p>Opening book…</p>}>
          <Reader id={reading.id} start={reading.start} />
        </React.Suspense>
      </>
    );
  return (
    <>
      {row && !library && (
        <div className="ruleDetail">
          <b>
            {row.label} · {scoreValue(row)}
          </b>
          <small>{groups[book] ?? "House rule"}</small>
          <p>{scoreHelp(row, config)}</p>
          {book !== "custom" && (
            <small>
              {row.mode === "award"
                ? "Select the new holder and tap Transfer, or tap Active to clear it."
                : row.mode === "toggle"
                  ? "Tap Assign to turn it on or Active to turn it off."
                  : "Use + and − to match the table."}
            </small>
          )}
        </div>
      )}
      {config && (
        <div
          className="line ruleScope"
          role="group"
          aria-label="Guide selection"
        >
          <button
            aria-pressed={!library}
            onClick={() => {
              setLibrary(false);
              search("");
            }}
          >
            This game
          </button>
          <button
            aria-pressed={library}
            onClick={() => {
              setLibrary(true);
              search("");
            }}
          >
            All expansions
          </button>
        </div>
      )}
      {(!row || book !== "custom" || library) && (
        <>
          {modified && (
            <div className="ruleSettings">
              <b>Your goal · {settings.goal} VP</b>
              {omitted.length > 0 && (
                <p>
                  Scoring is off for {omitted.map((x) => x.label).join(", ")}.
                </p>
              )}
              <small>
                Your table’s settings take priority over the printed rules
                below.
              </small>
            </div>
          )}
          <input
            type="search"
            aria-label="Search rules"
            placeholder="Search the guide…"
            value={q}
            onChange={(e) => search(e.target.value)}
          />
          {matchingCustom.length > 0 && (
            <article className="guide">
              <h3>House rules</h3>
              {matchingCustom.map((x) => (
                <p key={x.id}>
                  <b>
                    {x.label} · {scoreValue(x)}
                  </b>{" "}
                  {scoreHelp(x, c)}
                </p>
              ))}
            </article>
          )}
          {!entries.length && !matchingCustom.length && (
            <p>No matching topics. Try a category or expansion name.</p>
          )}
          {entries.map(({ k, details, page }) => (
            <article className="guide" key={k}>
              <h3>{groups[k]}</h3>
              <p>{tips[k]}</p>
              {details.map((t) => (
                <p key={t}>{t}</p>
              ))}
              <div className="line">
                {numbers[k]
                  .filter(
                    (n) =>
                      !c ||
                      c.players.length >= 5 ||
                      boardSize(c) > 4 ||
                      c.map?.large ||
                      ![1, 3, 5, 7, 10].includes(n),
                  )
                  .map((n) => {
                    const name = [1, 3, 5, 7, 10].includes(n)
                      ? "5–6 players"
                      : n === 9
                        ? "Missions"
                        : n === 12
                          ? "League sheet"
                          : "Rulebook";
                    const url =
                      books[n] +
                      "#page=" +
                      (c &&
                      k === "sea" &&
                      n === 3 &&
                      (sailingOnly(c) ||
                        c.active.some((x) => ["dragon", "robbers"].includes(x)))
                        ? 2
                        : c && extended[k] && n === numbers[k].at(-1)
                          ? extended[k][c.pick[k] ?? 0]
                          : n === 9 || (k !== "explore" && n === numbers[k][0])
                            ? page || 1
                            : 1);
                    return (
                      <button
                        className="outline"
                        key={n}
                        onClick={() =>
                          read({
                            name,
                            url,
                            id: n,
                            start: Number(url.split("=")[1]),
                          })
                        }
                      >
                        <BookOpen />
                        {name}
                      </button>
                    );
                  })}
              </div>
            </article>
          ))}
        </>
      )}
    </>
  );
}
