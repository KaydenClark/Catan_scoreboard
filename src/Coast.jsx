import React from "react";
import { Anchor } from "lucide-react";
import { directions, edgeId } from "./coast.js";
const ink = "#143648";
const labels = {
  port: "Port",
  vp: "Victory point",
  card: "Development card",
  open: "Place port",
};
export function Coast({ focus, state, xy, editing, toggle }) {
  return (
    <g className="coast">
      {state.markers.map((m) => {
        if (m.kind === "open" && m.i !== focus) return null;
        const { i, side, kind } = m,
          [x, y] = xy(i);
        const angle = (side * Math.PI) / 3;
        const label =
          labels[kind] + " · hex " + (i + 1) + " · " + directions[side];
        const interactive = editing && (kind === "port" || kind === "open");
        const fill =
          kind === "open"
            ? "#fffbf0"
            : kind === "port"
              ? ink
              : kind === "vp"
                ? "#ab3318"
                : "#7e4229";
        const activate = () => toggle(m);
        return (
          <g
            key={edgeId(m)}
            className={"edge " + kind}
            transform={"translate(" + x + "," + y + ")"}
            style={{ pointerEvents: interactive ? "auto" : "none" }}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={
              interactive
                ? (kind === "port" ? "Remove " : "") + label
                : undefined
            }
            onClick={interactive ? activate : undefined}
            onKeyDown={
              interactive
                ? (e) => {
                    if (["Enter", " "].includes(e.key)) {
                      e.preventDefault();
                      activate();
                    }
                  }
                : undefined
            }
          >
            <title>{label}</title>
            <g transform={"rotate(" + 60 * side + ")"} strokeLinecap="round">
              <path d="M40 -18V18" stroke={ink} strokeWidth={9} />
              <path
                d="M40 -18V18"
                stroke={kind === "open" ? "white" : "#ffda68"}
                strokeWidth={5}
              />
            </g>
            <g
              transform={
                "translate(" +
                Math.cos(angle) * 54 +
                "," +
                Math.sin(angle) * 54 +
                ")"
              }
            >
              {interactive && <circle r="23" fill="transparent" />}
              <circle
                r="15"
                stroke={kind === "open" ? ink : "#ffda68"}
                strokeWidth={2.5}
                fill={fill}
              />
              {kind === "port" ? (
                <Anchor
                  x={-10}
                  y={-10}
                  size={20}
                  color="white"
                  strokeWidth={2.8}
                />
              ) : (
                <text
                  textAnchor="middle"
                  y={6}
                  fontWeight={900}
                  fontSize={kind === "open" ? 23 : 15}
                  fill={kind === "open" ? ink : "white"}
                >
                  {kind === "open" ? "+" : kind === "vp" ? "VP" : "C"}
                </text>
              )}
            </g>
          </g>
        );
      })}
    </g>
  );
}
export function CoastKey({ focus, toggle, state, editing, editable }) {
  const options = state.markers.filter(
    (m) => m.i === focus && (m.kind === "port" || m.kind === "open"),
  );
  return (
    <div className="coastKey" aria-live="polite">
      <span>
        <Anchor size={16} />
        {state.ports.length} / {state.limit} ports
      </span>
      {state.rewards.length > 0 && (
        <span>VP = victory point · C = development card</span>
      )}
      {editing ? (
        <>
          {focus !== null &&
            (options.length ? (
              <div className="portChoices">
                {options.map((m) => (
                  <button
                    key={edgeId(m)}
                    className="outline"
                    onClick={() => toggle(m)}
                  >
                    {m.kind === "port" ? "Remove" : "Add"} {directions[m.side]}
                  </button>
                ))}
              </div>
            ) : (
              <small>
                {state.ports.length === state.limit
                  ? "All ports placed. Remove a port to move it."
                  : "No free coastal edge on this hex. Select another."}
              </small>
            ))}
          <small>Leave a free edge between ports.</small>
        </>
      ) : state.ports.length > 0 ? (
        <small>Place a port along each gold edge with an anchor.</small>
      ) : editable ? (
        <small>Use Edit ports to mark coastal trade locations.</small>
      ) : (
        <small>No ports marked. Choose coastal locations at the table.</small>
      )}
    </div>
  );
}
