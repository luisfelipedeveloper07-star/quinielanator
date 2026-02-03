import { useAuth0 } from "@auth0/auth0-react";
import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { resolveUserNames } from "../lib/users";

type LeaderRowBase = { userId: string; points: number };
type LeaderRow = { userId: string; points: number; displayName: string };



export default function TablaGeneral() {
    const { getAccessTokenSilently } = useAuth0();
    const matchesUrl = import.meta.env.VITE_MATCHES_URL;
    const scoreboardUrl = import.meta.env.VITE_SCOREBOARD_URL;
    const usersUrl = import.meta.env.VITE_USERS_URL;

    const [loading, setLoading] = useState(false);
    const [rows, setRows] = useState<LeaderRow[]>([]);
    const [weeksCount, setWeeksCount] = useState(0);



    useEffect(() => {
        (async () => {
            setLoading(true);
            try {
                const token = await getAccessTokenSilently();

                // 1) Obtener weeks existentes
                const weeksRes = await axios.get<string[]>(`${matchesUrl}/matches/weeks`, {
                    headers: { Authorization: `Bearer ${token}` },
                });

                const weeks = (weeksRes.data ?? []).sort();
                setWeeksCount(weeks.length);

                if (!weeks.length) {
                    setRows([]);
                    return;
                }

                // 2) Traer leaderboards de todas las semanas en paralelo
                const results = await Promise.all(
                    weeks.map(async (w) => {
                      try {
                        const res = await axios.get(`${scoreboardUrl}/scoreboard/weeks/${w}`, {
                          headers: { Authorization: `Bearer ${token}` },
                        });
                        const lb: LeaderRowBase[] = res.data?.leaderboard ?? [];
                        return lb;
                      } catch {
                        return [];
                      }
                    })
                  );

                // 3) Sumar puntos por usuario
                const totals = new Map<string, number>();

                for (const leaderboard of results) {
                    for (const r of leaderboard) {
                        totals.set(r.userId, (totals.get(r.userId) ?? 0) + (r.points ?? 0));
                    }
                }

                const merged: LeaderRowBase[] = Array.from(totals.entries()).map(([userId, points]) => ({
                    userId,
                    points,
                }));

                const ids = merged.map((r) => String(r.userId));
                const nameMap = await resolveUserNames(usersUrl, ids);

                // Ordenar por puntos desc
                merged.sort((a, b) => b.points - a.points);

                setRows(
                    merged.map((r) => ({
                        ...r,
                        displayName: nameMap.get(String(r.userId)) ?? String(r.userId).slice(0, 10),
                    }))
                );

            } finally {
                setLoading(false);
            }
        })();
    }, [getAccessTokenSilently, matchesUrl, scoreboardUrl]);

    const table = useMemo(() => rows, [rows]);

    return (
        <div className="bg-white/5 border border-white/10 rounded-3xl p-6">
            <div className="flex items-center justify-between mb-4">
                <h2 className="text-lg font-semibold">Tabla general</h2>
                <div className="text-xs text-white/50">
                    {loading ? "Calculando..." : `${table.length} jugadores · ${weeksCount} jornadas`}
                </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-white/10">
                <table className="w-full text-sm">
                    <thead className="text-white/60 bg-black/20">
                        <tr>
                            <th className="text-left px-4 py-3 w-12"></th>
                            <th className="text-left px-4 py-3">Nombre</th>
                            <th className="text-right px-4 py-3 w-28">Puntos</th>
                        </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                        {loading ? (
                            <tr>
                                <td className="px-4 py-4 text-white/60" colSpan={3}>
                                    Cargando tabla acumulada...
                                </td>
                            </tr>
                        ) : table.length === 0 ? (
                            <tr>
                                <td className="px-4 py-4 text-white/60" colSpan={3}>
                                    Aún no hay datos para acumular.
                                </td>
                            </tr>
                        ) : (
                            table.map((r, idx) => (
                                <tr key={r.userId} className="hover:bg-white/5 transition">
                                    <td className="px-4 py-3 text-white/70">{idx + 1}</td>

                                    <td className="px-4 py-3 font-medium">
                                        {r.displayName || r.userId.slice(0, 6)}
                                    </td>


                                    <td className="px-4 py-3 text-right font-semibold">{r.points}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
