export const BOARD_SIZE = 10;
export const SHIP_SIZES = [5, 4, 3, 3, 2] as const;
export const SHIP_NAMES: Record<number, string> = {
  5: "Porta-aviões",
  4: "Encouraçado",
  3: "Cruzador / Submarino",
  2: "Destroyer",
};

export type Position = { r: number; c: number };

export type Ship = {
  id: string;
  size: number;
  cells: Position[];
  hits: number[];
};

export type Shot = {
  r: number;
  c: number;
  hit: boolean;
  sunkShipId?: string;
};

export type PlayerState = {
  key: string;
  name: string;
  ships: Ship[];
  shots: Shot[];
  ready: boolean;
  joinedAt: number;
};

export type GamePhase = "waiting" | "placement" | "playing" | "finished";

export type Game = {
  id: string;
  createdAt: number;
  phase: GamePhase;
  players: [PlayerState | null, PlayerState | null];
  turn: 0 | 1;
  winner: 0 | 1 | null;
  lastUpdate: number;
};

export type PublicShip = {
  id: string;
  size: number;
  cells?: Position[];
  hits: number[];
  sunk: boolean;
};

export type PublicPlayer = {
  name: string;
  ready: boolean;
  joined: boolean;
  ships: PublicShip[];
  shots: Shot[];
};

export type GameView = {
  id: string;
  phase: GamePhase;
  turn: 0 | 1;
  winner: 0 | 1 | null;
  youAre: 0 | 1 | null;
  you: PublicPlayer | null;
  opponent: PublicPlayer | null;
  lastUpdate: number;
};
