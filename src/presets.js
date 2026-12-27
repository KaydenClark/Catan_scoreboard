// Board coordinates from the illustrated setups in the linked rulebooks.
// Each token is one hex. A single terrain letter stays put. A second
// character gives its disc in base 13. Capitals form a second shuffle zone.
const codes = {
  ".": 0,
  g: 1,
  h: 2,
  t: 3,
  p: 4,
  f: 5,
  m: 6,
  d: 7,
  s: 8,
  "?": 14,
  "+": 16,
  "~": 17,
  "@": 18,
};
function preset(lines, note, extra = {}) {
  const regions = {},
    seed = [],
    fixedNums = [];
  const rows = lines.map((row) =>
    row
      .split(" ")
      .map((token) => {
        const [key, num] = token;
        const code = key.toLowerCase(),
          t = codes[code],
          n = num ? parseInt(num, 13) : 0;
        if (t == null || !Number.isInteger(n))
          throw Error("Invalid board cell " + token);
        seed.push([t, n]);
        if (!n || (t === 1 && [6, 8].includes(n))) {
          if (t >= 1 && t <= 6) fixedNums.push(n);
          return code;
        }
        const zone = key === code ? "A" : "B";
        regions[zone] ??= { tiles: [], pool: [] };
        regions[zone].tiles.push(t);
        regions[zone].pool.push(n);
        return zone;
      })
      .join(""),
  );
  return { rows, seed, regions, fixedNums, note, ...extra };
}

export function pirateIslands(large) {
  return preset(
    large
      ? [
          "g3 . m6 . . P5 F4 H9",
          ". . . . d . M3 Ha Tb",
          "gb d m8 . . . Tc T6 P4 Ta",
          ". . . d . F6 F4 M5 P8",
          "gb d m6 . . . P2 Pa H3 P5",
          ". . . . d . Fb M9 H8",
          "g3 . m8 . . T9 F5 T4",
        ]
      : [
          "gb m6 . . F4 H5",
          "h . . d . M9 Ta",
          "f4 . . d . T3 P8 T5",
          ". . m8 . F6 H9 Pc",
          "fa . . d . Pb T8 P9",
          "h . . p . M5 T2",
          "g3 m6 . . Fa H4",
        ],
    "The western pirate islands and eastern mainland shuffle separately. Keep the sea route and unnumbered hexes clear.",
  );
}

export function largeSeafarers(i) {
  if (i === 1)
    return preset(
      [
        "pc m4 . t6 . m9 p6",
        "t8 ma . mb ha . f3 ha",
        "hb f9 . p3 t4 . . t4 .",
        ". . . . . . . .",
        ". h4 . . p8 ta . t5 f6",
        "t9 fc . f5 m3 . h8 p9",
        "p5 m6 . p2 . h5 f2",
      ],
      "The six islands keep their coastlines. Place ports on the marked edges.",
    );
  if (i === 2)
    return preset(
      [
        "ta . ? ? . t9 f2",
        "p6 . ? ? ? . f5 mc",
        "fc h4 . ? ? ? . p4 h8",
        "mb p5 . ? ? . t6 p3",
        "f6 t3 . ? ? ? . m9 f4",
        "h9 p8 . ? ? ? . ha",
        "hb ma . ? ? . t8",
      ],
      "Keep the fog face down. Only the visible land and discs shuffle.",
    );
  if (i === 3)
    return preset(
      [
        "G4 M6 Hb . Tc F5 M3 H6",
        "T5 P2 d d d d d . .",
        ". . . f2 t8 p9 ta . . Ga",
        "m4 t5 fa h5 pa t4 h8 . .",
        "pc f3 hc m6 hb m3 f9 . . M8",
        "h9 mb . . . . . Pb T3",
        "p6 . P8 F2 . G4 . F9",
      ],
      "The desert barrier stays in place. Shuffle the mainland separately from the outlying regions.",
    );
  if (i === 4)
    return preset(
      [
        "d d . g g . p p",
        ". . . . . . . . .",
        "f3 h5 mb p8 h4 ta f4 h3 t8 m5",
        "tb pc t5 fa p5 h9 f2 p9 ha",
        "t6 m4 f9 h8 tb m3 p4 f6 t3 m6",
        ". . . . . . . . .",
        "d d . m h . f g",
      ],
      "Shuffle the main island only. The outer islands stay unnumbered.",
    );
  if (i === 5)
    return preset(
      [
        "t4 p6 h5 fc h3 pb f8",
        "f3 tc . . . . t3 m9",
        "fb . . d . d . . p3",
        ". g . . . . g .",
        "m8 . . d . d . . m2",
        "h9 f2 . . . . pb m4",
        "pa t6 m5 tb t8 fa h6",
      ],
      "Village discs on the small islands stay in place. Shuffle the two large islands.",
      {
        villages: {
          18: [2, 5],
          20: [10, 8],
          25: [4, 9],
          30: [4, 5],
          35: [6, 12],
          37: [9, 10],
        },
      },
    );
  if (i === 7)
    return preset(
      [
        "g8 . pa . fc . . .",
        ". . hb . tb . . d d",
        ". h2 p5 f6 h5 f3 p8 tb d .",
        ". f9 m3 t4 m6 fa p9 ha d",
        ". . h8 p5 . h4 t8 mc . .",
        "g6 . ta m3 . m9 f4 . T4",
        ". m5 t9 . p2 pb . g6",
      ],
      "Keep the desert wall, gold islands and straits in place. Shuffle the main island.",
    );
  return null;
}

