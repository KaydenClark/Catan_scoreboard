import React from "react";
import { Droplet, Fish } from "lucide-react";
import { fishValues, fishingSites } from "./placements.js";
export function Fisheries({ xy, world, plan }) {
  const values = fishValues(plan, world);
  return (
    <g className="fisheries" pointerEvents="none">
      {fishingSites(plan).map(([i, j, degrees], k) => {
        const [x, y] = xy(i),
          [a, b] = xy(j),
          angle = (degrees * Math.PI) / 180;
        return (
          <g
            key={k}
            transform={
              "translate(" +
              ((x + a) / 2 + 52 * Math.cos(angle)) +
              "," +
              ((y + b) / 2 + 52 * Math.sin(angle)) +
              ")"
            }
          >
            <title>Fishing ground · {values[k]}</title>
            <path
              transform={"rotate(" + (degrees + 90) + ")"}
              d="M-39 -9L0 14L39 -9"
              stroke="#adf2ff"
              strokeWidth={8}
              fill="none"
            />
            <circle r={21} fill="#0e4b68" stroke="#adf2ff" strokeWidth={2} />
            <text
              y="2"
              fill="white"
              fontSize={22}
              fontWeight={800}
              textAnchor="middle"
            >
              {values[k]}
            </text>
            <Fish x={-9} y={2} size={17} color="#adf2ff" />
          </g>
        );
      })}
    </g>
  );
}
export function Oil({ number, desert }) {
  return (
    <g className="oilSpring" pointerEvents="none">
      <title>Oil spring · {number}</title>
      {desert && (
        <>
          <circle r="22" fill="#fff1c7" />
          <text fontWeight={800} fontSize="26" y={9} textAnchor="middle">
            {number}
          </text>
        </>
      )}
      <circle
        cx={25}
        cy={15}
        r={13}
        fill="#20242a"
        stroke="#fcdc83"
        strokeWidth={2}
      />
      <Droplet x={17} y={6} size={16} fill="#fcdc83" color="#fcdc83" />
    </g>
  );
}
