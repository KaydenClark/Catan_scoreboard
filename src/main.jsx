import React, { useState as state, useEffect as effect, useRef } from "react";
import { createRoot } from "react-dom/client";
import {
  BookOpen,
  Users,
  ArrowRight,
  LockKeyhole,
  Layers,
  Plus,
  Minus,
  Check,
  Trophy,
  ChevronDown,
  X,
  Share2,
  Undo2,
  RotateCcw,
  Pencil,
  Copy,
  EyeOff,
  LogOut,
  Settings2,
  Info,
  DoorOpen,
  ExternalLink,
} from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import "@fontsource/lora/latin-700.css";
import "@fontsource-variable/dm-sans/index.css";
import {
  defaults,
  sailingOnly,
  roomSettings,
  groups,
  options,
  variants,
  colors,
  names,
  profile,
  totals,
} from "./model.js";
import { MapPanel } from "./World.jsx";
import { planFor, rollPlan, freeBoard } from "./boards.js";
import { methods, scoreValue, scoreHelp } from "./scoreHelp.js";
import { generate } from "./world.js";
import { Scenario, highlights } from "./Scenario.jsx";
import { Rules, scenarioName, variantTips } from "./rules.jsx";
import "./style.css";
import "./world.css";

const endpoint = "https://qgutgiuxtpzeofwbpnud.supabase.co/functions/v1/score";
const hash = new URLSearchParams(location.hash.slice(1));
const firstRoom = hash.get("room") || localStorage.activeRoom || "";
const initialKey =
  hash.get("recover") ||
  localStorage["key:" + firstRoom] ||
  crypto.randomUUID();
if (location.hash) history.replaceState(null, "", location.pathname);
const codes = (s) =>
  s
    .toUpperCase()
    .replace(/[^A-Z2-9]/g, "")
    .slice(0, 8);
