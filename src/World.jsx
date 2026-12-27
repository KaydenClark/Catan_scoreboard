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
  canAdjust,
  limits,
  generate,
  initial,
  inventory,
  shuffleWorld,
  shufflePips,
  validWorld,
  islandCount,
  pips,
  discs,
} from "./world.js";
import { Reader, boardGuide } from "./rules.jsx";
import {
  planFor,
  freeBoard,
  rollPlan,
  validPlan,
  mayShufflePips,
  swapTiles,
  shuffleTerrain,
} from "./boards.js";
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
function Chart({ world, plan, onEdit }) {
  const { cells, runs, large } = world,
    g = plan?.g ?? frame(large);
  const [zoom, setZoom] = useState(false);
  const [edit, mode] = useState("");
  // A different frame or shuffle invalidates the selection before the next render.
  const [selection, setSelection] = useState(null);
  const focus = selection?.world === world ? selection.index : null;
  const select = (index) =>
    setSelection(index === null ? null : { world, index });
  const [notice, setNotice] = useState(null);
  const message = notice?.world === world ? notice.text : "";
  const say = (text, board = world) => setNotice({ world: board, text });
  const available = (i) =>
    plan?.marks[i] !== "-" &&
    (!plan || world.unlocked || plan.moving.includes(i)) &&
    !runs.some((r) => r.slice(1).includes(i));
  const destination = (i) =>
    focus != null && i !== focus && swapTiles(world, plan, focus, i, edit);
  function click(i) {
    say("");
    if (!edit || focus === i) {
      select(i === focus ? null : i);
      return;
    }
    if (!available(i) || (edit === "numbers" && !cells[i][1])) {
      say("That position is fixed. Choose another tile.");
      return;
    }
    if (focus === null) {
      if (!g.ids.some((j) => swapTiles(world, plan, i, j, edit))) {
        say("No legal swap for this tile. Choose another tile.");
        return;
      }
      select(i);
      return;
    }
    const next = destination(i);
    if (!next) {
      say(
        "Choose a highlighted tile. Keep regions, rivers and number spacing intact.",
      );
      return;
    }
    onEdit(next);
    select(null);
    say("Swapped. Choose another tile or finish editing.", next);
  }
  const xy = (i) => {
    const point = [
      (g.points[i][0] + 0.57) * 80,
      54 + g.points[i][1] * 40 * Math.sqrt(3),
    ];
    return plan?.columns ? point.reverse() : point;
  };
  const width = g.w * 80 + 12,
    height = 108 + (g.rows.length - 1) * 40 * Math.sqrt(3);
  const shape = plan?.columns
    ? "M-46 0 -23 40 23 40 46 0 23 -40 -23 -40Z"
    : "M0 -46 40 -23 40 23 0 46 -40 23 -40 -23Z";
  const pinned = !world.unlocked && (plan?.numbers || plan?.spiral);
  const describe = (i) => {
    const [t, n] = cells[i],
      river = runs.find((run) => run.slice(1).includes(i));
    return (
      (river ? rivers[river[0]][0] + " · " : "") +
      (plan?.soccer && t === 15 ? "Soccer pitch" : terrain[t][0]) +
      (world.letters?.[i]
        ? " · " + world.letters[i]
        : n
          ? " · " +
            (plan?.double && (n === 12 || n === 2) ? "2/12" : n) +
            " · " +
            pips(n) +
            " pips"
          : "")
    );
  };
  const active = focus !== null && cells[focus];
  return (
    <>
      {onEdit && (
        <div className="editMap">
          <button
            className="outline"
            aria-pressed={!!edit}
            onClick={() => {
              select(null);
              say("");
              mode(edit ? "" : "tiles");
            }}
          >
            {edit ? "Done editing" : "Edit map"}
          </button>
          {edit && !pinned && !world.letters && (
            <select
              aria-label="Swap mode"
              value={edit}
              onChange={(e) => {
                select(null);
                say("");
                mode(e.target.value);
              }}
            >
              <option value="tiles">Tiles and discs</option>
              <option value="terrain">Terrain only</option>
              <option value="numbers">Numbers only</option>
            </select>
          )}
        </div>
      )}
      {edit && (
        <small role="status">
          {message ||
            (focus === null
              ? "Select a tile, then choose a highlighted destination."
              : describe(focus) + " · Tap again to cancel.")}
          {pinned ? " Printed numbers stay in place." : ""}
        </small>
      )}
      <div className={"mapScroll" + (zoom ? " zoomMap" : "")}>
        <svg
          viewBox={
            "0 0 " +
            (plan?.columns ? [height, width] : [width, height]).join(" ")
          }
          className="world"
          role={edit ? "group" : "img"}
          aria-label={"Board map with " + cells.length + " hexes"}
        >
          {cells.map(
            ([t], i) =>
              plan?.marks[i] !== "-" && (
                <path
                  key={i}
                  transform={"translate(" + xy(i) + ")"}
                  d={shape}
                  stroke={focus === i ? "#182839" : "#fff8df"}
                  strokeWidth={focus === i ? 6 : 1.8}
                  opacity={
                    edit && focus !== null && i !== focus && !destination(i)
                      ? 0.45
                      : 1
                  }
                  fill={terrain[t][1]}
                />
              ),
          )}
          {runs.map(([r, ...line]) => (
            <g key={"river-" + r}>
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
          {cells.map(
            ([t, n], i) =>
              plan?.marks[i] !== "-" && (
                <g
                  key={i}
                  transform={"translate(" + xy(i) + ")"}
                  role={edit ? "button" : undefined}
                  aria-label={edit ? describe(i) : undefined}
                  tabIndex={edit ? 0 : undefined}
                  aria-pressed={edit ? focus === i : undefined}
                  onKeyDown={(e) => {
                    if (edit && (e.key === "Enter" || e.key === " ")) {
                      e.preventDefault();
                      click(i);
                    }
                  }}
                  onClick={() => click(i)}
                >
                  <title>{describe(i)}</title>
                  {t !== 0 ? (
                    <Icon
                      type={t}
                      x={n || world.letters?.[i] ? -11 : -16}
                      y={n || world.letters?.[i] ? 14 : -16}
                      size={n || world.letters?.[i] ? 22 : 32}
                      strokeWidth={2.6}
                    />
                  ) : (
                    <Waves x="-13" y="-13" size="26" color="#22768b" />
                  )}
                  {plan?.villages?.[world.villageOrigins?.[i] ?? i]?.map(
                    (v, k) => (
                      <g
                        key={k}
                        transform={"translate(0," + (k ? 26 : -26) + ")"}
                      >
                        <circle r={14} fill="#fff6d9" />
                        <text
                          fontSize={17}
                          fontWeight="bold"
                          y={6}
                          textAnchor="middle"
                        >
                          {v}
                        </text>
                      </g>
                    ),
                  )}
                  {!!world.letters?.[i] && (
                    <g>
                      <circle cy="-10" r="20" fill="#e1f2fa" />
                      <text
                        y="-4"
                        fontSize="19"
                        fontWeight="800"
                        textAnchor="middle"
                      >
                        {world.letters[i]}
                      </text>
                    </g>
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
                        fontSize={plan?.double && n === 12 ? 17 : 26}
                        fontWeight="850"
                        textAnchor="middle"
                      >
                        {plan?.double &&
                        (n === 12 || (plan.id.startsWith("robbers") && n === 2))
                          ? "2/12"
                          : n}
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
                    d={shape}
                    stroke={
                      edit && focus === i
                        ? "#322014"
                        : edit && destination(i)
                          ? "#fff59a"
                          : "none"
                    }
                    strokeWidth={5}
                    fill="transparent"
                  />
                </g>
              ),
          )}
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
function Shuffles({ world, plan, change }) {
  const canBalance = mayShufflePips(plan, world);
  return (
    <div className="shuffleActions" role="group" aria-label="Shuffle board">
      <button
        className="shuffle"
        onClick={() =>
          change(plan ? rollPlan(plan, world) : shuffleWorld(world))
        }
        title={
          plan
            ? "Shuffle permitted terrain and discs"
            : "Rearrange terrain, rivers and number discs"
        }
      >
        <Shuffle size={17} />
        Whole map
      </button>
      <button
        className="shuffle"
        onClick={() => change(shuffleTerrain(world, plan))}
        title="Keep the coastline, special pieces and number discs in place"
      >
        <Shuffle size={17} />
        Shuffle terrain
      </button>
      <button
        className="shuffle"
        disabled={!canBalance}
        onClick={() =>
          change(plan ? rollPlan(plan, world, true) : shufflePips(world))
        }
        title="Rebalance only the number discs"
      >
        <Shuffle size={17} />
        Pip balance
      </button>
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
  const stock = limits(large);
  const change = (t, d, r = false) =>
    canAdjust(world, t, d, r) ? adjustBy(t, d, r) : null;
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
                {l ? "63 hexes" : "42 hexes"}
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
              <Shuffles world={world} change={setWorld} />
              <small>
                {canShufflePips
                  ? "Whole map moves everything. Shuffle terrain keeps the coastline and discs. Pip balance moves only numbers."
                  : "Pip balance needs at least two different numbers."}
              </small>
            </>
          )}
          <Chart world={world} onEdit={setWorld} />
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
              pips per terrain and keeps identical numbers apart. Red numbers
              never touch or land on gold.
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
                Counts show pieces used / available from one Base, Seafarers and
                Traders & Barbarians set{large ? " with 5–6 extensions" : ""}.
                Adding tiles uses water. At the water limit, add a land tile
                before removing one. Each change rebalances the discs.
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
                      stock[t] > 0 && (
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
                    t !== 8 &&
                    stock[t] > 0 && (
                      <Counter
                        key={name}
                        name={name}
                        value={counts[t] + "/" + stock[t]}
                        icon={chip(t)}
                        minus={t === 0 ? change(exchange, 1) : change(t, -1)}
                        plus={t === 0 ? change(exchange, -1) : change(t, 1)}
                      />
                    ),
                )}
              </div>
              <h3>River pieces</h3>
              <small>
                Each river includes its own terrain. River strips use three or
                four water spaces.
              </small>
              <div className="pieces">
                {rivers.map(
                  ([name], r) =>
                    (large || r !== 2) && (
                      <Counter
                        key={name}
                        name={name}
                        value={strips[r] + "/1"}
                        icon={<Waves color="#1877b1" size={15} />}
                        minus={change(r, -1, true)}
                        plus={change(r, 1, true)}
                      />
                    ),
                )}
              </div>
              <small>
                Short rivers use 3 hexes. The long river uses 4. Swamps have no
                disc.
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
              Custom mix · Only resource and gold hexes get discs. Special
              pieces don’t switch scoring rules. Select those separately under
              Expansions.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
function Illustration({ book }) {
  const [show, toggle] = useState(false);
  return (
    <details className="balance" onToggle={(e) => toggle(e.currentTarget.open)}>
      <summary>Illustrated rules and starting pieces</summary>
      {show && <Reference book={book} />}
    </details>
  );
}
function Reference({ book }) {
  const pair =
    (book.id === 2 && [12, 14, 16, 18].includes(book.start)) ||
    (book.id === 8 && book.start === 6);
  return (
    <div className="boardReference" key={book.id + "-" + book.start}>
      <a
        href={books[book.id] + "#page=" + book.start}
        target="_blank"
        rel="noreferrer"
      >
        Open illustrated setup <ExternalLink size={15} />
      </a>
      <React.Suspense fallback={<p>Opening setup…</p>}>
        <div className={pair ? "spreadReader" : ""}>
          <div>
            <Reader id={book.id} start={book.start} />
          </div>
          {pair && (
            <div>
              <Reader id={book.id} start={book.start + 1} />
            </div>
          )}
        </div>
      </React.Suspense>
    </div>
  );
}
function ScenarioMap({ plan, layout, change }) {
  const original =
    plan.seed &&
    !layout.unlocked &&
    plan.seed.every(
      ([t, n], i) => t === layout.cells[i][0] && n === layout.cells[i][1],
    );
  return (
    <>
      <div className="scenarioLayout">
        <div>
          {change && (
            <>
              <Shuffles world={layout} plan={plan} change={change} />
              <small>
                Shuffle terrain keeps the coastline, special pieces and numbers
                in place.
              </small>
              <div className="mapOptions">
                {!layout.unlocked && (
                  <button
                    className="link"
                    onClick={() => change({ ...layout, unlocked: true })}
                  >
                    Unlock fixed positions
                  </button>
                )}
                <button className="link" onClick={() => change(rollPlan(plan))}>
                  <RotateCcw size={15} />
                  {plan.seed ? "Restore printed setup" : "Reset map"}
                </button>
              </div>
            </>
          )}
          <Chart
            key={plan.id + !!layout.unlocked}
            world={layout}
            plan={plan}
            onEdit={change}
          />
        </div>
        <div>
          <h3>
            {layout.unlocked
              ? "Free edit"
              : original
                ? "Printed setup"
                : plan.seed
                  ? "Custom layout"
                  : "Variable setup"}
          </h3>
          <p>
            {layout.unlocked
              ? "You can swap across regions and move water. Shuffling keeps your new coastline. Reset to restore the scenario restrictions."
              : plan.note}
          </p>
          {change && !layout.unlocked && (
            <small>
              {plan.seed
                ? "Shuffling or editing the printed setup creates a house variation."
                : !mayShufflePips(plan, layout)
                  ? "Number positions are fixed. Unlock them to customize the layout."
                  : "Pip balance moves only numbers."}
            </small>
          )}
          {layout.letters && (
            <p>
              Follow the printed 5–6 letter sequence on the physical discs. The
              spiral here would put matching numbers together.
            </p>
          )}
          <small>
            Check the illustrated setup for ports, starting pieces and markers.
          </small>
          <div className="legend">
            {terrain.map(([label], t) => {
              const count = layout.cells.filter(
                ([kind], i) => kind === t && plan.marks[i] !== "-",
              ).length;
              return (
                !!count && (
                  <span key={t}>
                    <i style={{ background: terrain[t][1] }}>
                      <Icon type={t} size={16} />
                    </i>
                    {plan.soccer && t === 15
                      ? "Pitch"
                      : t === 14
                        ? "Hidden"
                        : label}{" "}
                    × {count}
                  </span>
                )
              );
            })}
          </div>
        </div>
      </div>
    </>
  );
}
export function MapPanel({ c, update, Modal }) {
  const [open, show] = useState(false);
  const free = freeBoard(c);
  const map = free && validWorld(c.map) ? c.map : null;
  const plan = free ? null : planFor(c);
  const layout = validPlan(plan, c.layout) ? c.layout : null;
  const guide = boardGuide(c);
  const book = map
    ? {
        id: map.large ? 3 : 2,
        start: map.large ? 12 : 20,
        name: sailingOnly(c) ? "Custom islands" : "New World",
      }
    : guide;
  const change = update
    ? (m) =>
        update({
          map: m,
          layout: null,
          preferredFrame: m.large !== map?.large ? m.large : c.preferredFrame,
        })
    : undefined;
  const changeLayout = update ? (next) => update({ layout: next }) : undefined;
  const view = map ? (
    <World world={map} setWorld={change} />
  ) : layout ? (
    <ScenarioMap layout={layout} plan={plan} change={changeLayout} />
  ) : null;
  const popup = open && (
    <Modal wide title={book.name} close={() => show(false)}>
      {view}
      {view ? <Illustration book={book} /> : <Reference book={book} />}
    </Modal>
  );
  if (!update)
    return (
      <>
        <button className="link" onClick={() => show(true)}>
          <Map size={18} />
          Board map
        </button>
        {popup}
      </>
    );
  const canBuild =
    !c.active.some((k) =>
      ["dragon", "robbers", "explore", "conquer"].includes(k),
    ) && c.players.length >= 3;
  return (
    <section className="mapPanel">
      <div className="worldTools">
        <h2>
          <Map />
          Board map
        </h2>
        <div className="bookLink">
          {book.name}
          <button className="link" onClick={() => show(true)}>
            <BookOpen size={17} />
            View setup
          </button>
        </div>
      </div>
      {map ? (
        <>
          <small>
            {sailingOnly(c)
              ? "The New World frame adds no island bonus here. "
              : ""}
            Shared when you start. Switching frames restores the printed tile
            counts.
          </small>

          {view}
        </>
      ) : (
        view
      )}
      {!map && canBuild && (
        <button
          className="outline makeWorld"
          onClick={() =>
            update({
              active: [...new Set([...c.active, "sea"])],
              pick: { ...c.pick, sea: 8 },
              map: generate(c.preferredFrame ?? c.players.length > 4),
              layout: null,
              goal: 0,
              omit: [],
            })
          }
        >
          <Shuffle size={19} />
          Switch to Seafarers · New World
        </button>
      )}
      {popup}
    </section>
  );
}
