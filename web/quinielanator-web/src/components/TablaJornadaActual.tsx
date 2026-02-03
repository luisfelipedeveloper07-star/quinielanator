import { useAuth0 } from "@auth0/auth0-react";
import axios from "axios";
import { jwtDecode } from "jwt-decode";
import { useEffect, useMemo, useState } from "react";

type Match = {
  _id: string;
  homeTeam: string;
  awayTeam: string;
  status: "scheduled" | "final";
  score?: { home: number; away: number } | null;
};

type PickDoc = {
  matchId: string;
  userId: string; // mongo_user_id
  guess: { home: number; away: number };
};

function letraResultado(score: { home: number; away: number }) {
  if (score.home === score.away) return "E";
  return score.home > score.away ? "L" : "V";
}

function toJornadaTitle(weekId: string) {
  const m = /W(\d+)/.exec(weekId);
  const n = m ? Number(m[1]) : null;
  return n ? `Jornada ${n}` : `Jornada (${weekId})`;
}

export default function TablaJornadaActual({
  weekId = "2026-W01",
}: {
  weekId?: string;
}) {
  const { getAccessTokenSilently } = useAuth0();
  const matchesUrl = import.meta.env.VITE_MATCHES_URL;
  const picksUrl = import.meta.env.VITE_PICKS_URL;
  const usersUrl = import.meta.env.VITE_USERS_URL;
  const mongoClaim = import.meta.env.VITE_MONGO_USER_ID_CLAIM;

  const [loading, setLoading] = useState(false);
  const [matches, setMatches] = useState<Match[]>([]);
  const [picks, setPicks] = useState<PickDoc[]>([]);
  const [myUserId, setMyUserId] = useState<string | null>(null);

  // userId -> displayName
  const [nameMap, setNameMap] = useState<Map<string, string>>(new Map());

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const token = await getAccessTokenSilently();
        const decoded: any = jwtDecode(token);
        const mine = (decoded?.[mongoClaim] ?? null) as string | null;

        if (!cancelled) setMyUserId(mine);

        const [mRes, pRes] = await Promise.all([
          axios.get(`${matchesUrl}/matches`, {
            params: { weekId },
            headers: { Authorization: `Bearer ${token}` },
          }),
          axios.get(`${picksUrl}/picks/weeks/${weekId}`, {
            headers: { Authorization: `Bearer ${token}` },
          }),
        ]);

        const mData: Match[] = mRes.data ?? [];
        const pData: PickDoc[] = pRes.data ?? [];

        if (!cancelled) {
          setMatches(mData);
          setPicks(pData);
        }

        // Resolver nombres (solo si tenemos usersUrl)
        if (usersUrl) {
          const ids = Array.from(new Set(pData.map((x) => String(x.userId)).filter(Boolean)));
          if (ids.length) {
            try {
              const uRes = await axios.get(`${usersUrl}/users/public`, {
                params: { ids: ids.join(",") },
              });

              const map = new Map<string, string>();
              for (const u of uRes.data ?? []) {
                map.set(String(u.userId), String(u.displayName));
              }
              if (!cancelled) setNameMap(map);
            } catch (e) {
              // Si falla, seguimos con fallback a id corto
              if (!cancelled) setNameMap(new Map());
            }
          } else {
            if (!cancelled) setNameMap(new Map());
          }
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [getAccessTokenSilently, matchesUrl, picksUrl, usersUrl, weekId, mongoClaim]);

  const usersOrdered = useMemo(() => {
    const ids = Array.from(new Set(picks.map((x) => String(x.userId))));
    if (myUserId && ids.includes(String(myUserId))) {
      return [String(myUserId), ...ids.filter((x) => x !== String(myUserId))];
    }
    return ids;
  }, [picks, myUserId]);

  const pickMap = useMemo(() => {
    const map = new Map<string, PickDoc>();
    for (const p of picks) map.set(`${p.matchId}:${p.userId}`, p);
    return map;
  }, [picks]);

  const totals = useMemo(() => {
    const count = new Map<string, number>();
    for (const u of usersOrdered) count.set(u, 0);

    for (const m of matches) {
      if (m.status !== "final" || !m.score) continue;
      const actual = letraResultado(m.score);

      for (const u of usersOrdered) {
        const pd = pickMap.get(`${m._id}:${u}`);
        if (!pd) continue;
        const g = letraResultado(pd.guess);
        if (g === actual) count.set(u, (count.get(u) ?? 0) + 1);
      }
    }

    return count;
  }, [matches, usersOrdered, pickMap]);

  const titleJornada = useMemo(() => toJornadaTitle(weekId), [weekId]);

  // Render helpers
  const partidoColW = 260; // px
  const myColW = 72; // px, ancho de "Tú"
  const colUserW = 56; // px, ancho de cada usuario

  function displayUser(u: string, idx: number) {
    if (idx === 0 && myUserId && String(myUserId) === String(u)) return "Tú";
    return nameMap.get(String(u)) ?? String(u).slice(0, 6);
  }

  return (
    <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">{titleJornada}</h2>
        <div className="text-xs text-white/50">
          {loading ? "Cargando..." : `${matches.length} partidos`}
        </div>
      </div>

      {/* Scroll horizontal */}
      <div className="overflow-x-auto rounded-2xl border border-white/10">
        <table className="min-w-max w-full text-sm">
          <thead className="text-white/60 bg-black/20">
            <tr>
              {/* Sticky Partido */}
              <th
                className="text-left px-4 py-3 sticky left-0 z-30 bg-black/30 backdrop-blur border-r border-white/10"
                style={{ width: partidoColW, minWidth: partidoColW }}
              >
                Partidos
              </th>

              {/* Sticky Tú (si existe) */}
              {usersOrdered.length > 0 && (
                <th
                  className="px-2 py-3 text-center sticky z-30 bg-black/30 backdrop-blur border-r border-white/10"
                  style={{ left: partidoColW, width: myColW, minWidth: myColW }}
                  title={usersOrdered[0]}
                >
                  {displayUser(usersOrdered[0], 0)}
                </th>
              )}

              {/* Resto usuarios (scroll) */}
              {usersOrdered.slice(1).map((u) => (
                <th
                  key={u}
                  className="px-2 py-3 text-center whitespace-nowrap"
                  style={{ width: colUserW, minWidth: colUserW }}
                  title={nameMap.get(String(u)) ?? u}
                >
                  {displayUser(u, 999)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody className="divide-y divide-white/10">
            {loading ? (
              <tr>
                <td
                  className="px-4 py-4 text-white/60 sticky left-0 z-20 bg-[#070A12] border-r border-white/10"
                  style={{ width: partidoColW, minWidth: partidoColW }}
                >
                  Cargando jornada...
                </td>
                <td className="px-3 py-4 text-white/60" colSpan={Math.max(1, usersOrdered.length)}>
                  &nbsp;
                </td>
              </tr>
            ) : matches.length === 0 ? (
              <tr>
                <td
                  className="px-4 py-4 text-white/60 sticky left-0 z-20 bg-[#070A12] border-r border-white/10"
                  style={{ width: partidoColW, minWidth: partidoColW }}
                >
                  No hay partidos para esta jornada.
                </td>
                <td className="px-3 py-4 text-white/60" colSpan={Math.max(1, usersOrdered.length)}>
                  &nbsp;
                </td>
              </tr>
            ) : (
              <>
                {matches.map((m) => {
                  const isFinal = m.status === "final" && !!m.score;
                  const actual = isFinal && m.score ? letraResultado(m.score) : null;

                  return (
                    <tr key={m._id} className="hover:bg-white/5 transition">
                      {/* Partido sticky */}
                      <td
                        className="px-4 py-3 font-medium sticky left-0 z-20 bg-[#070A12] border-r border-white/10"
                        style={{ width: partidoColW, minWidth: partidoColW }}
                      >
                        {m.homeTeam} vs {m.awayTeam}
                        {isFinal && (
                          <span className="ml-2 text-xs text-white/50">
                            (Final {m.score!.home}-{m.score!.away})
                          </span>
                        )}
                      </td>

                      {/* Tú sticky (primera columna de usuarios) */}
                      {usersOrdered.length > 0 && (() => {
                        const u = usersOrdered[0];
                        const pd = pickMap.get(`${m._id}:${u}`);
                        const letter = pd ? letraResultado(pd.guess) : "—";
                        const hit = isFinal && pd && actual && letraResultado(pd.guess) === actual;

                        return (
                          <td
                            className={[
                              "px-2 py-3 text-center font-semibold sticky z-20 bg-[#070A12] border-r border-white/10",
                              hit ? "bg-green-500/20" : "",
                            ].join(" ")}
                            style={{ left: partidoColW, width: myColW, minWidth: myColW }}
                          >
                            {letter}
                          </td>
                        );
                      })()}

                      {/* Resto usuarios */}
                      {usersOrdered.slice(1).map((u) => {
                        const pd = pickMap.get(`${m._id}:${u}`);
                        const letter = pd ? letraResultado(pd.guess) : "—";
                        const hit = isFinal && pd && actual && letraResultado(pd.guess) === actual;

                        return (
                          <td
                            key={u}
                            className={[
                              "px-2 py-3 text-center font-semibold",
                              hit ? "bg-green-500/20" : "",
                            ].join(" ")}
                            style={{ width: colUserW, minWidth: colUserW }}
                          >
                            {letter}
                          </td>
                        );
                      })}
                    </tr>
                  );
                })}

                {/* Total */}
                <tr className="bg-black/20 font-semibold">
                  <td
                    className="px-4 py-3 sticky left-0 z-20 bg-black/30 backdrop-blur border-r border-white/10"
                    style={{ width: partidoColW, minWidth: partidoColW }}
                  >
                    Total
                  </td>

                  {usersOrdered.length > 0 && (
                    <td
                      className="px-2 py-3 text-center sticky z-20 bg-black/30 backdrop-blur border-r border-white/10"
                      style={{ left: partidoColW, width: myColW, minWidth: myColW }}
                    >
                      {totals.get(usersOrdered[0]) ?? 0}
                    </td>
                  )}

                  {usersOrdered.slice(1).map((u) => (
                    <td
                      key={u}
                      className="px-2 py-3 text-center"
                      style={{ width: colUserW, minWidth: colUserW }}
                    >
                      {totals.get(u) ?? 0}
                    </td>
                  ))}
                </tr>
              </>
            )}
          </tbody>
        </table>
      </div>

      <div className="mt-3 text-xs text-white/45">
        Highlight = acertó ganador/empate (L/V/E) cuando el partido está finalizado.
      </div>
    </div>
  );
}
