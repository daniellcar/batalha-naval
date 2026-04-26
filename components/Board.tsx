"use client";

import { BOARD_SIZE, PublicShip, Shot } from "@/lib/types";

const COLS = "ABCDEFGHIJ".split("");

type CellState =
  | "water"
  | "ship"
  | "ship-sunk"
  | "miss"
  | "hit"
  | "hit-sunk"
  | "target";

function colorFor(state: CellState, lastShot: boolean) {
  switch (state) {
    case "water":
      return "water-cell";
    case "ship":
      return "bg-slate-300/80 ring-1 ring-slate-200/60";
    case "ship-sunk":
      return "bg-rose-700/80 ring-1 ring-rose-300/60";
    case "miss":
      return "water-cell after:content-[''] after:absolute after:inset-1/3 after:rounded-full after:bg-white/70";
    case "hit":
      return `bg-orange-500/90 ring-1 ring-orange-200 ${lastShot ? "ring-2 ring-yellow-200" : ""}`;
    case "hit-sunk":
      return `bg-rose-600 ring-1 ring-rose-200 ${lastShot ? "ring-2 ring-yellow-200" : ""}`;
    case "target":
      return "water-cell";
  }
}

type Props = {
  title: string;
  subtitle?: string;
  ships: PublicShip[];
  shots: Shot[];
  showShips: boolean;
  interactive: boolean;
  onCellClick?: (r: number, c: number) => void;
  highlight?: boolean;
};

export default function Board({
  title,
  subtitle,
  ships,
  shots,
  showShips,
  interactive,
  onCellClick,
  highlight,
}: Props) {
  const grid: CellState[][] = Array.from({ length: BOARD_SIZE }, () =>
    Array.from({ length: BOARD_SIZE }, () => "water" as CellState)
  );

  if (showShips) {
    for (const ship of ships) {
      const sunk = ship.sunk;
      if (!ship.cells) continue;
      for (const cell of ship.cells) {
        grid[cell.r][cell.c] = sunk ? "ship-sunk" : "ship";
      }
    }
  } else {
    for (const ship of ships) {
      if (ship.sunk && ship.cells) {
        for (const cell of ship.cells) {
          grid[cell.r][cell.c] = "ship-sunk";
        }
      }
    }
  }

  for (const shot of shots) {
    if (shot.hit) {
      const ship = ships.find((s) => s.id === shot.sunkShipId);
      grid[shot.r][shot.c] = ship?.sunk || shot.sunkShipId ? "hit-sunk" : "hit";
    } else {
      grid[shot.r][shot.c] = "miss";
    }
  }

  const lastShot = shots[shots.length - 1];

  return (
    <div
      className={`rounded-2xl bg-white/5 ring-1 ring-white/10 p-4 sm:p-5 backdrop-blur-md ${
        highlight ? "ring-2 ring-ocean-400/70 shadow-lg shadow-ocean-900/40" : ""
      }`}
    >
      <div className="flex items-center justify-between mb-3">
        <div>
          <div className="text-sm uppercase tracking-wider text-ocean-200/70">
            {title}
          </div>
          {subtitle && (
            <div className="text-xs text-ocean-100/50">{subtitle}</div>
          )}
        </div>
      </div>

      <div className="inline-block">
        <div className="grid grid-cols-[auto_repeat(10,minmax(0,1fr))] gap-[3px]">
          <div></div>
          {COLS.map((l) => (
            <div
              key={l}
              className="w-7 h-5 sm:w-8 sm:h-5 grid place-items-center text-[10px] text-ocean-200/60"
            >
              {l}
            </div>
          ))}
          {grid.map((row, r) => (
            <div key={r} className="contents">
              <div className="w-5 grid place-items-center text-[10px] text-ocean-200/60">
                {r + 1}
              </div>
              {row.map((state, c) => {
                const isLast =
                  !!lastShot && lastShot.r === r && lastShot.c === c;
                const isShot = shots.some((s) => s.r === r && s.c === c);
                const targetable = interactive && !isShot;
                return (
                  <button
                    key={c}
                    type="button"
                    onClick={() => targetable && onCellClick?.(r, c)}
                    disabled={!targetable}
                    aria-label={`${COLS[c]}${r + 1}`}
                    className={`cell relative w-7 h-7 sm:w-8 sm:h-8 rounded-[5px] ${colorFor(
                      state,
                      isLast
                    )} ${targetable ? "targetable cursor-crosshair hover:brightness-125" : "cursor-default"}`}
                  />
                );
              })}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
