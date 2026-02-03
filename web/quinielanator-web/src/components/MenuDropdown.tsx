import { useAuth0 } from "@auth0/auth0-react";
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { motion, AnimatePresence } from "framer-motion";

export default function MenuDropdown() {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement | null>(null);
  const nav = useNavigate();
  const { logout } = useAuth0();

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (!ref.current) return;
      if (!ref.current.contains(e.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  function item(label: string, onClick: () => void, disabled?: boolean) {
    return (
      <button
        onClick={() => {
          if (disabled) return;
          setOpen(false);
          onClick();
        }}
        className={[
          "w-full text-left px-4 py-3 text-sm transition",
          disabled ? "opacity-50 cursor-not-allowed" : "hover:bg-white/10",
        ].join(" ")}
      >
        {label}
      </button>
    );
  }

  return (
    <div ref={ref} className="relative">
      <button
        onClick={() => setOpen((v) => !v)}
        className="rounded-2xl bg-white/10 border border-white/10 px-4 py-2 hover:bg-white/15 transition"
      >
        Menú
      </button>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0, y: -8, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8, scale: 0.98 }}
            transition={{ duration: 0.15 }}
            className="absolute right-0 mt-2 w-56 overflow-hidden rounded-2xl border border-white/10 bg-[#0B1020]/95 backdrop-blur shadow-2xl shadow-black/40"
          >
            {item("Hacer pronósticos", () => nav("/pronosticos"))}
            {item("Mis pronósticos", () => nav("/mis-pronosticos"), true)}
            {item("Historial", () => nav("/historial"), true)}
            {item("Partidos", () => nav("/partidos"), true)}

            <div className="h-px bg-white/10" />

            {item("Cerrar sesión", () =>
              logout({ logoutParams: { returnTo: window.location.origin } })
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
