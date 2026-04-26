import { Game, GameView, PublicPlayer, PublicShip, Ship } from "./types";

function publicShipsForSelf(ships: Ship[]): PublicShip[] {
  return ships.map((s) => ({
    id: s.id,
    size: s.size,
    cells: s.cells,
    hits: s.hits,
    sunk: s.hits.length >= s.size,
  }));
}

function publicShipsForOpponent(ships: Ship[]): PublicShip[] {
  return ships.map((s) => {
    const sunk = s.hits.length >= s.size;
    return {
      id: s.id,
      size: s.size,
      hits: s.hits,
      sunk,
      cells: sunk ? s.cells : undefined,
    };
  });
}

export function buildView(game: Game, playerKey: string | null): GameView {
  const idx0 = game.players[0]?.key === playerKey ? 0 : null;
  const idx1 = game.players[1]?.key === playerKey ? 1 : null;
  const youAre: 0 | 1 | null = idx0 ?? idx1;

  const playerToPublic = (idx: 0 | 1, hideShips: boolean): PublicPlayer | null => {
    const p = game.players[idx];
    if (!p) {
      return {
        name: "",
        ready: false,
        joined: false,
        ships: [],
        shots: [],
      };
    }
    return {
      name: p.name,
      ready: p.ready,
      joined: true,
      ships: hideShips ? publicShipsForOpponent(p.ships) : publicShipsForSelf(p.ships),
      shots: p.shots,
    };
  };

  const you = youAre === null ? null : playerToPublic(youAre, false);
  const opp = youAre === null ? null : playerToPublic((1 - youAre) as 0 | 1, true);

  return {
    id: game.id,
    phase: game.phase,
    turn: game.turn,
    winner: game.winner,
    youAre,
    you,
    opponent: opp,
    lastUpdate: game.lastUpdate,
  };
}
