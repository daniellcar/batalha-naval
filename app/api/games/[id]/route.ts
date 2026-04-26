import { NextRequest, NextResponse } from "next/server";
import { getGame, saveGame } from "@/lib/store";
import { findShipAt, isFleetSunk, randomFleet } from "@/lib/gameLogic";
import { Game, PlayerState, Shot } from "@/lib/types";
import { buildView } from "@/lib/view";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const game = getGame(params.id);
  if (!game) return NextResponse.json({ error: "not_found" }, { status: 404 });
  const playerKey = req.nextUrl.searchParams.get("playerKey");
  return NextResponse.json(buildView(game, playerKey));
}

type Action =
  | { type: "join"; playerKey: string; name: string }
  | { type: "shuffle"; playerKey: string }
  | { type: "ready"; playerKey: string }
  | { type: "shoot"; playerKey: string; r: number; c: number }
  | { type: "rematch"; playerKey: string };

function findPlayerIndex(game: Game, playerKey: string): 0 | 1 | null {
  if (game.players[0]?.key === playerKey) return 0;
  if (game.players[1]?.key === playerKey) return 1;
  return null;
}

function freshPlayer(key: string, name: string): PlayerState {
  return {
    key,
    name,
    ships: randomFleet(),
    shots: [],
    ready: false,
    joinedAt: Date.now(),
  };
}

export async function POST(
  req: NextRequest,
  { params }: { params: { id: string } }
) {
  const game = getGame(params.id);
  if (!game) return NextResponse.json({ error: "not_found" }, { status: 404 });

  let body: Action;
  try {
    body = (await req.json()) as Action;
  } catch {
    return NextResponse.json({ error: "bad_request" }, { status: 400 });
  }
  if (!body || !body.playerKey) {
    return NextResponse.json({ error: "missing_player_key" }, { status: 400 });
  }

  switch (body.type) {
    case "join": {
      const name = (body.name || "").trim().slice(0, 24) || "Jogador";
      const existing = findPlayerIndex(game, body.playerKey);
      if (existing !== null) {
        const p = game.players[existing]!;
        p.name = name;
        saveGame(game);
        return NextResponse.json(buildView(game, body.playerKey));
      }
      let slot: 0 | 1 | null = null;
      if (!game.players[0]) slot = 0;
      else if (!game.players[1]) slot = 1;
      if (slot === null) {
        return NextResponse.json({ error: "room_full" }, { status: 403 });
      }
      game.players[slot] = freshPlayer(body.playerKey, name);
      if (game.players[0] && game.players[1]) game.phase = "placement";
      saveGame(game);
      return NextResponse.json(buildView(game, body.playerKey));
    }

    case "shuffle": {
      const idx = findPlayerIndex(game, body.playerKey);
      if (idx === null)
        return NextResponse.json({ error: "not_in_game" }, { status: 403 });
      if (game.phase !== "placement")
        return NextResponse.json({ error: "wrong_phase" }, { status: 400 });
      const player = game.players[idx]!;
      if (player.ready)
        return NextResponse.json({ error: "already_ready" }, { status: 400 });
      player.ships = randomFleet();
      saveGame(game);
      return NextResponse.json(buildView(game, body.playerKey));
    }

    case "ready": {
      const idx = findPlayerIndex(game, body.playerKey);
      if (idx === null)
        return NextResponse.json({ error: "not_in_game" }, { status: 403 });
      if (game.phase !== "placement")
        return NextResponse.json({ error: "wrong_phase" }, { status: 400 });
      const player = game.players[idx]!;
      player.ready = true;
      if (game.players[0]?.ready && game.players[1]?.ready) {
        game.phase = "playing";
        game.turn = Math.random() < 0.5 ? 0 : 1;
      }
      saveGame(game);
      return NextResponse.json(buildView(game, body.playerKey));
    }

    case "shoot": {
      const idx = findPlayerIndex(game, body.playerKey);
      if (idx === null)
        return NextResponse.json({ error: "not_in_game" }, { status: 403 });
      if (game.phase !== "playing")
        return NextResponse.json({ error: "wrong_phase" }, { status: 400 });
      if (game.turn !== idx)
        return NextResponse.json({ error: "not_your_turn" }, { status: 400 });
      const r = Math.floor(body.r);
      const c = Math.floor(body.c);
      if (
        !Number.isFinite(r) ||
        !Number.isFinite(c) ||
        r < 0 ||
        c < 0 ||
        r > 9 ||
        c > 9
      ) {
        return NextResponse.json({ error: "bad_target" }, { status: 400 });
      }
      const me = game.players[idx]!;
      const opp = game.players[(1 - idx) as 0 | 1]!;
      if (me.shots.some((s) => s.r === r && s.c === c)) {
        return NextResponse.json({ error: "already_shot" }, { status: 400 });
      }
      const ship = findShipAt(opp.ships, r, c);
      const shot: Shot = { r, c, hit: false };
      if (ship) {
        const cellIdx = ship.cells.findIndex((p) => p.r === r && p.c === c);
        if (cellIdx >= 0 && !ship.hits.includes(cellIdx)) {
          ship.hits.push(cellIdx);
        }
        shot.hit = true;
        if (ship.hits.length >= ship.size) shot.sunkShipId = ship.id;
      }
      me.shots.push(shot);
      if (isFleetSunk(opp.ships)) {
        game.phase = "finished";
        game.winner = idx;
      } else if (!shot.hit) {
        game.turn = (1 - idx) as 0 | 1;
      }
      saveGame(game);
      return NextResponse.json(buildView(game, body.playerKey));
    }

    case "rematch": {
      const idx = findPlayerIndex(game, body.playerKey);
      if (idx === null)
        return NextResponse.json({ error: "not_in_game" }, { status: 403 });
      if (game.phase !== "finished")
        return NextResponse.json({ error: "wrong_phase" }, { status: 400 });
      for (const p of game.players) {
        if (p) {
          p.ships = randomFleet();
          p.shots = [];
          p.ready = false;
        }
      }
      game.phase = "placement";
      game.turn = 0;
      game.winner = null;
      saveGame(game);
      return NextResponse.json(buildView(game, body.playerKey));
    }
  }

  return NextResponse.json({ error: "unknown_action" }, { status: 400 });
}
