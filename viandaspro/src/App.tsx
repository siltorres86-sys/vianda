import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { AuthProvider, useAuth } from "./contexts/AuthContext";
import Layout from "./components/layout/Layout";
import Auth from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Pedidos from "./pages/Pedidos";
import Clientes from "./pages/Clientes";
import Viandas from "./pages/Viandas";
import Stock from "./pages/Stock";
import Reportes from "./pages/Reportes";
import UsuariosPermisos from "./pages/UsuariosPermisos";

function RequireAccess({ children }: { children: React.ReactNode }) {
  const { session, hasAccess, loading } = useAuth();

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-char-900/50">Cargando...</div>;
  }
  if (!session || !hasAccess) {
    return <Navigate to="/auth" replace />;
  }
  return <>{children}</>;
}

function RequireAdmin({ children }: { children: React.ReactNode }) {
  const { isAdmin, loading } = useAuth();
  if (loading) return null;
  if (!isAdmin) return <Navigate to="/" replace />;
  return <>{children}</>;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/auth" element={<Auth />} />
          <Route
            path="/"
            element={
              <RequireAccess>
                <Layout />
              </RequireAccess>
            }
          >
            <Route index element={<Dashboard />} />
            <Route path="pedidos" element={<Pedidos />} />
            <Route path="clientes" element={<Clientes />} />
            <Route path="viandas" element={<Viandas />} />
            <Route path="stock" element={<Stock />} />
            <Route path="reportes" element={<Reportes />} />
            <Route
              path="usuarios"
              element={
                <RequireAdmin>
                  <UsuariosPermisos />
                </RequireAdmin>
              }
            />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
