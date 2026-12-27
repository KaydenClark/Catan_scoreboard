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
  return k === "sea" && i === 1 && c?.players.length > 4
    ? "The Six Islands"
    : options[k][i];
}
const extended = {
  sea: [4, 5, 6, 7, 8, 9, 10, 11, 12],
  trade: [3, 5, 6, 7, 8, 10],
  explore: [7, 3, 4, 5, 6],
};
export function boardGuide(c) {
  const key = [
    "dragon",
    "robbers",
    "conquer",
    "explore",
    "sea",
    "trade",
    "soccer",
    "crop",
    "oil",
    "fish",
    "base",
  ].find((k) => c.active.includes(k) && (k !== "trade" || c.pick.trade > 0));
  const i = c.pick[key] ?? 0,
    n = c.players.length;
  if (key === "sea" && sailingOnly(c))
    return { id: 2, start: 2, name: "Seafarers · General rules" };
  const name = options[key] ? scenarioName(c, key, i) : groups[key];
  if (n > 4 && extended[key])
    return { id: numbers[key].at(-1), start: extended[key][i], name };
  if (key === "base" && n > 4) return { id: 1, start: 2, name };
  if (key === "explore")
    return { id: i ? 9 : 8, start: i ? pages.explore[i] : 6, name };
  const mapPages = {
    sea: [4, 6, 8, 10, 12, 14, 17, 19, 20].map(
      (p, j) => p + Number(j < 4 && n === 4),
    ),
    trade: [4, 9, 11, 13, 16, 21],
    robbers: [8, n === 3 ? 13 : 14, 18, 22],
    conquer: [9, 19, 27].map((p) => p + Number(n === 4)),
    base: [4],
    crop: [3],
    oil: [n > 4 ? 3 : 1],
  };
  return {
    name,
    id: numbers[key][0],
    start: (mapPages[key] ?? pages[key])?.[i] ?? 1,
  };
}
const tips = {
  base: "Start with the buildings in your setup. Roll for production, then trade and build. A settlement scores 1. When upgrading, subtract one settlement and add one city for a net gain of 1. Check the selected rules for replacements. Claim victory on your turn after resolving any scenario events.",
  sea: "Join roads and ships at your own settlement or city for Longest Route. The pirate blocks building or moving ships along its hex.",
  city: "Start with a settlement and a city in standard play. A metropolis adds 2 to its underlying city. Transfer its marker when another player overtakes the holder in that development. Track each Defender reward. Return a pillaged city to a settlement. Reveal Printing and Constitution immediately.",
  trade:
    "Each variant or scenario has its own rules. The box itself adds no mandatory scoring categories.",
  explore:
    "Replace a coastal settlement with a harbor settlement for a net gain of 1. Enter the VP symbols next to your marker, not the number of moves. The leader gets the mission tile. On a tie the bottom marker keeps it.",
  soccer:
    "Finish the matchday before confirming victory. Assign 3, 2, 1 and 0 points by league rank. Tied players receive the same full value and skip the next rank. A tie for second gives 3, 2, 2, 0. Update each standing when the ranking changes.",
  dragon:
    "Check the chosen map and its player-count goal before the first turn. Follow the scenario’s setup and expansion requirements.",
  crop: "Each storage row scores at its third, fourth and fifth token. Resolve events before confirming a win. Three empty fields or two extinct species trigger a conservation ending. Check stored crops, responsibility for the collapse and the tie rules on page 7.",
  robbers:
    "Start with three settlements. Count each chapter’s earned chits separately from buildings. Use the standalone setup for the selected chapter.",
  conquer:
    "Check the chapter’s early win, defense and defeat conditions. At the end of the invasion check VP totals, then hero position for a tie. Select multiple winners if still tied, or none for a collective defeat.",
  helpers:
    "Use the ability on your helper card and follow its exchange instructions. Helpers do not add a separate scoring track.",
  friends:
    "Redeem matching favor tokens at a guild hall. The Master Builders’ reward adds a visible point. Keep the marker in front of you.",
  oil: "Exchange a city for a 3-point metropolis. Each three sequestered oil earn a point. Award Champion to the first to sequester three, then transfer when surpassed. Resolve disasters first. On the fifth lost number token the island floods. Record no normal winner and recognize the Champion.",
  fish: "Fish pay for actions. The Old Boot increases only its holder’s target by 1. Pass the award when the token changes hands.",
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
    "Build bridges and earn gold. The sole wealthiest player gets +1 VP. Everyone tied for least gets −2 VP.",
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
    "Keep treasures instead of spending them. Three saved tokens score 1 VP and four score 2 VP total.",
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
    "Build outposts and mine gold. Each outpost and each VP chit on the mining track scores 1 VP.",
    "Your first gold field settlement earns 1 VP. First to defeat three ships earns the 1 VP Nemesis award until surpassed.",
    "Each qualifying spice exchange earns two chits.",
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
export function Rules({ c, row }) {
  const [q, search] = useState(""),
    [reading, read] = useState(null);
  const active = c ? c.active : Object.keys(groups);
  const rows = c
    ? profile(c).rows
    : profile({
        players: [{}, {}, {}, {}],
        active: ["base"],
        pick: {},
        extra: [],
      }).rows;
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
      const ids = rows.filter((x) => x.book === k).map((x) => x.id);
      if (k === "base") {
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
      if (k === "sea" && c?.active.includes("city") && !replace)
        details.push(
          "Cities & Knights · Count cities and knights across all islands. Knights may move along connected ships. " +
            (index === null
              ? "Use your agreed goal."
              : "Add 2 VP to the scenario goal.") +
            " See page 12 of Cities & Knights.",
        );
      return {
        k,
        details,
        words: [
          groups[k],
          tips[k],
          ...details,
          ...rows.filter((x) => x.book === k).map((x) => x.label),
        ]
          .join(" ")
          .toLowerCase(),
        page: index === null ? 2 : c && !replace ? pages[k]?.[index] : 1,
      };
    })
    .filter((x) => x.words.includes(q.trim().toLowerCase()))
    .sort((a, b) => Number(b.k === row?.book) - Number(a.k === row?.book));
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
      {row && (
        <p>
          <b>{row.label}</b> ·{" "}
          {row.mode === "award"
            ? "Assign to transfer or tap the current holder to clear."
            : row.mode === "toggle"
              ? "Each player can switch this on or off."
              : "Use + and − to match the table."}
        </p>
      )}
      <input
        type="search"
        aria-label="Search rules"
        placeholder="Search the guide…"
        value={q}
        onChange={(e) => search(e.target.value)}
      />
      {!entries.length && (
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
                  !c || c.players.length >= 5 || ![1, 3, 5, 7, 10].includes(n),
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
  );
}
