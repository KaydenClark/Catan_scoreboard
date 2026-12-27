import React, { useRef, useState, useEffect, useId } from "react";
import { ChevronDown, Check } from "lucide-react";
import { groups, options, profile } from "./model.js";
import { scenarioTips, scenarioName } from "./rules.jsx";

export const highlights = {
  base: "Settlements score 1 VP and cities score 2. Largest Army and Longest Route each add 2 VP.",
  sea: "Build ships to reach islands. Connect roads and ships through your buildings for Longest Route. Choose a scenario for island bonuses.",
  city: "Replace Largest Army and development cards with knights and progress cards. A metropolis adds 2 VP. Merchant, Defender, Printing and Constitution each add 1 VP.",
  trade:
    "Choose a scenario or mix individual variants to change trading, awards and victory conditions.",
  explore:
    "Ships carry settlers and crews. Harbor settlements score 2 VP. No cities, Longest Route or Largest Army.",
  soccer:
    "Play matches and update league standings for 3, 2, 1 or 0 VP. Finish the matchday before declaring victory.",
  dragon:
    "Choose a special island map in place of the usual Seafarers scenario. The last two also require Cities & Knights.",
  robbers:
    "Start with three settlements and collect chapter VP chits. Each chapter uses its own Seafarers board.",
  conquer:
    "Defend together against invaders. An early individual win is possible, but failed defense can cost everyone the game.",
  helpers:
    "Use and exchange helper cards for special abilities. Scoring stays the same.",
  crop: "Store crops for 1 VP at the third, fourth and fifth token in each row. Extinction or empty fields can end play early.",
  friends:
    "Earn favors by helping others. Spend them at guild halls for benefits, including 1 VP from the Master Builders.",
  oil: "Oil metropolises score 3 VP. Sequester three oil per VP and compete for the 1 VP Champion. Flooding can end the game.",
  fish: "Spend fish for actions. The Old Boot raises its holder’s goal by 1 VP until passed.",
};
export function Scenario({ c, k, pick }) {
  const [open, setOpen] = useState(false);
  const root = useRef(),
    trigger = useRef(),
    id = useId(),
    selected = c.pick[k] ?? 0;
  const entries = options[k].map((_, i) => {
    const next = {
      pick: { ...c.pick, [k]: i },
      active:
        k === "dragon" && i >= 4
          ? [...new Set([...c.active, "city"])]
          : c.active,
    };
    const { official, issues } = profile({ ...c, ...next, goal: 0 });
    return {
      name: scenarioName(c, k, i),
      next,
      goal: (issues.length ? "Suggested " : "") + official + " VP",
      tip: scenarioTips[k][i],
    };
  });
  const current = entries[selected];
  useEffect(() => {
    if (!open) return;
    function outside(e) {
      if (!root.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);
  function move(i) {
    requestAnimationFrame(() =>
      root.current
        ?.querySelectorAll(".choice")
        [i]?.focus({ preventScroll: false }),
    );
  }
  function close() {
    setOpen(false);
    trigger.current.focus({ preventScroll: true });
  }
  return (
    <div
      className="scenario"
      ref={root}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false);
      }}
      onKeyDown={(e) => {
        if (e.key === "Escape" && open) {
          e.preventDefault();
          close();
          return;
        }
        if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(e.key)) return;
        e.preventDefault();
        setOpen(true);
        const n = entries.length,
          index = Number(e.target.dataset.index ?? selected);
        move(
          e.key === "Home"
            ? 0
            : e.key === "End"
              ? n - 1
              : !open
                ? selected
                : (index + (e.key === "ArrowUp" ? -1 : 1) + n) % n,
        );
      }}
    >
      <button
        ref={trigger}
        className="scenarioTrigger"
        aria-label={groups[k] + " scenario, " + current.name}
        aria-expanded={open}
        aria-describedby={id}
        onClick={(e) => {
          setOpen(!open);
          if (!open && e.detail === 0) move(selected);
        }}
      >
        <span>{current.name}</span>
        <b>{current.goal}</b>
        <ChevronDown size={18} />
      </button>
      <span role="tooltip" id={id} className="tip">
        {current.tip}
      </span>
      {open && (
        <div
          className="choices"
          role="group"
          aria-label={groups[k] + " scenarios"}
        >
          {entries.map(({ name, next, goal, tip }, i) => (
            <button
              key={i}
              className="choice"
              data-index={i}
              aria-pressed={i === selected}
              onClick={() => {
                close();
                if (i !== selected) pick(next);
              }}
            >
              <span>
                {i === selected && <Check size={16} />}
                {name}
              </span>
              <b>{goal}</b>
              <small>{tip}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
