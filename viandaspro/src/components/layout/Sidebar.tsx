import { NavLink } from "react-router-dom";
import { useAuth } from "../../contexts/AuthContext";

const linkBase =
  "flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors";

const navItems = [
  { to: "/", label: "Panel", icon: "📊", end: true },
  { to: "/pedidos", label: "Pedidos", icon: "🧾" },
  { to: "/clientes", label: "Clientes", icon: "👥" },
  { to: "/viandas", label: "Viandas mensuales", icon: "🍱" },
  { to: "/stock", label: "Stock", icon: "📦" },
  { to: "/reportes", label: "Reportes", icon: "📈" },
];

export default function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const { isAdmin, signOut, user } = useAuth();

  return (
    <aside className="h-full w-64 bg-char-900 text-clay-50 flex flex-col">
      <div className="px-5 py-6 border-b border-white/10">
        <div className="flex items-center gap-2">
          <span className="text-2xl">🍲</span>
          <span className="font-display text-xl font-semibold">ViandasPro</span>
        </div>
        <p className="text-xs text-clay-300 mt-1 truncate">{user?.email}</p>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            onClick={onNavigate}
            className={({ isActive }) =>
              `${linkBase} ${
                isActive ? "bg-clay-500 text-white" : "text-clay-100 hover:bg-white/10"
              }`
            }
          >
            <span>{item.icon}</span>
            {item.label}
          </NavLink>
        ))}

        {isAdmin && (
          <NavLink
            to="/usuarios"
            onClick={onNavigate}
            className={({ isActive }) =>
              `${linkBase} ${
                isActive ? "bg-clay-500 text-white" : "text-clay-100 hover:bg-white/10"
              }`
            }
          >
            <span>🔐</span>
            Usuarios y permisos
          </NavLink>
        )}
      </nav>

      <div className="px-3 py-4 border-t border-white/10">
        <button
          onClick={() => signOut()}
          className="w-full text-left px-4 py-2.5 rounded-xl text-sm text-clay-100 hover:bg-white/10 transition-colors"
        >
          🚪 Cerrar sesión
        </button>
      </div>
    </aside>
  );
}
