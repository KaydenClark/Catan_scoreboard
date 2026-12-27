export const groups = {
  base: "Base game",
  sea: "Seafarers",
  city: "Cities & Knights",
  trade: "Traders & Barbarians",
  explore: "Explorers & Pirates",
  soccer: "Soccer Fever",
  dragon: "Treasures, Dragons & Adventurers",
  crop: "Crop Trust",
  robbers: "Legend of the Sea Robbers",
  conquer: "Legend of the Conquerors",
  helpers: "The Helpers",
  friends: "Frenemies",
  oil: "Oil Springs",
  fish: "The Fishermen of CATAN",
};
export const options = {
  sea: [
    "Heading for New Shores",
    "The Four Islands",
    "The Fog Islands",
    "Through the Desert",
    "The Forgotten Tribe",
    "Cloth for Catan",
    "The Pirate Islands",
    "The Wonders of Catan",
    "New World",
  ],
  trade: [
    "No scenario",
    "Fishing on Catan",
    "The Rivers of Catan",
    "Merchant Trains",
    "Barbarian Attack",
    "Traders & Barbarians",
  ],
  explore: [
    "Explorers & Pirates · all missions",
    "Land Ho!",
    "Pirate Lairs",
    "Fish for Catan",
    "Spices for Catan",
  ],
  dragon: [
    "Treasure Islands",
    "Into the Unknown",
    "Greater Catan",
    "Desert Dragons",
    "The Great Canal",
    "Enchanted Land",
  ],
  robbers: [
    "The Castaways",
    "The Attack",
    "The Battle Against the Sea Robbers",
    "The Spice Islands",
  ],
  conquer: ["Chapter 1", "Chapter 2", "Chapter 3"],
};
export const variants = {
  friendly: "Friendly Robber",
  ports: "Strongest Ports",
  events: "CATAN Event Cards",
  two: "CATAN for Two",
};
export const colors = {
  Red: "#b93421",
  Blue: "#20579c",
  Orange: "#e57812",
  Green: "#398144",
  Purple: "#824e97",
  White: "#eae6dc",
  Brown: "#70402a",
  Black: "#37363c",
  Yellow: "#d49c0b",
  Pink: "#d85881",
};
export const names = Object.keys(colors);
export function defaults() {
  return {
    active: ["base"],
    pick: { sea: null, trade: 0 },
    extra: [],
    custom: false,
    omit: [],
    add: [],
    goal: 0,
    players: names.slice(0, 4).map((color) => ({ name: "", color })),
  };
}
// Explicit null means ships and the pirate without a scenario. Old rooms
// omitted the property for Heading for New Shores, so undefined still means 0.
export function sailingOnly(c) {
  return (
    c.active.includes("sea") &&
    c.pick.sea === null &&
    !c.active.some((k) => ["dragon", "robbers"].includes(k))
  );
}

// Use the existing custom scoring protocol so running score servers that
// predate the optional selector also suppress the island row on start/reset.
export function roomSettings(c) {
  if (!sailingOnly(c)) return c;
  return {
    ...c,
    custom: true,
    goal: profile(c).goal,
    add: c.custom ? c.add : [],
    omit: [...new Set([...(c.custom ? c.omit : []), "island"])],
  };
}