export function conquerors(i, three) {
  const note =
    "Keep the invasion approaches, swamps and sea in position. Shuffle the resource hexes inside the territory.";
  if (i === 0)
    return preset(
      three
        ? [
            "s s s",
            ". tb t4 h8",
            "s pa m3 p5 fa",
            ". s hc m8 h9 t6",
            "s f2 f5 m4 t3",
            ". pb p9 f6",
            "s s s",
          ]
        : [
            "s s f2",
            ". s p5 m8",
            "s s tc h9 f4",
            ". s t2 p6 h3 t6",
            "d s pb f3 m9 f5 ma",
            ". s pc p8 t4 h8",
            "s s f2 t5 mb",
            ". s ha f6",
            "s s p3",
          ],
      note,
    );
  if (i === 1)
    return preset(
      three
        ? [
            "s p5 h6",
            "s p2 ma f4",
            "s s fb t8 p9",
            "d s p8 t9 m3 .",
            "s s hb m6 f9",
            "s tc f5 ha",
            "s t4 m3",
          ]
        : [
            "s s fc",
            "s p2 h5 p9",
            "s p8 m9 f6 h4",
            "s s fc ta p5 .",
            "d s p6 t9 m8 . .",
            "s s h2 f3 ma .",
            "s t8 f5 h6 tb",
            "s tc mb f4",
            "s s p3",
          ],
      note,
    );
  return preset(
    three
      ? [
          "s s f3",
          "pc tb h8 m4",
          "s m8 f9 p5 t9",
          "s t3 pa t6 p3 h5",
          "s t6 h5 f4 m8",
          "h2 f9 f6 pb",
          "s s ma",
        ]
      : [
          "s s h9",
          "fc p5 h3 f5",
          "s p6 t2 m8 pa",
          "s h9 mb pa f4 t6",
          "s d f3 mc t2 t5 p4",
          "s pa tb t4 ma f6",
          "s m8 fc h8 t3",
          "h2 f4 pb m9",
          "s s h5",
        ],
    note,
    { columns: true },
  );
}

export function exploration(i, large) {
  const note =
    "Keep the green parrot and orange goose regions face down. The starting island is on the left.";
  if (i === 1)
    return preset(
      [
        "mb t9 . . + +",
        "f3 p8 . . + + +",
        "h4 pa . . + . + +",
        "p6 mc t8 . . . .",
        "fa p4 . . ~ . ~ ~",
        "tb h6 . . ~ ~ ~",
        "m3 t5 . . ~ ~",
      ],
      note,
    );
  if (!large && i === 2)
    return preset(
      [
        "pb t9 . . + + +",
        "f3 p8 . . + + + +",
        "h4 ma . . + + . + +",
        "p6 mc t8 . . . . .",
        "fa p4 . . ~ ~ . ~ ~",
        "tb m6 . . ~ ~ ~ ~",
        "h3 t5 . . ~ ~ ~",
      ],
      note,
    );
  const north = large
    ? i === 2
      ? ["AA..+.+", "AA..++++", "AA..+++++", "AAA..+.+.+"]
      : i === 0
        ? ["AA..+.+.+", "AA..++++++", "AA..+++++++", "AAA..+.+.+.+"]
        : ["AA..+.++", "AA..+++++", "AA..+++..+", "AAA..+.++.+"]
    : i === 3
      ? ["AA..+++", "AA..++++", "AA..++.++"]
      : i === 4
        ? ["AA..++++", "AA..+++++", "AA..++.+.+"]
        : ["AA..+++++", "AA..++++++", "AA..++.+.++"];
  const middle =
    (large ? "pAAA" : "pAA") + ((large ? i !== 2 : i !== 3) ? "@" : ".");
  const rows = [
    ...north,
    middle.padEnd(north.at(-1).length + (large ? 1 : -1), "."),
    ...north.toReversed().map((r) => r.replaceAll("+", "~")),
  ];
  return {
    rows,
    note,
    fixedNums: [6],
    numbers: large ? "29b84aa385453a684b6c9" : "b9384ac8a4b635",
    regions: {
      A: {
        tiles: (large ? [3, 5, 5, 3, 5] : [2, 4, 3, 2, 3]).flatMap((n, k) =>
          Array(n).fill(k + 2),
        ),
      },
    },
  };
}
