"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function HomePage() {
  const router = useRouter();
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function createGame() {
    setError(null);
    setCreating(true);
    try {
      const res = await fetch("/api/games", { method: "POST" });
      if (!res.ok) throw new Error("Falha ao criar a sala");
      const data = (await res.json()) as { id: string };
      router.push(`/game/${data.id}`);
    } catch (err) {
      const message = err instanceof Error ? err.message : "Erro desconhecido";
      setError(message);
      setCreating(false);
    }
  }

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-10">
      <div className="w-full max-w-2xl">
        <div className="text-center mb-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full text-xs font-medium bg-ocean-500/15 text-ocean-200 ring-1 ring-ocean-400/30 mb-6">
            <span className="w-1.5 h-1.5 rounded-full bg-ocean-300 pulse-soft"></span>
            multiplayer online
          </div>
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight text-white">
            Batalha <span className="text-ocean-400">Naval</span>
          </h1>
          <p className="mt-4 text-ocean-100/70 text-lg">
            Crie uma sala, compartilhe o link com um amigo e afunde a frota inimiga.
          </p>
        </div>

        <div className="rounded-3xl bg-white/5 ring-1 ring-white/10 backdrop-blur-md p-8 sm:p-10 shadow-2xl">
          <div className="grid sm:grid-cols-2 gap-6 mb-8 text-sm">
            <div className="flex gap-3">
              <div className="shrink-0 w-9 h-9 rounded-full bg-ocean-500/20 ring-1 ring-ocean-400/30 grid place-items-center text-ocean-200 font-bold">
                1
              </div>
              <div>
                <div className="font-semibold text-white">Crie a sala</div>
                <div className="text-ocean-100/60">Você recebe um link único.</div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 w-9 h-9 rounded-full bg-ocean-500/20 ring-1 ring-ocean-400/30 grid place-items-center text-ocean-200 font-bold">
                2
              </div>
              <div>
                <div className="font-semibold text-white">Compartilhe</div>
                <div className="text-ocean-100/60">Mande o link para um amigo.</div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 w-9 h-9 rounded-full bg-ocean-500/20 ring-1 ring-ocean-400/30 grid place-items-center text-ocean-200 font-bold">
                3
              </div>
              <div>
                <div className="font-semibold text-white">Posicione</div>
                <div className="text-ocean-100/60">Embaralhe sua frota até gostar.</div>
              </div>
            </div>
            <div className="flex gap-3">
              <div className="shrink-0 w-9 h-9 rounded-full bg-ocean-500/20 ring-1 ring-ocean-400/30 grid place-items-center text-ocean-200 font-bold">
                4
              </div>
              <div>
                <div className="font-semibold text-white">Afunde tudo</div>
                <div className="text-ocean-100/60">Quem afundar a frota primeiro vence.</div>
              </div>
            </div>
          </div>

          <button
            onClick={createGame}
            disabled={creating}
            className="w-full rounded-2xl bg-ocean-500 hover:bg-ocean-400 disabled:bg-ocean-700 disabled:cursor-not-allowed transition px-6 py-4 text-lg font-bold text-white shadow-lg shadow-ocean-900/40 ring-1 ring-ocean-300/30"
          >
            {creating ? "Criando sala..." : "Criar sala e jogar"}
          </button>

          {error && (
            <p className="mt-4 text-sm text-red-300 text-center">{error}</p>
          )}
        </div>

        <p className="text-center text-xs text-ocean-100/40 mt-6">
          Frota padrão: 1×Porta-aviões (5), 1×Encouraçado (4), 2×Cruzadores (3), 1×Destroyer (2)
        </p>
      </div>
    </main>
  );
}
