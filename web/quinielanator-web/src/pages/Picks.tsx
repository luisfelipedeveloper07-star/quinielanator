import { useAuth0 } from "@auth0/auth0-react";
import axios from "axios";
import { motion, AnimatePresence } from "framer-motion";
import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import TopBar from "../components/TopBar";
import SectionHeader from "../components/SectionHeader";

type Match = {
  _id: string;
  weekId: string;
  homeTeam: string;
  awayTeam: string;
  kickoff: string;
  status: "scheduled" | "final";
  score?: { home: number; away: number } | null;
};

type Pick = {
  _id: string;
  weekId: string;
  matchId: string;
  userId: string;
  guess: { home: number; away: number };
};

type LeaderboardRow = {
  userId: string;
  points: number;
  breakdown?: { exact: number; outcome: number; missed: number; pending: number };
};

type ToastState =
  | { type: "ok"; message: string }
  | { type: "error"; message: string }
  | null;

function fmtFecha(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString("es-MX", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toJornadaLabel(weekId: string) {
  const m = /W(\d+)/.exec(weekId);
  const n = m ? Number(m[1]) : null;
  return n ? `Jornada ${n}` : weekId;
}

function outcome(s: { home: number; away: number }) {
  if (s.home === s.away) return "D";
  return s.home > s.away ? "H" : "A";
}

function puntosPorPartido(
  guess: { home: number; away: number },
  actual: { home: number; away: number }
) {
  if (guess.home === actual.home && guess.away === actual.away) return 3;
  if (outcome(guess) === outcome(actual)) return 1;
  return 0;
}

export default function Picks() {
  const { user, getAccessTokenSilently } = useAuth0();

  const matchesUrl = import.meta.env.VITE_MATCHES_URL || "http://localhost:3001";
  const picksUrl = import.meta.env.VITE_PICKS_URL || "http://localhost:3002";
  const scoreboardUrl = import.meta.env.VITE_SCOREBOARD_URL || "http://localhost:3003";
  const mongoClaim = import.meta.env.VITE_MONGO_USER_ID_CLAIM;

  const [weeks, setWeeks] = useState<string[]>([]);
  const [loadingWeeks, setLoadingWeeks] = useState(false);

  const [weekId, setWeekId] = useState("2026-W01");
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [matches, setMatches] = useState<Match[]>([]);
  const [myPicksMap, setMyPicksMap] = useState<Record<string, { home: number; away: number }>>(
    {}
  );

  const [myRank, setMyRank] = useState<number | null>(null);
  const [myTotalPoints, setMyTotalPoints] = useState<number | null>(null);

  const [toast, setToast] = useState<ToastState>(null);

  const displayName = useMemo(() => user?.name ?? user?.email ?? "Jugador", [user]);

  function showToast(t: ToastState) {
    setToast(t);
    if (t) window.setTimeout(() => setToast(null), 2500);
  }

  function matchBloqueado(m: Match) {
    if (m.status === "final") return true;
    const now = Date.now();
    const ko = new Date(m.kickoff).getTime();
    return now >= ko; // bloquea al iniciar (>= kickoff)
  }

  // 0) Cargar weeks + elegir week activa (si existe el endpoint)
  useEffect(() => {
    (async () => {
      setLoadingWeeks(true);
      try {
        const token = await getAccessTokenSilently();

        // week activa (si ya existe)
        try {
          const active = await axios.get(`${matchesUrl}/matches/active-week`, {
            headers: { Authorization: `Bearer ${token}` },
          });
          const activeWeekId = (active.data?.weekId as string | null) ?? null;
          if (activeWeekId) setWeekId(activeWeekId);
        } catch {
          // si no existe active-week, no pasa nada
        }

        // lista weeks
        const res = await axios.get<string[]>(`${matchesUrl}/matches/weeks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const list = (res.data ?? []).sort();
        setWeeks(list);

        // si mi weekId actual no existe, cae al último
        if (list.length && !list.includes(weekId)) {
          setWeekId(list[list.length - 1]);
        }
      } catch (e) {
        console.error("Error cargando semanas", e);
        setWeeks([]);
      } finally {
        setLoadingWeeks(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchesUrl, getAccessTokenSilently]);

  async function cargar() {
    setLoading(true);
    try {
      const token = await getAccessTokenSilently();

      // 1) Partidos de la jornada
      const m = await axios.get<Match[]>(`${matchesUrl}/matches`, {
        params: { weekId },
        headers: { Authorization: `Bearer ${token}` },
      });

      // 2) Mis pronósticos
      const p = await axios.get<Pick[]>(`${picksUrl}/picks/weeks/${weekId}/me`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const map: Record<string, { home: number; away: number }> = {};
      for (const pk of p.data) map[pk.matchId] = pk.guess;

      setMatches(m.data);
      setMyPicksMap(map);

      // 3) Mi posición con scoreboard
      try {
        const s = await axios.get(`${scoreboardUrl}/scoreboard/weeks/${weekId}`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        const lb: LeaderboardRow[] = s.data.leaderboard ?? [];

        // obtener mongo_user_id desde el token
        let myUserId: string | null = null;
        try {
          const decoded: any = jwtDecode(token);
          myUserId = decoded?.[mongoClaim] ?? null;
        } catch {
          myUserId = null;
        }

        if (myUserId) {
          const idx = lb.findIndex((r) => String(r.userId) === String(myUserId));
          if (idx >= 0) {
            setMyRank(idx + 1);
            setMyTotalPoints(lb[idx].points);
          } else {
            setMyRank(null);
            setMyTotalPoints(null);
          }
        } else {
          setMyRank(null);
          setMyTotalPoints(null);
        }
      } catch {
        setMyRank(null);
        setMyTotalPoints(null);
      }
    } finally {
      setLoading(false);
    }
  }

  // cargar cada vez que cambia weekId
  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [weekId]);

  function setGuess(matchId: string, side: "home" | "away", value: string) {
    const n = value === "" ? 0 : Math.max(0, Number(value));
    setMyPicksMap((prev) => {
      const current = prev[matchId] ?? { home: 0, away: 0 };
      return { ...prev, [matchId]: { ...current, [side]: n } };
    });
  }

  async function guardarPronosticos() {
    setSaving(true);
    try {
      const token = await getAccessTokenSilently();

      const editableMatches = matches.filter((m) => !matchBloqueado(m));

      const payload = {
        picks: editableMatches.map((m) => ({
          matchId: m._id,
          home: myPicksMap[m._id]?.home ?? 0,
          away: myPicksMap[m._id]?.away ?? 0,
        })),
      };

      await axios.post(`${picksUrl}/picks/weeks/${weekId}`, payload, {
        headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
      });

      await cargar();
      showToast({ type: "ok", message: "✅ Pronósticos guardados" });
    } catch (e: any) {
      console.error(e);
      showToast({
        type: "error",
        message: "❌ No se pudieron guardar. Revisa CORS / token / API.",
      });
    } finally {
      setSaving(false);
    }
  }

  const total = matches.length;
  const finalizados = matches.filter((m) => m.status === "final").length;
  const bloqueados = matches.filter((m) => matchBloqueado(m)).length;

  return (
    <div className="min-h-screen bg-[#070A12] text-white relative">
      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            className="fixed top-5 left-1/2 -translate-x-1/2 z-50"
          >
            <div
              className={[
                "rounded-2xl border px-4 py-3 shadow-2xl shadow-black/40 backdrop-blur",
                toast.type === "ok" ? "bg-white/10 border-white/15" : "bg-red-500/10 border-red-400/20",
              ].join(" ")}
            >
              <div className="text-sm">{toast.message}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* NIVEL 1 */}
      <TopBar nombre={displayName} />

      {/* NIVEL 2 */}
      <SectionHeader
        title="Pronósticos"
        subtitle="Ingresa tus marcadores. Los partidos se bloquean al iniciar."
      />

      {/* CONTENIDO */}
      <div className="mx-auto max-w-6xl px-6 py-10">
        {/* Controles */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="text-sm text-white/60">
            {loading ? "Cargando partidos..." : `${total} partidos • ${finalizados} finalizados • ${bloqueados} bloqueados`}
          </div>

          <div className="flex gap-2">
            <select
              value={weekId}
              onChange={(e) => setWeekId(e.target.value)}
              className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2 text-sm"
              disabled={loadingWeeks || weeks.length === 0}
            >
              {weeks.length === 0 ? (
                <option value={weekId}>Cargando jornadas...</option>
              ) : (
                weeks.map((w) => (
                  <option key={w} value={w}>
                    {toJornadaLabel(w)}
                  </option>
                ))
              )}
            </select>

            <button
              onClick={guardarPronosticos}
              disabled={loading || saving || matches.length === 0}
              className="px-5 py-2 rounded-2xl bg-white text-black font-medium hover:opacity-90 transition disabled:opacity-50"
            >
              {saving ? "Guardando..." : "Guardar"}
            </button>

            <Link
              to="/home"
              className="rounded-2xl bg-white/10 border border-white/10 px-4 py-2 text-sm hover:bg-white/15 transition"
            >
              Inicio
            </Link>
          </div>
        </div>

        {/* Resumen lateral (tu posición) */}
        <div className="mt-6 grid gap-4 lg:grid-cols-3">
          <div className="lg:col-span-2 rounded-3xl border border-white/10 bg-white/5 p-4">
            <div className="text-sm text-white/60">Consejo</div>
            <div className="mt-1 text-sm text-white/70">
              Puedes elegir Jornada 4 (si ya la cargaste) para hacer pronósticos editables.
            </div>
          </div>

          <div className="rounded-3xl border border-white/10 bg-white/5 p-4">
            <div className="text-sm text-white/60">Tu posición</div>
            <div className="mt-1 text-2xl font-semibold">{myRank ? `#${myRank}` : "—"}</div>
            <div className="text-sm text-white/60 mt-1">
              {myTotalPoints != null ? `${myTotalPoints} pts` : "Aún sin puntaje"}
            </div>
          </div>
        </div>

        {/* Lista de partidos */}
        <div className="mt-8 space-y-3">
          {loading ? (
            <div className="text-white/60">Cargando...</div>
          ) : matches.length === 0 ? (
            <div className="text-white/60">No hay partidos para esta jornada todavía.</div>
          ) : (
            matches.map((m, idx) => {
              const guess = myPicksMap[m._id] ?? { home: 0, away: 0 };
              const disabled = matchBloqueado(m);

              const puntos =
                m.status === "final" && m.score ? puntosPorPartido(guess, m.score) : null;

              return (
                <motion.div
                  key={m._id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: idx * 0.02 }}
                  className="rounded-3xl border border-white/10 bg-white/5 p-5"
                >
                  <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <div className="text-xs text-white/50">
                        {fmtFecha(m.kickoff)}
                        {m.status === "final" ? " • Finalizado" : disabled ? " • Bloqueado" : ""}
                      </div>

                      <div className="text-lg font-semibold mt-1">
                        {m.homeTeam} <span className="text-white/50">vs</span> {m.awayTeam}
                      </div>

                      {m.status === "final" && m.score ? (
                        <div className="text-sm text-white/70 mt-1 flex items-center gap-3">
                          <span>
                            Marcador final:{" "}
                            <span className="font-semibold">
                              {m.score.home} - {m.score.away}
                            </span>
                          </span>
                          <span className="text-xs rounded-full bg-white/10 border border-white/10 px-3 py-1">
                            {puntos === 3 ? "✅ 3 pts (exacto)" : puntos === 1 ? "🟨 1 pt (resultado)" : "⬛ 0 pts"}
                          </span>
                        </div>
                      ) : (
                        <div className="text-sm text-white/50 mt-1">
                          {disabled ? "Este partido ya inició y no se puede editar." : "Ingresa tu marcador"}
                        </div>
                      )}
                    </div>

                    <div className="flex items-center gap-2">
                      <div
                        className={[
                          "flex items-center gap-2 rounded-2xl border px-3 py-2",
                          disabled ? "bg-black/10 border-white/10 opacity-60" : "bg-black/20 border-white/10",
                        ].join(" ")}
                      >
                        <input
                          type="number"
                          min={0}
                          value={guess.home}
                          disabled={disabled}
                          onChange={(e) => setGuess(m._id, "home", e.target.value)}
                          className="w-14 bg-transparent text-center outline-none"
                        />
                        <div className="text-white/60">-</div>
                        <input
                          type="number"
                          min={0}
                          value={guess.away}
                          disabled={disabled}
                          onChange={(e) => setGuess(m._id, "away", e.target.value)}
                          className="w-14 bg-transparent text-center outline-none"
                        />
                      </div>

                      <div className="text-xs text-white/50">{disabled ? "Bloqueado" : "Editable"}</div>
                    </div>
                  </div>
                </motion.div>
              );
            })
          )}
        </div>

        <div className="mt-10 text-xs text-white/50">
          Siguiente mejora: bloquear también desde backend (regla dura) para que nadie haga trampa con requests directos 😉
        </div>
      </div>
    </div>
  );
}
