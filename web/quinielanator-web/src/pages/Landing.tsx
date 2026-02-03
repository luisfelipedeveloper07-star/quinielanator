import { useAuth0 } from "@auth0/auth0-react";
import { Navigate } from "react-router-dom";
import { motion } from "framer-motion";

export default function Landing() {
  const { isAuthenticated, isLoading, loginWithRedirect } = useAuth0();

  // Si ya hay sesión, manda directo a Home
  if (!isLoading && isAuthenticated) {
    return <Navigate to="/home" replace />;
  }

  return (
    <div className="min-h-screen bg-[#070A12] text-white">
      <div className="mx-auto max-w-6xl px-6 py-14">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="rounded-[32px] border border-white/10 bg-white/5 p-10 overflow-hidden relative"
        >
          <div className="absolute -top-24 -right-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />
          <div className="absolute -bottom-24 -left-24 h-64 w-64 rounded-full bg-white/10 blur-3xl" />

          <div className="relative">
            <div className="text-sm text-white/60">Quinielanator</div>
            <h1 className="text-3xl font-semibold mt-2">
              Tu quiniela, simple y competitiva
            </h1>
            <p className="text-white/60 mt-3 max-w-xl">
              Inicia sesión para ver la tabla general, hacer pronósticos y
              competir con tus amigos.
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => loginWithRedirect({ appState: { returnTo: "/home" } })}
                disabled={isLoading}
                className="rounded-2xl bg-white text-black px-5 py-3 font-medium hover:opacity-90 transition disabled:opacity-50"
              >
                {isLoading ? "Cargando..." : "Iniciar sesión / Registrarme"}
              </button>

              <div className="rounded-2xl border border-white/10 bg-black/20 px-5 py-3 text-sm text-white/70">
                Acceso con Auth0 · Seguro · Rápido
              </div>
            </div>

            <div className="mt-10 grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="font-medium">Pronósticos</div>
                <div className="text-white/60 mt-1">Marca L / V / E por partido.</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="font-medium">Puntos</div>
                <div className="text-white/60 mt-1">Acierta y sube en el ranking.</div>
              </div>
              <div className="rounded-2xl border border-white/10 bg-black/20 p-4">
                <div className="font-medium">Tabla general</div>
                <div className="text-white/60 mt-1">Acumulado de todas las jornadas.</div>
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
}