function House({ color }) {
  return (
    <svg
      width="40"
      height="40"
      viewBox="0 0 42 42"
      style={{
        color: colors[color],
        filter: "drop-shadow(0 2px 1px #41230c26)",
      }}
      aria-hidden="true"
    >
      <path fill="currentColor" d="M3 20 14 9 28 3 39 13V31L24 39 3 36Z" />
      <path fill="#0003" d="M3 20 14 9 24 19V39L3 36Z" />
      <path fill="#fff3" d="M14 9 28 3 39 13 24 19Z" />
      <path
        fill="none"
        stroke="#361e162a"
        d="M3 20 14 9 28 3 39 13V31L24 39 3 36ZM14 9 24 19 39 13M24 19V39M17 9 27 18M21 7 31 16M25 5 35 15M7 20V36M12 16V37M20 20V38M31 18V35"
      />
    </svg>
  );
}
function Step({
  label,
  value,
  min = 0,
  max = 99,
  change,
  suffix = "",
  disabled = false,
}) {
  return (
    <div className="step">
      <button
        aria-label={"Decrease " + label}
        disabled={disabled || value <= min}
        onClick={() => change(-1)}
      >
        <Minus />
      </button>
      <b>
        {value}
        {suffix}
      </b>
      <button
        aria-label={"Increase " + label}
        disabled={disabled || value >= max}
        onClick={() => change(1)}
      >
        <Plus />
      </button>
    </div>
  );
}
function Modal({ title, close, children, wide }) {
  const ref = useRef();
  effect(() => {
    const d = ref.current;
    d.showModal();
    return () => d.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className={wide ? "wide" : ""}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close();
      }}
    >
      <section>
        <div className="bar">
          <h2>{title}</h2>
          <button onClick={close} aria-label="Close">
            <X />
          </button>
        </div>
        {children}
      </section>
    </dialog>
  );
}
function Setup({ start, join, busy }) {
  const [c, set] = state(() => {
      const initial = defaults();
      return { ...initial, layout: rollPlan(planFor(initial)) };
    }),
    [more, expand] = state(false),
    [customLabel, label] = state(""),
    [v, pts] = state("1"),
    [kind, mode] = state("count");
  const update = (x) => set({ ...c, ...x }),
    pick = (x) => {
      const next = { ...c, ...x };
      const large = next.players.length > 4;
      const changedFrame =
        c.map && large !== c.players.length > 4 && c.map.large !== large;
      let map = null;
      if (freeBoard(next)) {
        if (c.map) map = changedFrame ? generate(large) : c.map;
        else map = generate(large);
      }
      const plan = map ? null : planFor(next);
      const layout = plan
        ? c.layout?.id === plan.id
          ? c.layout
          : rollPlan(plan)
        : null;
      const keep = profile(next).all.map((x) => x.id);
      update({
        ...x,
        map,
        layout,
        goal: 0,
        omit: c.omit.filter((id) => keep.includes(id)),
      });
    },
    { goal, official, issues, all, rows } = profile(c);
  const flip = (a, k) => (a.includes(k) ? a.filter((x) => x !== k) : [...a, k]);
  const count = (delta) => {
    const players =
      delta < 0
        ? c.players.slice(0, -1)
        : [
            ...c.players,
            {
              name: "",
              color: names.find((x) => !c.players.some((p) => p.color === x)),
            },
          ];
    const two = players.length === 2 && !c.active.includes("explore");
    pick({
      players,
      active: two ? [...new Set([...c.active, "trade"])] : c.active,
      extra: two
        ? [...new Set([...c.extra, "two"])]
        : c.extra.filter((x) => x !== "two"),
    });
  };
  function toggle(k) {
    let active = flip(c.active, k),
      next = { ...c.pick };
    if (active.includes(k)) {
      if (["dragon", "robbers"].includes(k)) active.push("sea");
      if (k === "conquer") active.push("city");
      if (k === "trade") next.trade = 0;
      if (k === "sea") next.sea = null;
    }
    pick({ active: [...new Set(active)], pick: next });
  }
  const expansion = (k, i) => {
    const on = c.active.includes(k);
    return (
      <div key={k} className="group">
        <div className="hint">
          <label className={"exp " + (on ? "chosen" : "")}>
            <span
              className="tile"
              style={{
                backgroundPosition:
                  (i % 3) * 50 + "% " + (i > 2 ? 100 : 0) + "%",
              }}
            />
            {groups[k]}
            <input
              type="checkbox"
              aria-describedby={"help-" + k}
              checked={on}
              onChange={() => toggle(k)}
              disabled={k === "base"}
            />
            {k === "base" && <LockKeyhole size={15} />}
          </label>
          <span
            id={"help-" + k}
            className={
              "tip" + (on && !options[k] && k !== "base" ? " showTouch" : "")
            }
            role="tooltip"
          >
            {highlights[k]}
          </span>
        </div>
        {on &&
          options[k] &&
          !(
            k === "sea" &&
            ["dragon", "robbers"].some((x) => c.active.includes(x))
          ) && <Scenario c={c} k={k} pick={pick} />}
        {on && k === "trade" && (
          <div className="variants">
            {Object.entries(variants).map(([id, name]) => (
              <label key={id} className="variantHint">
                <input
                  type="checkbox"
                  checked={c.extra.includes(id)}
                  onChange={() => pick({ extra: flip(c.extra, id) })}
                />
                {name}
                <span
                  className={"tip" + (c.extra.includes(id) ? " showTouch" : "")}
                  role="tooltip"
                >
                  {variantTips[id]}
                </span>
              </label>
            ))}
          </div>
        )}
      </div>
    );
  };
  return (
    <>
      <h1>New game</h1>
      <main className="paper setup">
        <div className="split">
          <section>
            <div className="bar">
              <h2>
                <Users />
                Players
              </h2>
              <Step
                label="players"
                min={2}
                max={6}
                value={c.players.length}
                change={count}
              />
            </div>
            <div className="players">
              {c.players.map((p, i) => (
                <div className="player" key={i}>
                  <label className="swatch">
                    <House color={p.color} />
                    <ChevronDown size={14} />
                    <select
                      aria-label={"Color " + (i + 1)}
                      value={p.color}
                      onChange={(e) =>
                        update({
                          players: c.players.map((q, j) => ({
                            ...q,
                            color:
                              i === j
                                ? e.target.value
                                : q.color === e.target.value
                                  ? p.color
                                  : q.color,
                          })),
                        })
                      }
                    >
                      {names.map((color) => (
                        <option key={color}>{color}</option>
                      ))}
                    </select>
                  </label>
                  <input
                    aria-label={"Player " + (i + 1)}
                    placeholder={"Player " + (i + 1)}
                    maxLength={32}
                    value={p.name}
                    onChange={(e) =>
                      update({
                        players: c.players.map((q, j) =>
                          i === j ? { ...q, name: e.target.value } : q,
                        ),
                      })
                    }
                  />
                </div>
              ))}
            </div>
            <div className="bar goal">
              <div>
                <h2>
                  <Trophy />
                  Victory goal
                </h2>
                {!c.goal ? (
                  <small>
                    {c.custom || issues.length || sailingOnly(c)
                      ? "Suggested"
                      : "Official"}
                  </small>
                ) : (
                  <button className="link" onClick={() => update({ goal: 0 })}>
                    Reset to {official}
                  </button>
                )}
              </div>
              <Step
                label="goal"
                min={1}
                value={goal}
                suffix=" VP"
                change={(d) => update({ goal: goal + d })}
              />
            </div>
          </section>
          <section>
            <h2>
              <Layers />
              Expansions
            </h2>
            <div className="expansions">
              {Object.keys(groups).slice(0, 5).map(expansion)}
            </div>
            <button
              className="disclose"
              onClick={() => expand(!more)}
              aria-expanded={more}
            >
              <BookOpen />
              Variants & scenarios
              <ChevronDown />
            </button>
            {Object.keys(groups)
              .slice(5)
              .map((k) => (more || c.active.includes(k)) && expansion(k, 5))}
          </section>
        </div>
        <MapPanel c={c} update={update} Modal={Modal} />
        {issues.length > 0 && (
          <div className="warning">
            {issues.map((x) => (
              <div key={x}>{x}</div>
            ))}
          </div>
        )}
        {c.custom && (
          <section className="custom">
            <h3>Custom scoring</h3>
            <small>
              Choose what appears on the scoreboard. The list follows your
              expansions, scenarios and variants. Uncheck a rule to leave it
              out.
            </small>
            <div className="scoreOptions">
              {all.map((x) => (
                <label key={x.id}>
                  <input
                    type="checkbox"
                    checked={!c.omit.includes(x.id)}
                    onChange={() => update({ omit: flip(c.omit, x.id) })}
                  />
                  <span>
                    <b>{x.label}</b> <em>{scoreValue(x)}</em>
                    <span className="scoreSource">
                      {x.id.startsWith("custom")
                        ? "House rule"
                        : x.id === "route" && c.active.includes("sea")
                          ? groups.sea
                          : groups[x.book]}
                    </span>
                    <small>{scoreHelp(x, c)}</small>
                  </span>
                </label>
              ))}
            </div>
            <h4>Add a house rule</h4>
            <small>
              Give it a name and enter its VP value. Use a negative number for a
              penalty.
            </small>
            <div className="line">
              <input
                aria-label="Category name"
                placeholder="Category name"
                maxLength={32}
                value={customLabel}
                onChange={(e) => label(e.target.value)}
              />
              <input
                aria-label="Points"
                type="number"
                min="-20"
                max="20"
                value={v}
                onChange={(e) => pts(e.target.value)}
              />
              <select
                aria-label="Control type"
                value={kind}
                onChange={(e) => mode(e.target.value)}
              >
                <option value="count">Counter</option>
                <option value="award">Exclusive</option>
                <option value="toggle">Toggle</option>
              </select>
              <button
                disabled={
                  !customLabel.trim() ||
                  !Number.isInteger(+v) ||
                  Math.abs(+v) > 20 ||
                  c.add.length >= 20
                }
                onClick={() => {
                  update({
                    add: [
                      ...c.add,
                      { label: customLabel, points: +v, mode: kind },
                    ],
                  });
                  label("");
                }}
              >
                Add
              </button>
            </div>
            <small aria-live="polite">{methods[kind]}</small>
          </section>
        )}
        <button
          className="primary start"
          disabled={busy || (!c.custom && !!issues.length) || !rows.length}
          onClick={() => start(roomSettings(c))}
        >
          {busy ? "Starting…" : "Start game"}
          <ArrowRight />
        </button>
        <div className="bottom">
          <button className="link" onClick={join}>
            Join game
          </button>
          <button
            className="link"
            onClick={() => update({ custom: !c.custom })}
          >
            <Settings2 size={17} />
            {c.custom ? "Use presets" : "Custom game"}
          </button>
        </div>
      </main>
    </>
  );
}
function CopyLink({ text, children }) {
  const [copied, set] = state(false);
  return (
    <button
      className="outline"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          set(true);
          setTimeout(() => set(false), 2200);
        } catch {
          prompt("Copy this link", text);
        }
      }}
    >
      {copied ? <Check /> : <Copy />}
      {copied ? "Copied" : children}
    </button>
  );
}
function Invite({ game, token }) {
  const url = location.origin + location.pathname + "#room=" + game.room;
  return (
    <div className="center">
      <p>Scan to join or enter this room code</p>
      <QRCodeSVG value={url} size={172} marginSize={2} />
      <h2 className="code">{game.room}</h2>
      <div className="line">
        <CopyLink text={url}>Copy invite</CopyLink>
        {navigator.share && (
          <button
            className="outline"
            onClick={() =>
              navigator.share({ url, title: "Join my table" }).catch(() => {})
            }
          >
            <Share2 />
            Share
          </button>
        )}
      </div>
      {game.host && (
        <details>
          <summary>Host recovery</summary>
          <p>Keep this private. Anyone with this link can manage the table.</p>
          <CopyLink text={url + "&recover=" + token}>Copy host link</CopyLink>
        </details>
      )}
    </div>
  );
}
function Seat({ g, send, busy, edit, close }) {
  const [i, set] = state(edit ?? -1),
    [name, rename] = state(edit != null ? g.config.players[edit].name : "");
  return (
    <>
      {edit == null &&
        g.config.players.map((p, j) => (
          <div className="bar" key={j}>
            <button
              className={"seat " + (j === i ? "chosen" : "")}
              disabled={g.taken.includes(j)}
              onClick={() => {
                set(j);
                rename(p.name);
              }}
            >
              <House color={p.color} />
              {p.name}
              {g.taken.includes(j) ? " · taken" : j === i ? <Check /> : null}
            </button>
            {g.host && g.taken.includes(j) && (
              <button
                className="link"
                onClick={() =>
                  confirm("Free this seat? The score stays.") &&
                  send({ type: "release", i: j })
                }
              >
                Free
              </button>
            )}
          </div>
        ))}
      {i >= 0 && (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            if (await send({ type: edit != null ? "name" : "claim", i, name }))
              close();
          }}
        >
          <input
            aria-label="Your name"
            placeholder="Your name"
            maxLength={32}
            value={name}
            onFocus={(e) => e.target.select()}
            onChange={(e) => rename(e.target.value)}
          />
          <button disabled={busy} className="primary">
            {edit != null ? "Save name" : "Claim seat"}
          </button>
        </form>
      )}
      {edit == null && (
        <button className="link" onClick={close}>
          View scoreboard
        </button>
      )}
    </>
  );
}

