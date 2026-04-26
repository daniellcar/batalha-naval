import { BOARD_SIZE, Position, SHIP_SIZES, Ship } from "./types";

export function randomId(len = 8): string {
  const alphabet = "abcdefghjkmnpqrstuvwxyz23456789";
  let s = "";
  for (let i = 0; i < len; i++) {
    s += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return s;
}

function inBounds(p: Position): boolean {
  return p.r >= 0 && p.r < BOARD_SIZE && p.c >= 0 && p.c < BOARD_SIZE;
}

function shipCells(start: Position, size: number, horizontal: boolean): Position[] {
  const cells: Position[] = [];
  for (let i = 0; i < size; i++) {
    cells.push({
      r: start.r + (horizontal ? 0 : i),
      c: start.c + (horizontal ? i : 0),
    });
  }
  return cells;
}

function cellsCollide(a: Position[], b: Position[]): boolean {
  const set = new Set(a.map((p) => `${p.r}:${p.c}`));
  return b.some((p) => set.has(`${p.r}:${p.c}`));
}

export function randomFleet(): Ship[] {
  const ships: Ship[] = [];
  for (let i = 0; i < SHIP_SIZES.length; i++) {
    const size = SHIP_SIZES[i];
    let placed = false;
    let attempts = 0;
    while (!placed && attempts < 500) {
      attempts++;
      const horizontal = Math.random() < 0.5;
      const r = Math.floor(Math.random() * (horizontal ? BOARD_SIZE : BOARD_SIZE - size + 1));
      const c = Math.floor(Math.random() * (horizontal ? BOARD_SIZE - size + 1 : BOARD_SIZE));
      const cells = shipCells({ r, c }, size, horizontal);
      if (!cells.every(inBounds)) continue;
      const occupied = ships.flatMap((s) => s.cells);
      if (cellsCollide(occupied, cells)) continue;
      ships.push({
        id: `s${i}_${randomId(4)}`,
        size,
        cells,
        hits: [],
      });
      placed = true;
    }
    if (!placed) {
      return randomFleet();
    }
  }
  return ships;
}

export function isFleetSunk(ships: Ship[]): boolean {
  return ships.every((s) => s.hits.length >= s.size);
}

export function findShipAt(ships: Ship[], r: number, c: number): Ship | null {
  for (const ship of ships) {
    if (ship.cells.some((p) => p.r === r && p.c === c)) return ship;
  }
  return null;
}

export function cellIndex(ship: Ship, r: number, c: number): number {
  return ship.cells.findIndex((p) => p.r === r && p.c === c);
}
