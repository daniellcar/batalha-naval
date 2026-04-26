import { NextResponse } from "next/server";
import { saveGame } from "@/lib/store";
import { randomId } from "@/lib/gameLogic";
import { Game } from "@/lib/types";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const id = randomId(7);
  const game: Game = {
    id,
    createdAt: Date.now(),
    phase: "waiting",
    players: [null, null],
    turn: 0,
    winner: null,
    lastUpdate: Date.now(),
  };
  saveGame(game);
  return NextResponse.json({ id });
}
