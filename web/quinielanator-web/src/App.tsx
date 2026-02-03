import { Routes, Route, Navigate } from "react-router-dom";
import Landing from "./pages/Landing";
import Home from "./pages/Home";
import Picks from "./pages/Picks";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />

      <Route
        path="/home"
        element={
          <ProtectedRoute>
            <Home />
          </ProtectedRoute>
        }
      />

      {/* Ruta en español */}
      <Route
        path="/pronosticos"
        element={
          <ProtectedRoute>
            <Picks />
          </ProtectedRoute>
        }
      />

      {/* Alias (por si ya lo usabas) */}
      <Route path="/picks" element={<Navigate to="/pronosticos" replace />} />

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
