import React, { useState } from "react";
import {
  Waves,
  Gem,
  BrickWall,
  Trees,
  Leaf,
  Wheat,
  MountainSnow,
  Sun,
  Sprout,
  Fish,
  Droplets,
  Castle,
  Pickaxe,
  FlaskConical,
  CloudFog,
  Star,
  Map,
  Shuffle,
  Minus,
  Plus,
  BookOpen,
  RotateCcw,
  ExternalLink,
} from "lucide-react";
import {
  terrain,
  rivers,
  frame,
  adjust,
  generate,
  initial,
  inventory,
  shuffleWorld,
  shufflePips,
  validWorld,
  islandCount,
  pips,
  discs,
  productive,
} from "./world.js";
import { Reader, boardGuide } from "./rules.jsx";
import { sailingOnly } from "./model.js";
import books from "../books.json";
const symbols = {
  Waves,
  Gem,
  BrickWall,
  Trees,
  Leaf,
  Wheat,
  MountainSnow,
  Sun,
  Sprout,
  Fish,
  Droplets,
  Castle,
  Pickaxe,
  FlaskConical,
  CloudFog,
  Star,
};
const Icon = ({ type, ...props }) => {
  const Shape = symbols[terrain[type][2]];
  return (
    <Shape
      {...props}
      color={[2, 3, 6, 8, 9, 11].includes(type) ? "#fff" : "#372b1c"}
    />
  );
};
function Chart({ world }) {
  const { cells, runs, large } = world,
    g = frame(large);
  const [focus, select] = useState(null),
    [zoom, setZoom] = useState(false);
  const xy = (i) => [
    (g.points[i][0] + 0.57) * 80,
    54 + g.points[i][1] * 40 * Math.sqrt(3),
  ];
  const describe = (i) => {
    const [t, n] = cells[i],
      river = runs.find((run) => run.slice(1).includes(i));
    return (
      (river ? rivers[river[0]][0] + " · " : "") +
      terrain[t][0] +
      (n ? " · " + n + " · " + pips(n) + " pips" : "")
    );
  };
  const active = focus !== null && cells[focus];
  return (
    <>
      <div className={"mapScroll" + (zoom ? " zoomMap" : "")}>
        <svg
          viewBox={"0 0 " + (g.w * 80 + 12) + " 524"}
          className="world"
          role="img"
          aria-label={"New World with " + cells.length + " hexes"}
        >
          {cells.map(([t], i) => (
            <path
              key={i}
              transform={"translate(" + xy(i) + ")"}
              d="M0 -46 40 -23 40 23 0 46 -40 23 -40 -23Z"
              stroke={focus === i ? "#182839" : "#fff8df"}
              strokeWidth={focus === i ? 6 : 1.8}
              fill={terrain[t][1]}
            />
          ))}
          {runs.map(([r, ...line]) => (
            <g key={r}>
              {["#ecfaff", "#1877b1"].map((color, j) => (
                <polyline
                  key={j}
                  points={line.map((i) => xy(i)).join(" ")}
                  stroke={color}
                  fill="none"
                  strokeLinecap="round"
                  strokeWidth={j ? 10 : 16}
                />
              ))}
            </g>
          ))}
          {cells.map(([t, n], i) => (
            <g
              key={i}
              transform={"translate(" + xy(i) + ")"}
              onClick={() => select(i === focus ? null : i)}
            >
              <title>{describe(i)}</title>
              {t !== 0 ? (
                <Icon
                  type={t}
                  x={n ? -11 : -16}
                  y={n ? 14 : -16}
                  size={n ? 22 : 32}
                  strokeWidth={2.6}
                />
              ) : (
                <Waves x="-13" y="-13" size="26" color="#22768b" />
              )}
              {!!n && (
                <g fill={pips(n) === 5 ? "#bc301d" : "#312114"}>
                  <circle
                    cy="-9"
                    r="22"
                    fill="#fff6d9"
                    stroke="#72562e"
                    strokeWidth="1.3"
                  />
                  <text
                    y="-4"
                    fontSize="26"
                    fontWeight="850"
                    textAnchor="middle"
                  >
                    {n}
                  </text>
                  {Array.from({ length: pips(n) }, (_, k) => (
                    <circle
                      key={k}
                      cx={(k - (pips(n) - 1) / 2) * 5.5}
                      cy="4"
                      r="2.1"
                    />
                  ))}
                </g>
              )}
              <path
                d="M0 -46 40 -23 40 23 0 46 -40 23 -40 -23Z"
                fill="transparent"
              />
            </g>
          ))}
        </svg>
      </div>
      <div className="worldTools">
        <small className="inspect" aria-live="polite">
          {active
            ? describe(focus)
            : "Tap a hex to see its terrain and number."}
        </small>
        <button
          className="link"
          aria-pressed={zoom}
          onClick={() => setZoom(!zoom)}
        >
          {zoom ? "Fit map" : "Zoom in"}
        </button>
      </div>
    </>
  );
}
function Counter({ name, value, minus, plus, icon }) {
  return (
    <div className="piece">
      <div>
        <button aria-label={"Remove " + name} disabled={!minus} onClick={minus}>
          <Minus size={17} />
        </button>
        <b>{value}</b>
        <button aria-label={"Add " + name} disabled={!plus} onClick={plus}>
          <Plus size={17} />
        </button>
      </div>
      <span>
        {icon}
        {name}
      </span>
    </div>
  );
}
function World({ world, setWorld }) {
  const { large, cells, runs } = world,
    { counts, strips } = inventory(world);
  const [exchange, choose] = useState(2);
  const numbered = cells.filter(([, n]) => n).length;
  const canShufflePips =
    new Set(cells.map(([, n]) => n).filter(Boolean)).size > 1;
  const isCustom =
    runs.length > 0 || counts.some((n, t) => n !== (initial(large)[t] || 0));
  const adjustBy =
    (t, d, r = false) =>
    () => {
      const next = adjust(world, t, d, r);
      if (next) setWorld(next);
    };
  const removable = (t) => counts[t] && (!productive(t) || numbered > 1);
  const chip = (t) => (
    <i style={{ background: terrain[t][1] }}>
      <Icon type={t} size={16} />
    </i>
  );
  return (
    <div className="worldPanel">
      {setWorld && (
        <div className="worldTools">
          <div className="frames">
            {[false, true].map((l) => (
              <button
                key={String(l)}
                aria-pressed={large === l}
                onClick={() => {
                  if (large !== l) setWorld(generate(l));
                }}
              >
                {l ? "63 hexes · 5–6" : "42 hexes · 3–4"}
              </button>
            ))}
          </div>
          <button className="link" onClick={() => setWorld(generate(large))}>
            <RotateCcw size={16} />
            Reset tiles
          </button>
        </div>
      )}
      {isCustom &&
        (numbered < 12 ||
          islandCount(
            cells.map((c) => c[0]),
            frame(large),
          ) < 2) && (
          <small className="houseNote">
            Check this layout before play. Few producing hexes or a single
            island can make the starting positions or island bonus impractical.
          </small>
        )}
      <div className="worldLayout">
        <div className="chartWrap">
          <div className="worldTools">
            <div aria-live="polite">
              <strong>
                {cells.length} hexes · {counts[0]} water
              </strong>
              <small>
                {islandCount(
                  cells.map((c) => c[0]),
                  frame(large),
                )}{" "}
                islands · {numbered} discs
              </small>
            </div>
          </div>
          {setWorld && (
            <>
              <div
                className="shuffleActions"
                role="group"
                aria-label="Shuffle board"
              >
                <button
                  className="shuffle"
                  onClick={() => setWorld(shuffleWorld(world))}
                  title="Rearrange terrain, rivers and number discs"
                >
                  <Shuffle size={18} />
                  Whole map
                </button>
                <button
                  className="shuffle"
                  disabled={!canShufflePips}
                  onClick={() => setWorld(shufflePips(world))}
                  title="Shuffle only number discs and rebalance pips"
                >
                  <Shuffle size={18} />
                  Pip balance
                </button>
              </div>
              <small>
                {canShufflePips
                  ? "Whole map moves tiles and numbers. Pip balance moves only the numbers."
                  : "Pip balance needs at least two different numbers."}
              </small>
            </>
          )}
          <Chart world={world} />
          <details className="balance">
            <summary>Numbers & pip balance</summary>
            <div className="discCounts">
              {discs.map((n) => (
                <span key={n}>
                  <b className={pips(n) === 5 ? "red" : ""}>{n}</b>×
                  {cells.filter((c) => c[1] === n).length}
                </span>
              ))}
            </div>
            <small>
              Each dot is one chance in 36. The generator favors similar average
              pips per terrain and avoids crowded high rolls. Red numbers never
              touch or land on gold.
            </small>
            {terrain.slice(1, 7).map(([name], j) => {
              const tiles = cells.filter(([t]) => t === j + 1);
              const total = tiles.reduce((a, [, n]) => a + pips(n), 0);
              return (
                !!tiles.length && (
                  <small key={name}>
                    {name} · {total} pips on {tiles.length} ·{" "}
                    {(total / tiles.length).toFixed(1)} per hex
                  </small>
                )
              );
            })}
          </details>
          <small>
            Place ports in turns on land edges facing water or the frame. Leave
            at least one edge between ports. Use {large ? 6 : 5} resource ports
            and five 3:1 ports.
          </small>
        </div>
        <div>
          {setWorld ? (
            <>
              <h3>Tile mix</h3>
              <small>
                Adding tiles uses water. Removing them puts water back. Each
                change rebalances the discs.
              </small>
              <label className="exchange">
                Water +/− trades with
                <select
                  aria-label="Water trades with"
                  value={exchange}
                  onChange={(e) => choose(+e.target.value)}
                >
                  {terrain.map(
                    ([name], t) =>
                      t > 0 &&
                      t !== 8 && (
                        <option key={t} value={t}>
                          {name}
                        </option>
                      ),
                  )}
                </select>
              </label>
              <div className="pieces">
                {terrain.map(
                  ([name], t) =>
                    t !== 8 && (
                      <Counter
                        key={name}
                        name={name}
                        value={counts[t]}
                        icon={chip(t)}
                        minus={
                          t === 0
                            ? counts[0]
                              ? adjustBy(exchange, 1)
                              : null
                            : removable(t)
                              ? adjustBy(t, -1)
                              : null
                        }
                        plus={
                          t === 0
                            ? removable(exchange)
                              ? adjustBy(exchange, -1)
                              : null
                            : counts[0]
                              ? adjustBy(t, 1)
                              : null
                        }
                      />
                    ),
                )}
              </div>
              <h3>River pieces</h3>
              <small>
                One of each strip. Adding a river rearranges the board. Its
                terrain is included in the strip.
              </small>
              <div className="pieces">
                {rivers.map(([name, ...tiles], r) => (
                  <Counter
                    key={name}
                    name={name}
                    value={strips[r]}
                    icon={<Waves color="#1877b1" size={15} />}
                    minus={
                      strips[r] && numbered > tiles.filter(productive).length
                        ? adjustBy(r, -1, true)
                        : null
                    }
                    plus={
                      !strips[r] && counts[0] >= tiles.length
                        ? adjustBy(r, 1, true)
                        : null
                    }
                  />
                ))}
              </div>
              <small>
                Short and 5–6 rivers use 3 hexes. The long river uses 4. Swamps
                have no disc.
              </small>
            </>
          ) : (
            <div className="legend">
              {terrain.map(
                ([name], t) =>
                  !!counts[t] && (
                    <span key={t}>
                      {chip(t)} {name} × {counts[t]}
                    </span>
                  ),
              )}
              {runs.map(([r]) => (
                <span key={r}>
                  <Waves size={18} />
                  {rivers[r][0]}
                </span>
              ))}
            </div>
          )}
          {isCustom && (
            <p className="houseNote">
              Custom mix · Check your supply of discs and special pieces. Only
              resource and gold hexes get discs. Special pieces don’t switch
              scoring rules. Select those separately under Expansions.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
export const newWorld = (c) =>
  c.active.includes("sea") &&
  c.pick.sea === 8 &&
  !c.active.some((k) => ["dragon", "robbers"].includes(k));
export function MapPanel({ c, update, Modal }) {
  const [open, show] = useState("");
  const guide = boardGuide(c),
    map = validWorld(c.map) ? c.map : null;
  const canBuild =
    !c.active.some((k) =>
      ["dragon", "robbers", "explore", "conquer"].includes(k),
    ) && c.players.length >= 3;
  const size = c.players.length > 4;
  const book =
    open === "book" && map
      ? { id: map.large ? 3 : 2, start: map.large ? 12 : 20, name: "New World" }
      : guide;
  const change = (m) => update({ map: m });
  const viewBook = (
    <button className="link" onClick={() => show("book")}>
      <BookOpen size={17} />
      View setup
    </button>
  );
  const popup = open && (
    <Modal
      wide
      title={
        open === "map"
          ? sailingOnly(c)
            ? "Custom islands"
            : "New World"
          : book.name
      }
      close={() => show("")}
    >
      {open === "map" ? (
        <World world={map} />
      ) : (
        <>
          <a
            href={books[book.id] + "#page=" + book.start}
            target="_blank"
            rel="noreferrer"
          >
            Open PDF <ExternalLink size={15} />
          </a>
          <React.Suspense fallback={<p>Opening setup…</p>}>
            <Reader id={book.id} start={book.start} />
          </React.Suspense>
        </>
      )}
    </Modal>
  );
  if (!update)
    return (
      <>
        <button className="link" onClick={() => show(map ? "map" : "book")}>
          <Map size={18} />
          Board map
        </button>
        {popup}
      </>
    );
  return (
    <section className="mapPanel">
      <div className="worldTools">
        <h2>
          <Map />
          Board map
        </h2>
        <div className="bookLink">
          {map
            ? sailingOnly(c)
              ? "Custom islands · No scenario"
              : "New World"
            : guide.name}
          {viewBook}
        </div>
      </div>
      {map ? (
        <>
          <small>
            {sailingOnly(c)
              ? "Uses the New World frame without its island bonus. "
              : ""}
            Shared with every player when you start. Switching frames restores
            the printed tile counts.
          </small>
          {map.large !== size && (
            <small className="houseNote">
              This frame is outside the usual range for {c.players.length}{" "}
              players.
            </small>
          )}
          <World world={map} setWorld={change} />
          <button className="link" onClick={() => change(null)}>
            Use physical board only
          </button>
        </>
      ) : (
        canBuild && (
          <button
            className="outline makeWorld"
            onClick={() =>
              sailingOnly(c)
                ? change(generate(size))
                : update({
                    active: [...new Set([...c.active, "sea"])],
                    pick: { ...c.pick, sea: 8 },
                    map: generate(size),
                    ...(!newWorld(c) ? { goal: 0, omit: [] } : {}),
                  })
            }
          >
            <Shuffle size={19} />
            {sailingOnly(c)
              ? "Build random map · No scenario"
              : newWorld(c)
                ? "Build random map"
                : "Create map · Switch to Seafarers New World"}{" "}
          </button>
        )
      )}
      {popup}
    </section>
  );
}
