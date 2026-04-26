"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Board from "@/components/Board";
import { GameView, SHIP_NAMES, SHIP_SIZES } from "@/lib/types";

function getOrCreatePlayerKey(): string {
  if (typeof window === "undefined") return "";
  const k = "battleship.playerKey";
  let v = localStorage.getItem(k);
  if (!v) {
    v =
      Math.random().toString(36).slice(2) +
      Math.random().toString(36).slice(2);
    localStorage.setItem(k, v);
  }
  return v;
}

function getStoredName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem("battleship.name") ?? "";
}

function setStoredName(name: string) {
  if (typeof window === "undefined") return;
  localStorage.setItem("battleship.name", name);
}

export default function GamePage({ params }: { params: { id: string } }) {
  const gameId = params.id;
  const [playerKey, setPlayerKey] = useState<string>("");
  const [name, setName] = useState<string>("");
  const [view, setView] = useState<GameView | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [missing, setMissing] = useState(false);
  const lastUpdateRef = useRef<number>(0);

  useEffect(() => {
    setPlayerKey(getOrCreatePlayerKey());
    setName(getStoredName());
  }, []);

  const fetchView = useCallback(async () => {
    if (!playerKey) return;
    try {
      const res = await fetch(
        `/api/games/${gameId}?playerKey=${encodeURIComponent(playerKey)}`,
        { cache: "no-store" }
      );
      if (res.status === 404) {
        setMissing(true);
        return;
      }
      if (!res.ok) return;
      const data = (await res.json()) as GameView;
      if (data.lastUpdate >= lastUpdateRef.current) {
        lastUpdateRef.current = data.lastUpdate;
        setView(data);
      }
    } catch {
      /* ignore transient network errors */
    }
  }, [gameId, playerKey]);

  useEffect(() => {
    if (!playerKey) return;
    fetchView();
    const interval = setInterval(fetchView, 1200);
    return () => clearInterval(interval);
  }, [playerKey, fetchView]);

  async function postAction(body: object): Promise<GameView | null> {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(`/api/games/${gameId}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ ...body, playerKey }),
      });
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        const code = (errBody as { error?: string }).error ?? `http_${res.status}`;
        setError(translateError(code));
        return null;
      }
      const data = (await res.json()) as GameView;
      lastUpdateRef.current = data.lastUpdate;
      setView(data);
      return data;
    } finally {
      setBusy(false);
    }
  }

  async function join() {
    if (!name.trim()) {
      setError("Digite seu nome para jogar.");
      return;
    }
    setStoredName(name.trim());
    setJoining(true);
    await postAction({ type: "join", name: name.trim() });
    setJoining(false);
  }

  async function shuffle() {
    await postAction({ type: "shuffle" });
  }

  async function ready() {
    await postAction({ type: "ready" });
  }

  async function shoot(r: number, c: number) {
    await postAction({ type: "shoot", r, c });
  }

  async function rematch() {
    await postAction({ type: "rematch" });
  }

  async function copyLink() {
    const url = window.location.href;
    try {
      await navigator.clipboard.writeText(url);
    } catch {
      // ignore
    }
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  if (missing) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6">
        <div className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-8 max-w-md text-center">
          <h1 className="text-2xl font-bold mb-2">Sala não encontrada</h1>
          <p className="text-ocean-100/70 mb-6">
            Esta sala expirou ou nunca existiu. Crie uma nova partida.
          </p>
          <a
            href="/"
            className="inline-block rounded-xl bg-ocean-500 hover:bg-ocean-400 transition px-5 py-3 font-semibold"
          >
            Criar nova sala
          </a>
        </div>
      </main>
    );
  }

  if (!view || !playerKey) {
    return <LoadingScreen />;
  }

  if (view.youAre === null) {
    return (
      <JoinForm
        name={name}
        setName={setName}
        join={join}
        joining={joining}
        error={error}
        roomFull={view.you === null && view.opponent === null && view.phase !== "waiting"}
        opponentName={view.you?.name || view.opponent?.name}
      />
    );
  }

  const you = view.you!;
  const opp = view.opponent!;

  return (
    <main className="min-h-screen px-3 sm:px-6 py-6 sm:py-10">
      <div className="max-w-6xl mx-auto">
        <header className="flex flex-wrap items-center justify-between gap-4 mb-6">
          <div>
            <a
              href="/"
              className="text-xs uppercase tracking-widest text-ocean-200/60 hover:text-ocean-100"
            >
              ← Batalha Naval
            </a>
            <h1 className="text-2xl sm:text-3xl font-bold mt-1">
              Sala <span className="text-ocean-300 font-mono">{view.id}</span>
            </h1>
          </div>
          <button
            onClick={copyLink}
            className="rounded-xl bg-white/5 hover:bg-white/10 transition px-4 py-2 text-sm ring-1 ring-white/10"
          >
            {copied ? "Link copiado!" : "Copiar link da sala"}
          </button>
        </header>

        <PhaseBanner view={view} />

        <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-6 mt-6">
          <Board
            title="Sua frota"
            subtitle={you.name || "Você"}
            ships={you.ships}
            shots={opp.shots}
            showShips
            interactive={false}
            highlight={view.phase === "playing" && view.turn !== view.youAre}
          />

          <Board
            title="Frota inimiga"
            subtitle={
              opp.joined
                ? opp.name || "Adversário"
                : "Aguardando adversário..."
            }
            ships={opp.ships}
            shots={you.shots}
            showShips={false}
            interactive={
              view.phase === "playing" &&
              view.turn === view.youAre &&
              view.winner === null
            }
            onCellClick={shoot}
            highlight={view.phase === "playing" && view.turn === view.youAre}
          />
        </section>

        <section className="mt-6">
          <Controls
            view={view}
            shuffle={shuffle}
            ready={ready}
            rematch={rematch}
            copyLink={copyLink}
            copied={copied}
            busy={busy}
          />
          {error && (
            <p className="mt-3 text-sm text-red-300 text-center">{error}</p>
          )}
        </section>

        <section className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs text-ocean-100/60">
          <FleetStatus title={`Sua frota (${you.name || "Você"})`} ships={you.ships} />
          <FleetStatus
            title={`Frota inimiga${opp.name ? ` (${opp.name})` : ""}`}
            ships={opp.ships}
          />
        </section>
      </div>
    </main>
  );
}

function translateError(code: string): string {
  const map: Record<string, string> = {
    not_found: "Sala não encontrada.",
    not_in_game: "Você não está nessa sala.",
    wrong_phase: "Ação inválida agora.",
    not_your_turn: "Não é a sua vez.",
    bad_target: "Alvo inválido.",
    already_shot: "Você já atirou nessa posição.",
    room_full: "A sala já está cheia.",
    already_ready: "Você já está pronto.",
    bad_request: "Requisição inválida.",
    missing_player_key: "Sessão inválida. Recarregue a página.",
  };
  return map[code] || `Erro: ${code}`;
}

function LoadingScreen() {
  return (
    <main className="min-h-screen grid place-items-center">
      <div className="text-ocean-200/70 animate-pulse">Carregando sala...</div>
    </main>
  );
}

function JoinForm(props: {
  name: string;
  setName: (n: string) => void;
  join: () => void;
  joining: boolean;
  error: string | null;
  roomFull: boolean;
  opponentName?: string;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center px-6">
      <div className="w-full max-w-md rounded-3xl bg-white/5 ring-1 ring-white/10 p-8 backdrop-blur-md">
        <h1 className="text-2xl font-bold mb-1">Entrar na sala</h1>
        <p className="text-sm text-ocean-100/60 mb-6">
          {props.opponentName
            ? `${props.opponentName} está te esperando.`
            : "Você é o primeiro a chegar. Escolha um nome e compartilhe o link."}
        </p>
        {props.roomFull ? (
          <div className="text-red-300 text-sm">A sala já está cheia.</div>
        ) : (
          <>
            <label className="block text-xs uppercase tracking-wider text-ocean-200/70 mb-2">
              Seu nome
            </label>
            <input
              type="text"
              value={props.name}
              maxLength={24}
              onChange={(e) => props.setName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && props.join()}
              placeholder="Almirante..."
              className="w-full rounded-xl bg-white/5 ring-1 ring-white/10 focus:ring-ocean-400 px-4 py-3 outline-none text-white placeholder:text-ocean-100/30"
            />
            <button
              onClick={props.join}
              disabled={props.joining}
              className="mt-4 w-full rounded-xl bg-ocean-500 hover:bg-ocean-400 disabled:bg-ocean-700 transition px-5 py-3 font-semibold"
            >
              {props.joining ? "Entrando..." : "Entrar na batalha"}
            </button>
            {props.error && (
              <p className="mt-3 text-sm text-red-300 text-center">{props.error}</p>
            )}
          </>
        )}
      </div>
    </main>
  );
}

function PhaseBanner({ view }: { view: GameView }) {
  let text = "";
  let tone = "info";

  if (view.phase === "waiting") {
    text = "Aguardando o adversário entrar na sala. Compartilhe o link!";
  } else if (view.phase === "placement") {
    if (view.you?.ready && !view.opponent?.ready) {
      text = "Você está pronto. Aguardando adversário posicionar a frota...";
    } else if (!view.you?.ready && view.opponent?.ready) {
      text = "Adversário está pronto. Posicione sua frota e clique em Pronto.";
      tone = "warn";
    } else {
      text = "Posicione sua frota e clique em Pronto.";
    }
  } else if (view.phase === "playing") {
    if (view.turn === view.youAre) {
      text = "Sua vez! Clique no tabuleiro inimigo para atirar.";
      tone = "good";
    } else {
      text = `Vez de ${view.opponent?.name || "adversário"}.`;
    }
  } else if (view.phase === "finished") {
    if (view.winner === view.youAre) {
      text = "Vitória! Você afundou toda a frota inimiga.";
      tone = "good";
    } else {
      text = "Derrota. Sua frota foi afundada.";
      tone = "bad";
    }
  }

  const toneClass =
    tone === "good"
      ? "bg-emerald-500/15 text-emerald-200 ring-emerald-400/30"
      : tone === "bad"
        ? "bg-rose-500/15 text-rose-200 ring-rose-400/30"
        : tone === "warn"
          ? "bg-amber-500/15 text-amber-200 ring-amber-400/30"
          : "bg-ocean-500/15 text-ocean-200 ring-ocean-400/30";

  return (
    <div className={`rounded-2xl px-4 py-3 ring-1 ${toneClass} text-sm font-medium`}>
      {text}
    </div>
  );
}

function Controls(props: {
  view: GameView;
  shuffle: () => void;
  ready: () => void;
  rematch: () => void;
  copyLink: () => void;
  copied: boolean;
  busy: boolean;
}) {
  const v = props.view;
  if (v.phase === "waiting") {
    return (
      <div className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-5 text-center">
        <p className="text-ocean-100/80 mb-3">
          Compartilhe este link com seu adversário para iniciar a partida:
        </p>
        <button
          onClick={props.copyLink}
          className="rounded-xl bg-ocean-500 hover:bg-ocean-400 transition px-5 py-3 font-semibold"
        >
          {props.copied ? "Link copiado!" : "Copiar link da sala"}
        </button>
      </div>
    );
  }

  if (v.phase === "placement") {
    const ready = v.you?.ready;
    return (
      <div className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-5 flex flex-wrap gap-3 justify-center">
        <button
          disabled={ready || props.busy}
          onClick={props.shuffle}
          className="rounded-xl bg-white/5 hover:bg-white/10 disabled:opacity-40 transition px-5 py-3 ring-1 ring-white/10 font-semibold"
        >
          Embaralhar frota
        </button>
        <button
          disabled={ready || props.busy}
          onClick={props.ready}
          className="rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:bg-emerald-700 disabled:cursor-not-allowed transition px-5 py-3 font-semibold"
        >
          {ready ? "Aguardando adversário..." : "Pronto para batalhar"}
        </button>
      </div>
    );
  }

  if (v.phase === "finished") {
    return (
      <div className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-5 text-center">
        <button
          onClick={props.rematch}
          disabled={props.busy}
          className="rounded-xl bg-ocean-500 hover:bg-ocean-400 transition px-5 py-3 font-semibold"
        >
          Jogar novamente
        </button>
      </div>
    );
  }

  return null;
}

function FleetStatus({
  title,
  ships,
}: {
  title: string;
  ships: GameView["you"] extends infer T
    ? T extends { ships: infer S }
      ? S
      : never
    : never;
}) {
  type S = { id: string; size: number; sunk: boolean; hits: number[] };
  const list = (ships as unknown as S[]) || [];
  const sortedSizes = useMemo(() => [...SHIP_SIZES].sort((a, b) => b - a), []);
  const grouped = sortedSizes.map((size) => {
    const matching = list.filter((s) => s.size === size);
    return { size, ships: matching };
  });

  return (
    <div className="rounded-2xl bg-white/5 ring-1 ring-white/10 p-4">
      <div className="text-xs uppercase tracking-wider text-ocean-200/70 mb-3">
        {title}
      </div>
      <div className="flex flex-wrap gap-3">
        {grouped.map(({ size, ships: matched }) => (
          <div key={size} className="space-y-1">
            <div className="text-[11px] text-ocean-100/70">
              {SHIP_NAMES[size]} ({size})
            </div>
            <div className="flex gap-2">
              {matched.length === 0 && (
                <div className="text-ocean-100/30 text-xs">—</div>
              )}
              {matched.map((s) => (
                <div
                  key={s.id}
                  className="flex gap-[2px] rounded bg-black/20 p-[2px]"
                  title={s.sunk ? "Afundado" : `${s.hits.length}/${s.size} acertos`}
                >
                  {Array.from({ length: s.size }).map((_, i) => {
                    const hit = s.hits.includes(i);
                    return (
                      <div
                        key={i}
                        className={`w-3 h-3 rounded-sm ${
                          s.sunk
                            ? "bg-rose-500"
                            : hit
                              ? "bg-orange-400"
                              : "bg-slate-300/70"
                        }`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