export function profile(c) {
  const has = (k) => c.active.includes(k),
    opt = (k) => (has(k) ? (c.pick[k] ?? 0) : -1);
  const sea = opt("sea"),
    t = opt("trade"),
    ep = opt("explore"),
    d = opt("dragon"),
    r = opt("robbers"),
    l = opt("conquer");
  const n = c.players.length,
    city = has("city"),
    ports = has("trade") && c.extra.includes("ports"),
    three = n === 3;
  const issues = [];
  if (n === 2 && !has("explore") && !(has("trade") && c.extra.includes("two")))
    issues.push(
      "Choose CATAN for Two in Traders & Barbarians or Explorers & Pirates.",
    );
  if (n !== 2 && c.extra.includes("two") && has("trade"))
    issues.push("CATAN for Two needs two players.");
  if (
    (n < 3 || n > 4) &&
    ["soccer", "dragon", "robbers", "conquer", "crop", "fish"].some(has)
  )
    issues.push("This scenario is for 3–4 players.");
  if (has("fish") && t === 1) issues.push("Choose just one Fishermen edition.");
  if ((d >= 0 || r >= 0) && sea < 0)
    issues.push("Add Seafarers for this scenario.");
  if ((l >= 0 || d >= 4) && !city)
    issues.push("Add Cities & Knights for this scenario.");
  const standalone = [
    "soccer",
    "dragon",
    "robbers",
    "conquer",
    "crop",
    "friends",
    "oil",
    "fish",
    "explore",
  ].filter(has);
  if (
    standalone.length > 1 ||
    (ep >= 0 && (sea >= 0 || city || has("trade"))) ||
    (t > 0 && (sea >= 0 || city || standalone.length)) ||
    (sea >= 0 && city && sea > 3 && d < 0) ||
    (r >= 0 && city) ||
    (l >= 0 && sea >= 0) ||
    (["soccer", "crop", "friends", "oil"].some(has) && (sea >= 0 || city)) ||
    (n === 2 && sea === 6 && d < 0 && r < 0)
  )
    issues.push(
      "No verified combined preset. Use Custom game and check the goal and categories.",
    );
  const s = d >= 0 || r >= 0 || sailingOnly(c) ? -1 : sea;
  let goal = city ? 13 : 10;
  if (s >= 0) goal = [14, 13, 12, 14, 13, 14, 10, 10, 12][s] + (city ? 2 : 0);
  if (t > 0) goal = [0, 10, 10, 12, 12, 13][t];
  if (ep >= 0) goal = [17, 8, 12, 15, 15][ep];
  if (d >= 0)
    goal = [
      city ? (three ? 16 : 17) : three ? 15 : 14,
      city ? 14 : 12,
      city ? 20 : 18,
      13,
      three ? 21 : 18,
      three ? 21 : 18,
    ][d];
  if (r >= 0) goal = 11 + r;
  if (l >= 0) goal = [13, 14, 18][l];
  if (has("friends") || has("soccer")) goal = 11;
  if (has("oil")) goal = 12;
  if (ports) goal++;
  const rows = [];
  function row(
    id,
    label,
    points = 1,
    mode = "count",
    book = "base",
    initial = 0,
    limit = 99,
  ) {
    rows.push({
      id,
      label,
      points,
      mode,
      book,
      initial,
      limit: mode === "count" ? limit : 1,
    });
  }
  function award(id, name, v = 2, b = "base") {
    row(id, name, v, "award", b);
  }
  function toggle(id, name, v, b) {
    row(id, name, v, "toggle", b);
  }
  const startCity = city || t === 5 || t === 4 || ep >= 0;
  row(
    "settle",
    "Settlements",
    1,
    "count",
    "base",
    l === 0 || l === 1 || d >= 4
      ? 2
      : s === 5 || s === 6 || r >= 0
        ? 3
        : d === 1
          ? city
            ? 2
            : 3
          : startCity
            ? 1
            : 2,
  );
  if (ep >= 0) row("harbor", "Harbor settlements", 2, "count", "explore", 1);
  if (ep < 0 || city)
    row(
      "cities",
      "Cities",
      2,
      "count",
      city ? "city" : "base",
      startCity && ep < 0 ? 1 : 0,
    );
  if (ep < 0 && t !== 5 && s !== 5 && s !== 6) award("route", "Longest Route");
  if (!city && ep < 0 && s !== 6 && t !== 4) {
    if (d !== 3) award("army", "Largest Army");
    row("card", "Revealed VP cards");
  }
  if (city) {
    const metros = c.legacyChapter || (l !== 0 && l !== 1);
    if (metros)
      for (let [k, title] of [
        ["tradeMetro", "Trade"],
        ["science", "Science"],
        ["politics", "Politics"],
      ])
        award(k, title + " metropolis", 2, "city");
    award("merchant", "Merchant", 1, "city");
    row("defend", "Defender of Catan", 1, "count", "city");
    award("printer", "Printing", 1, "city");
    if (metros) award("constitution", "Constitution", 1, "city");
  }
  if (l >= 0 && !c.legacyChapter)
    row("hero", "Hero track VPs", 1, "count", "conquer", 0, 6 + l);
  if ([0, 1, 3, 7, 8].includes(s))
    row(
      "island",
      s === 3 ? "New regions" : "New islands",
      s >= 7 ? 1 : 2,
      "count",
      "sea",
    );
  if (s === 4) row("tokens", "Route VP tokens", 1, "count", "sea");
  if (s === 5) row("cloth", "Cloth tokens", 0.5, "count", "sea");
  if (s === 6) toggle("fort", "Fortress recaptured", 0, "sea");
  if (s === 7) row("wonder", "Wonder level", 0, "count", "sea", 0, 4);
  if (ports) award("ports", "Strongest Ports", 2, "trade");
  if (t === 1 || has("fish"))
    award(
      "boot",
      has("fish") ? "Old Shoe" : "Old Boot",
      0,
      has("fish") ? "fish" : "trade",
    );
  if (t === 2) {
    award("rich", "Wealthiest Catanian", 1, "trade");
    toggle("poor", "Poor Catanian", -2, "trade");
  }
  if (t === 3) row("wagons", "Buildings between wagons", 1, "count", "trade");
  if (t === 4) {
    row("prison", "Prisoners", 0.5, "count", "trade");
    row("conquered", "Conquered building VPs", -1, "count", "trade");
  }
  if (t === 5) {
    row("delivery", "Delivered commodities", 1, "count", "trade");
    toggle("wagon", "Fully upgraded wagon", 1, "trade");
  }
  if (ep >= 0)
    for (const [key, label, title, missions] of [
      ["pirate", "Pirate Lairs", "Greatest Pirate Scourge", [0, 2, 3]],
      ["fish", "Fish", "Best Fisher", [0, 3, 4]],
      ["spice", "Spices", "Greatest Spice Merchant", [0, 4]],
    ]) {
      if (missions.includes(ep)) {
        row(key, label + " track VPs", 1, "count", "explore");
        award(key + "Best", title, 1, "explore");
      }
    }
  if (has("soccer"))
    row("league", "League standing VPs", 1, "count", "soccer", 0, 3);
  if (d === 0) row("treasure", "Treasure islands", 1, "count", "dragon");
  if (d === 1) row("cache", "Treasure bonus VPs", 1, "count", "dragon", 0, 2);
  if (d === 3) row("blocked", "Blocked building VPs", -1, "count", "dragon");
  if (d === 4) row("canal", "Canal chits", 1, "count", "dragon");
  if (d === 5) row("dragons", "Defeated dragons", 1, "count", "dragon");
  if (has("crop"))
    for (let i = 1; i <= 2; i++)
      row(
        "crop" + i,
        "Crop row " + i + " reward VPs",
        1,
        "count",
        "crop",
        0,
        3,
      );
  if (r >= 0) {
    if (r < 2) row("outpost", "Outposts", 1, "count", "robbers");
    row(
      "chit",
      ["Rescue chits", "Mining chits", "Gold field chit", "Spice chits"][r],
      1,
      "count",
      "robbers",
      0,
      [2, 99, 1, 99][r],
    );
    if (r === 2) award("nemesis", "Greatest Sea Robber Nemesis", 1, "robbers");
  }
  if (has("friends"))
    row("favor", "Master Builders’ favor", 1, "count", "friends");
  if (has("oil")) {
    row("oilMetro", "Oil metropolises", 3, "count", "oil");
    row("sequester", "Sequestered oil VPs", 1, "count", "oil");
    award("champ", "Champion of the Environment", 1, "oil");
  }
  if (c.custom)
    c.add.forEach(({ label, points, mode }, i) => {
      // Adding an expansion later may introduce an award with the same name.
      const exists = (name) =>
        rows.some((x) => x.label.toLowerCase() === name.toLowerCase());
      let title = label;
      if (exists(title)) title = label + " (house rule)";
      for (let n = 2; exists(title); n++)
        title = label + " (house rule " + n + ")";
      row("custom" + i, title, points, mode);
    });
  return {
    issues,
    rows: rows.filter((x) => !c.custom || !c.omit.includes(x.id)),
    all: rows,
    official: goal,
    goal: c.goal || goal,
  };
}
export function totals(c, scores) {
  const { rows, goal } = profile(c);
  return scores.map((v, i) => {
    const total = rows.reduce(
      (a, x) => a + Math.floor((v[x.id] || 0) * x.points),
      0,
    );
    const target = goal + (v.boot || 0);
    const eligible =
      (total >= target &&
        (!("fort" in v) || v.fort === 1) &&
        (!("wonder" in v) ||
          scores.every((p, j) => i === j || v.wonder > p.wonder))) ||
      v.wonder === 4 ||
      v.dragons >= 6;
    return { total, target, eligible, i };
  });
}
