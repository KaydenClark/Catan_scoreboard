export const methods = {
  count:
    "Counter · Use + and − for each player. Each step adds or subtracts the entered VP value.",
  award:
    "Exclusive · Only one player can hold this award. Assigning it moves the points from the previous holder.",
  toggle:
    "Toggle · Switch this bonus or penalty on and off for each player independently.",
};
const metro =
  "Keep counting the city. Give this bonus to the first player at level four in this track. Transfer it if another player reaches level five first.";
const mission =
  "Enter the VP shown beside your current position on this mission track.";
const leader =
  "Give this tile to the mission leader. On a tie the bottom marker keeps it.";
const crop =
  "Count one point at the third, fourth and fifth stored crop in this row.";
const help = {
  settle: "Count settlements on the board. Subtract one when you upgrade it.",
  cities:
    "Count each city in place of its former settlement. The upgrade gains 1 VP overall.",
  harbor:
    "Replace a coastal settlement with a harbor settlement. It counts as 2 VP total.",
  army: "First to play three Knight cards. Transfer only when someone plays more.",
  card: "Count victory point development cards when revealed. Keep hidden points private.",
  tradeMetro: metro,
  science: metro,
  politics: metro,
  merchant:
    "Give this point to the player who controls the Merchant. Transfer it when another player moves the Merchant.",
  defend: "Add one for each Defender reward you earn.",
  printer:
    "Give this permanent point to the player who reveals the Printing progress card.",
  constitution:
    "Give this permanent point to the player who reveals the Constitution progress card.",
  tokens:
    "Collect one token when your ship reaches a marked edge with a VP token.",
  cloth: "Enter the number of cloth tokens. Each full pair gives 1 VP.",
  fort: "Mark when you retake your fortress. Count its settlement separately. Both the fortress and the goal are required.",
  wonder:
    "Track construction levels. Finish level four to win, or reach the goal while ahead of every other wonder.",
  ports:
    "Award to the first player with 3 VP from buildings at ports. Transfer when another player has more. This variant raises the goal by 1 VP.",
  rich: "Give this to the sole player with the most gold. Clear the award if the lead is tied.",
  poor: "Switch on for whoever has the least gold, including everyone tied for last. Switch off as soon as they have more.",
  wagons:
    "Count each building between two wagons once, in addition to its normal value.",
  prison: "Enter the number of prisoners. Each full pair gives 1 VP.",
  conquered:
    "Subtract the point value of conquered buildings. Undo the deduction when liberated.",
  delivery: "Add one for each completed commodity delivery.",
  wagon: "Turn on when the player completes the fourth wagon upgrade.",
  pirate: mission,
  fish: mission,
  spice: mission,
  pirateBest: leader,
  fishBest: leader,
  spiceBest: leader,
  league:
    "Enter the points for current league rank, from 3 for first to 0 for fourth. Ties share the higher value.",
  treasure: "Count your first settlement on each treasure island once.",
  cache: "Three saved treasures earn 1 VP. Four or more earn the maximum 2 VP.",
  blocked: "Subtract the full value of blocked buildings until unblocked.",
  canal: "Count the chits earned by your active knights for building canals.",
  dragons: "Count defeated dragons. Defeating your sixth dragon also wins.",
  crop1: crop,
  crop2: crop,
  outpost:
    "Count the outposts built during this chapter separately from settlements.",
  hero: "Enter the VP shown beside your marker on this chapter’s Hero Track. Update this total when the printed value changes.",
  nemesis:
    "First to defeat three sea robber ships. Transfer when another player defeats more.",
  favor: "Count each VP received from the Master Builders for trading favors.",
  oilMetro: "Replace a city with a metropolis worth 3 VP in total.",
  sequester: "Add one point for each complete group of three oil sequestered.",
  champ:
    "First to sequester three oil. Transfer only when another player sequesters more.",
};
export function scoreBook(row, c) {
  if (row.id.startsWith("custom")) return "custom";
  if (row.id === "route") {
    if (c.active.includes("trade") && [2, 3].includes(c.pick.trade))
      return "trade";
    if (c.active.includes("sea")) return "sea";
  }
  return row.book;
}
export function scoreHelp(row, c) {
  if (row.id === "boot")
    return (
      "Add 1 VP to the holder’s goal. " +
      (row.book === "fish"
        ? "After rolling on your turn, you may pass the shoe to someone with at least as many VP as you."
        : "At any time on your turn, you may pass the boot to someone with at least as many visible VP as you.")
    );
  if (row.id === "army") {
    const soccer = c.active.includes("soccer");
    const two = c.active.includes("trade") && c.extra.includes("two");
    return [
      help.army,
      soccer ? "Converted Knights no longer count." : "",
      two ? "Recheck after exchanging played Knights for trade tokens." : "",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (row.id === "chit")
    return [
      "The first player to rescue three earns two chits. Others earn one for reaching three.",
      "Collect a VP chit for each marked mining space reached or passed.",
      "Count one chit for your first settlement at any gold field.",
      "Once per turn, exchange three matching spices or three different spices for two chits.",
    ][c.pick.robbers ?? 0];
  if (
    row.id === "defend" &&
    c.active.includes("conquer") &&
    c.pick.conquer >= 1
  )
    return help.defend + " Include rewards from the Aegis battle card.";
  if (row.id === "route") {
    const sea = c.active.includes("sea"),
      trade = c.active.includes("trade") ? c.pick.trade : 0;
    return [
      sea
        ? "Connect at least five roads or ships in one continuous route. Join roads to ships at your own settlement or city."
        : "Connect at least five segments in one continuous road.",
      trade === 2
        ? "Bridges count toward the length."
        : trade === 3
          ? "Count a road alongside a wagon twice."
          : "",
      "The first qualifying player takes the award. Transfer it when another route is longer.",
    ]
      .filter(Boolean)
      .join(" ");
  }
  if (row.id === "island")
    return c.pick.sea === 3
      ? "Count each small island and the strip beyond the desert once when you first settle there."
      : "Count each eligible island outside your starting islands once when you first settle there.";
  return help[row.id] ?? methods[row.mode];
}
export function scoreValue(row) {
  if (row.id === "boot") return "+1 to goal";
  if (row.id === "fort" || row.id === "wonder") return "Win condition";
  if (row.points === 0.5) return "1 VP per pair";
  return (
    (row.points > 0 ? "+" : "") +
    row.points +
    " VP" +
    (row.mode === "count" ? " each" : "")
  );
}
