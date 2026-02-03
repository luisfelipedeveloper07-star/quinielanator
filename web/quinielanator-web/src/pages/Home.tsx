import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useState } from "react";
import axios from "axios";
import TopBar from "../components/TopBar";
import TablaGeneral from "../components/TablaGeneral";
import TablaJornadaActual from "../components/TablaJornadaActual";
import SectionHeader from "../components/SectionHeader";


export default function Home() {
  const { user, getAccessTokenSilently } = useAuth0();

  const matchesUrl = import.meta.env.VITE_MATCHES_URL;

  const [weekId, setWeekId] = useState("2026-W01");
  const [weeks, setWeeks] = useState<string[]>([]);
  const [loadingWeeks, setLoadingWeeks] = useState(false);

  useEffect(() => {
    (async () => {
      setLoadingWeeks(true);
      try {
        const token = await getAccessTokenSilently();
  
        // 1) semana activa
        const active = await axios.get(`${matchesUrl}/matches/active-week`, {
          headers: { Authorization: `Bearer ${token}` },
        });
  
        const activeWeekId = active.data?.weekId as string | null;
        if (activeWeekId) setWeekId(activeWeekId);
  
        // 2) lista de semanas (opcional: para tenerlo en memoria)
        const weeksRes = await axios.get<string[]>(`${matchesUrl}/matches/weeks`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        const list = (weeksRes.data ?? []).sort();
        setWeeks(list);
      } finally {
        setLoadingWeeks(false);
      }
    })();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [matchesUrl, getAccessTokenSilently]);
  

  return (
    <div className="min-h-screen bg-[#070A12] text-white">
      <TopBar nombre={user?.name || user?.email || "Usuario"} />
      <SectionHeader title="Poderosisima Liga Mx CHSM El Inge" subtitle="Tabla general y jornada actual" />

      <div className="mx-auto max-w-7xl px-6 py-6">
        {/* Selector de jornada dinámico */}
        <div className="mb-6 flex justify-end">
          <select
            value={weekId}
            onChange={(e) => setWeekId(e.target.value)}
            className="rounded-2xl bg-white/5 border border-white/10 px-4 py-2"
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
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <TablaGeneral />
          <TablaJornadaActual weekId={weekId} />
        </div>
      </div>
    </div>
  );
}

function toJornadaLabel(weekId: string) {
  const m = /W(\d+)/.exec(weekId);
  const n = m ? Number(m[1]) : null;
  return n ? `Jornada ${n}` : weekId;
}