function Board({ g, send, busy, open }) {
  const c = g.config,
    p = profile(c),
    [chosen, select] = state(g.mine >= 0 ? g.mine : 0);
  const i = chosen,
    player = c.players[i],
    edit = (g.host || g.mine === i) && !g.winner;
  const results = totals(c, g.scores),
    rank = [...results].sort((a, b) => b.total - a.total);
  const hiddenKey = "hidden:" + g.round + ":" + i,
    [secrets, set] = state(() =>
      c.players.map((_, j) =>
        Number(localStorage["hidden:" + g.round + ":" + j] || 0),
      ),
    );
  const secret = (v) => {
    localStorage[hiddenKey] = v;
    set(secrets.map((x, j) => (j === i ? v : x)));
  };
  const eligible = rank.filter((x) => x.eligible);
  effect(() => {
    if (g.mine >= 0) select(g.mine);
  }, [g.mine]);
  const showSecret =
    edit &&
    p.rows.some((x) => x.id === "card") &&
    (g.mine === i || (g.host && !g.taken.includes(i)));
  return (
    <>
      <h1>Scoreboard</h1>
      <main className="paper live">
        <div className="bar toolbar">
          <button onClick={() => open("invite")} className="outline">
            <Share2 />
            Invite players
          </button>
          <button onClick={() => open("seats")}>
            <Users />
            {g.host ? "Seats" : g.mine < 0 ? "Join" : "My seat"}
          </button>
          <button
            disabled={busy || !g.canUndo || !!g.winner}
            onClick={() => send({ type: "undo" })}
          >
            <Undo2 />
            Undo
          </button>
          {g.host ? (
            <button onClick={() => open("reset")}>
              <RotateCcw />
              Reset
            </button>
          ) : (
            <button onClick={() => open("leave")}>
              <LogOut />
              Leave
            </button>
          )}
        </div>
        <div className="meta">
          {c.custom ? "Custom · " : ""}
          {c.active
            .map((k) => {
              const general =
                (k === "sea" &&
                  (sailingOnly(c) ||
                    c.active.some((x) => ["dragon", "robbers"].includes(x)))) ||
                (k === "trade" && !c.pick.trade);
              return options[k] && !general
                ? scenarioName(c, k, c.pick[k] ?? 0)
                : groups[k];
            })
            .concat(
              c.active.includes("trade")
                ? c.extra.map((id) => variants[id])
                : [],
            )
            .join(" · ")}{" "}
          <MapPanel c={c} Modal={Modal} />
        </div>
        <div className="standings">
          {rank.map(({ i: j, total, target }) => (
            <button
              key={j}
              aria-pressed={j === i}
              className={"rank " + (j === i ? "selected" : "")}
              style={{ "--player": colors[c.players[j].color] }}
              onClick={() => select(j)}
            >
              <House color={c.players[j].color} />
              <strong>
                {c.players[j].name}
                {g.mine === j ? " (you)" : ""}
              </strong>
              <span>
                <b>{total}</b> / {target} VP
              </span>
            </button>
          ))}
        </div>
        {g.winner ? (
          <div className="result">
            <Trophy />
            {g.winner.length
              ? g.winner.map((j) => c.players[j].name).join(" & ") +
                (g.winner.length === 1 ? " wins!" : " win!")
              : "Game over · no winner"}
            {g.host && (
              <button className="link" onClick={() => open("reset")}>
                Play again
              </button>
            )}
          </div>
        ) : eligible.length > 0 ? (
          <div className="result">
            <Trophy />
            {eligible.map((x) => c.players[x.i].name).join(", ")} can claim
            victory.{" "}
            {g.host ? (
              <button className="link" onClick={() => open("finish")}>
                Confirm result
              </button>
            ) : (
              "Host confirms the result."
            )}
          </div>
        ) : null}
        <section className="sheet">
          <div className="bar">
            <h2>
              <House color={player.color} />
              {player.name}
              {edit && (
                <button aria-label="Edit name" onClick={() => open("edit", i)}>
                  <Pencil size={18} />
                </button>
              )}
            </h2>
            <b>{results[i].total} VP</b>
          </div>
          {!edit && !g.winner && (
            <small>
              {g.mine < 0
                ? "Claim a seat to score."
                : "Select your seat to make changes."}
            </small>
          )}
          {p.rows.map((x) => {
            const val = g.scores[i][x.id],
              change = (delta) => send({ type: "score", id: x.id, i, delta });
            const detail =
              x.id === "boot"
                ? "+1 VP to win"
                : x.id === "wonder"
                  ? "4 levels to finish"
                  : x.id === "fort"
                    ? "Required to win"
                    : x.points === 0.5
                      ? "1 VP per pair"
                      : (x.points > 0 ? "+" : "") +
                        x.points +
                        " VP" +
                        (x.mode === "count" ? " each" : "");
            return (
              <div className="score" key={x.id}>
                <button className="help" onClick={() => open("rules", x)}>
                  <span>
                    {x.label}
                    <small>{detail}</small>
                  </span>
                  <Info size={14} />
                </button>
                {x.mode === "count" ? (
                  <Step
                    label={x.label}
                    value={val}
                    max={x.limit}
                    change={change}
                    disabled={!edit || busy}
                  />
                ) : (
                  <button
                    className={"award " + (val ? "on" : "")}
                    aria-pressed={!!val}
                    aria-label={x.label}
                    disabled={!edit || busy}
                    onClick={() => change(val ? -1 : 1)}
                  >
                    {val ? (
                      <>
                        <Check size={18} />
                        Active
                      </>
                    ) : x.mode === "award" && g.scores.some((v) => v[x.id]) ? (
                      "Transfer"
                    ) : (
                      "Assign"
                    )}
                  </button>
                )}
              </div>
            );
          })}
          {showSecret && (
            <details className="private">
              <summary>
                <EyeOff />
                Private points on this device
              </summary>
              <div className="bar">
                <b>Private total · {results[i].total + secrets[i]} VP</b>
                <Step
                  value={secrets[i]}
                  label="hidden points"
                  change={(d) => secret(secrets[i] + d)}
                />
              </div>
              <p>
                Only on this browser. Reveal cards on your turn to add them to
                the shared score.
              </p>
              <button
                disabled={!secrets[i] || busy}
                className="outline"
                onClick={async () => {
                  if (await send({ type: "score", i, id: "card", delta: 1 }))
                    secret(secrets[i] - 1);
                }}
              >
                Reveal one VP
              </button>
            </details>
          )}
        </section>
        {g.host && (
          <div className="bottom">
            {g.winner ? (
              <button className="link" onClick={() => send({ type: "reopen" })}>
                Reopen game
              </button>
            ) : (
              <button className="link" onClick={() => open("finish")}>
                End game
              </button>
            )}
          </div>
        )}
      </main>
    </>
  );
}
function Finish({ g, send, busy, close }) {
  const [wins, set] = state(
    totals(g.config, g.scores)
      .filter((x) => x.eligible)
      .map((x) => x.i),
  );
  return (
    <>
      <p>
        Check whose turn it is and resolve scenario conditions first. Select the
        winner or tied winners. Leave all clear for a shared defeat.
      </p>
      {g.config.players.map((p, i) => (
        <label className="seat" key={i}>
          <House color={p.color} />
          {p.name}
          <input
            type="checkbox"
            checked={wins.includes(i)}
            onChange={() =>
              set(wins.includes(i) ? wins.filter((x) => x !== i) : [...wins, i])
            }
          />
        </label>
      ))}
      <button
        className="primary"
        disabled={busy}
        onClick={async () => {
          if (await send({ type: "finish", winner: wins })) close();
        }}
      >
        Confirm result
      </button>
    </>
  );
}
function App() {
  const [g, set] = state(null),
    [modal, show] = state({}),
    [busy, wait] = state(false),
    [error, warn] = state(""),
    [code, enter] = state(""),
    [offline, off] = state(false),
    [loading, load] = state(!!firstRoom);
  const token = useRef(initialKey),
    current = useRef(null),
    lock = useRef(false);
  const open = (kind, data) => show({ kind, data }),
    close = () => {
      show({});
      warn("");
    };
  const leave = (remove = false) => {
    if (remove && current.current)
      delete localStorage["key:" + current.current.room];
    delete localStorage.activeRoom;
    current.current = null;
    token.current = crypto.randomUUID();
    set(null);
    off(false);
    close();
  };
  async function request(room, action, quiet = false) {
    if (lock.current && !quiet) return;
    if (!quiet) {
      wait(true);
      warn("");
      lock.current = true;
    }
    const key = token.current;
    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ room, key, action }),
        signal: AbortSignal.timeout(12500),
      });
      const data = await res.json();
      if (key !== token.current) return;
      if (res.status === 404) {
        if (quiet) leave(true);
        else if (loading) delete localStorage.activeRoom;
        warn(data.error);
        return;
      }
      if (!res.ok) throw Error(data.error || "Unable to update this room");
      if (data.closed) {
        leave(true);
        return;
      }
      if (
        current.current?.room === data.room &&
        current.current.version > data.version
      )
        return true;
      off(false);
      const initial = !current.current;
      if (initial || current.current.version !== data.version) {
        if (!initial && current.current.round !== data.round) close();
        current.current = data;
        localStorage.activeRoom = data.room;
        localStorage["key:" + data.room] = key;
        set(data);
        if (initial) {
          close();
          if (action.type === "start") open("invite");
          else if (!data.host && data.mine < 0 && !data.winner) open("seats");
        }
      }
      return true;
    } catch (e) {
      if (quiet) off(true);
      else
        warn(
          e.message === "Failed to fetch"
            ? "Could not connect. Check the network and try again."
            : e.message,
        );
    } finally {
      if (!quiet) {
        lock.current = false;
        wait(false);
        load(false);
      }
    }
  }
  const send = (a) => request(g.room, { ...a, round: g.round });
  effect(() => {
    if (firstRoom) request(firstRoom, { type: "read" });
  }, []);
  effect(() => {
    if (!g) return;
    let fetching = false;
    async function refresh() {
      if (fetching || document.hidden || lock.current) return;
      fetching = true;
      await request(g.room, { type: "read" }, true);
      fetching = false;
    }
    let timer = setInterval(refresh, 4000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [g?.room]);
  const { kind, data } = modal;
  return (
    <>
      <header>
        <div>
          <img src="/mark.svg" alt="" />
          CATAN Scoreboard
        </div>
        <nav>
          <button onClick={() => open("rules")}>
            <BookOpen />
            Rules
          </button>
          {!g && (
            <button onClick={() => open("join")}>
              <DoorOpen />
              Join game
            </button>
          )}
        </nav>
      </header>
      {offline && <div className="warning">Connection lost. Reconnecting…</div>}
      {loading ? (
        <h1>Joining…</h1>
      ) : g ? (
        <Board key={g.round} {...{ g, send, busy, open }} />
      ) : (
        <Setup
          busy={busy}
          join={() => open("join")}
          start={(config) => {
            token.current = crypto.randomUUID();
            request("", { type: "start", config });
          }}
        />
      )}
      <footer>
        Unofficial scoring companion for CATAN® by Klaus Teuber ·{" "}
        <button onClick={() => open("credits")}>Credits</button>
      </footer>
      {error && !kind && (
        <button role="alert" className="toast" onClick={() => warn("")}>
          {error} <X />
        </button>
      )}
      {kind && (
        <Modal
          close={close}
          wide={kind === "rules"}
          title={
            {
              rules: "Rules",
              invite: "Invite players",
              seats: "Player seats",
              edit: "Edit name",
              reset: "Reset game",
              finish: "End game",
              join: "Join game",
              credits: "Credits",
              leave: "Leave game",
            }[kind]
          }
        >
          {kind === "rules" && <Rules c={g?.config} row={data} />}
          {kind === "invite" && <Invite game={g} token={token.current} />}
          {(kind === "seats" || kind === "edit") && (
            <>
              <Seat {...{ g, send, busy, close, edit: data }} />
              {kind === "seats" && g.mine >= 0 && (
                <button
                  className="outline"
                  onClick={() => send({ type: "release", i: g.mine })}
                >
                  Release my seat
                </button>
              )}
            </>
          )}
          {kind === "finish" && <Finish {...{ g, send, busy, close }} />}
          {kind === "join" && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                token.current =
                  localStorage["key:" + code] || crypto.randomUUID();
                request(code, { type: "read" });
              }}
            >
              <label>
                Room code
                <input
                  autoFocus
                  placeholder="8 characters"
                  value={code}
                  onChange={(e) => enter(codes(e.target.value))}
                />
              </label>
              <button className="primary" disabled={busy || code.length !== 8}>
                Join game
              </button>
            </form>
          )}
          {kind === "reset" && (
            <>
              <p>
                Clear all scores for everyone. Keep this table and its seats, or
                close the room and return to setup.
              </p>
              <button
                className="primary"
                disabled={busy}
                onClick={() => send({ type: "reset" })}
              >
                Keep players and rules
              </button>
              <button
                className="outline full"
                disabled={busy}
                onClick={() => send({ type: "close" })}
              >
                New game
              </button>
            </>
          )}
          {kind === "leave" && (
            <>
              <p>You can rejoin on this device with the same invite.</p>
              <button className="primary" onClick={() => leave()}>
                Leave game
              </button>
            </>
          )}
          {kind === "credits" && (
            <p>
              Independent, unofficial companion. CATAN was created by Klaus
              Teuber. CATAN and the game materials are trademarks and property
              of CATAN GmbH and CATAN Studio.{" "}
              <a
                href="https://www.catan.com/understand-catan/game-rules"
                target="_blank"
                rel="noreferrer"
              >
                Rulebooks
              </a>{" "}
              are hosted by CATAN. This app stores active rooms in Supabase and
              clears rooms after 48 hours without edits. Share codes only with
              your table.
            </p>
          )}
          {error && (
            <p role="alert" className="warning">
              {error}
            </p>
          )}
        </Modal>
      )}
    </>
  );
}
createRoot(document.getElementById("root")).render(<App />);
