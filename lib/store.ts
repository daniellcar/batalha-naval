import { Game } from "./types";

declare global {
  // eslint-disable-next-line no-var
  var __battleshipStore: Map<string, Game> | undefined;
}

const games: Map<string, Game> =
  globalThis.__battleshipStore ?? (globalThis.__battleshipStore = new Map());

const MAX_AGE_MS = 1000 * 60 * 60 * 6;

function gc() {
  const now = Date.now();
  for (const [id, g] of games) {
    if (now - g.lastUpdate > MAX_AGE_MS) games.delete(id);
  }
}

export function saveGame(g: Game): void {
  g.lastUpdate = Date.now();
  games.set(g.id, g);
  if (Math.random() < 0.05) gc();
}

export function getGame(id: string): Game | undefined {
  return games.get(id);
}

export function gameCount(): number {
  return games.size;
}
