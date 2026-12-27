import React, { useState } from "react";
import books from "../books.json";
import { groups, options, variants, profile } from "./model.js";
import { BookOpen, ExternalLink } from "lucide-react";
const Reader = React.lazy(() => import("./Reader.jsx"));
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
const tips = {
  base: "Start with the buildings in your setup. Roll for production, then trade and build. A settlement scores 1. When upgrading, subtract one settlement and add one city for a net gain of 1. Check the selected rules for replacements. Claim victory on your turn after resolving any scenario events.",
  sea: "Roads and ships can form one continuous route when joined by your building. Consult the scenario map for eligible islands and setup positions.",
  city: "Start with a settlement and a city in standard play. A metropolis adds 2 to its underlying city. Transfer its marker when another player overtakes the holder in that development. Track each Defender reward. Return a pillaged city to a settlement. Reveal Printing and Constitution immediately.",
  trade:
    "Choose the particular scenario and variants used at your table. Apply their changes to setup and to the end of the game.",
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
const scenarioTips = {
  sea: [
    "Score 2 extra points once per qualifying small island.",
    "Count each island outside your home islands once for 2 extra points.",
    "Explore face-down hexes. Discovery alone grants no VP.",
    "Count each new qualifying region once for 2 extra points.",
    "Take route tokens at marked edges for one point each.",
    "Score each pair of cloth. Five or more empty villages at turn end trigger a VP comparison, with cloth breaking ties.",
    "Recapture your fortress and count the recovered settlement. You also need the target score.",
    "A completed fourth level wins immediately. Otherwise reach the goal while strictly ahead in wonder levels. Add one point per qualifying new island.",
    "Score a bonus for the first settlement on each unexplored island.",
  ],
  trade: [
    "Select individual variants below the scenario in setup.",
    "The Old Boot raises its holder’s target by one. Pass it on your turn to someone with at least as many visible points.",
    "Assign Wealthiest for a unique lead. Clear it on a tie. Mark everyone tied for least as Poor. No gold totals are needed.",
    "A building between two wagons earns one extra point. Count a road alongside a wagon twice for route length.",
    "Each pair of prisoners scores a point. Subtract the value of conquered buildings until liberated.",
    "Add one point per completed delivery and one for the fourth wagon upgrade.",
  ],
  explore: [
    "Track all three missions and their leader tiles.",
    "Build settlements and harbor settlements.",
    "Track only Pirate Lairs.",
    "Track Pirate Lairs and Fish.",
    "Track Fish and Spices.",
  ],
  dragon: [
    "Count your first settlement on each treasure island.",
    "Record treasure set bonuses according to the rulebook.",
    "Use the extra city pieces provided by the scenario.",
    "Subtract the score of each blocked building. Restore it when unblocked.",
    "Score each canal chit once.",
    "Each defeated dragon scores one. Six defeats also win the game.",
  ],
  robbers: [
    "First to rescue three earns two chits. Others earn one for reaching three.",
    "Collect the chits shown on the gold mining track.",
    "Transfer the Nemesis award and count earned chits.",
    "Each qualifying spice exchange earns two chits.",
  ],
};
const variantTips = {
  friendly:
    "Protect players on 2 VP or fewer from the robber as described on page 4.",
  ports:
    "First to three building points on ports claims Strongest Ports. Transfer when surpassed. The goal rises by one.",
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
      const index = c?.pick[k] ?? 0,
        replace =
          k === "sea" &&
          c?.active.some((x) => ["dragon", "robbers"].includes(x));
      let details =
        options[k]?.flatMap((title, i) =>
          !c || (!replace && i === index)
            ? [
                title +
                  " · " +
                  (scenarioTips[k]?.[i] ||
                    "See the chapter setup in the rulebook."),
              ]
            : [],
        ) || [];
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
          "Cities & Knights · Increase the scenario goal by two. See page 12 of Cities & Knights.",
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
        page: c && !replace ? pages[k]?.[index] : 1,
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
                  (n === 9 || (k !== "explore" && n === numbers[k][0])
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
