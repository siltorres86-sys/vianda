import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface Stats {
  ventasHoy: number;
  pedidosPendientes: number;
  pedidosEntregadosHoy: number;
  clientesActivos: number;
  ingresosMes: number;
}

export default function Dashboard() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const hoyInicio = new Date();
    hoyInicio.setHours(0, 0, 0, 0);
    const mesInicio = new Date();
    mesInicio.setDate(1);
    mesInicio.setHours(0, 0, 0, 0);

    const [ventasHoyRes, pendientesRes, entregadosHoyRes, clientesRes, ingresosMesRes] =
      await Promise.all([
        supabase
          .from("pedidos")
          .select("total")
          .gte("created_at", hoyInicio.toISOString())
          .neq("estado", "cancelado"),
        supabase
          .from("pedidos")
          .select("id", { count: "exact", head: true })
          .eq("estado", "pendiente"),
        supabase
          .from("pedidos")
          .select("id", { count: "exact", head: true })
          .eq("estado", "entregado")
          .gte("created_at", hoyInicio.toISOString()),
        supabase.from("clientes").select("id", { count: "exact", head: true }),
        supabase
          .from("pedidos")
          .select("total")
          .gte("created_at", mesInicio.toISOString())
          .neq("estado", "cancelado"),
      ]);

    const ventasHoy = (ventasHoyRes.data ?? []).reduce((acc, p) => acc + Number(p.total), 0);
    const ingresosMes = (ingresosMesRes.data ?? []).reduce((acc, p) => acc + Number(p.total), 0);

    setStats({
      ventasHoy,
      pedidosPendientes: pendientesRes.count ?? 0,
      pedidosEntregadosHoy: entregadosHoyRes.count ?? 0,
      clientesActivos: clientesRes.count ?? 0,
      ingresosMes,
    });
    setLoading(false);
  }

  const cards = [
    { label: "Ventas de hoy", value: stats ? `$${stats.ventasHoy.toLocaleString("es-AR")}` : "—", icon: "💰" },
    { label: "Pedidos pendientes", value: stats?.pedidosPendientes ?? "—", icon: "⏳" },
    { label: "Entregados hoy", value: stats?.pedidosEntregadosHoy ?? "—", icon: "✅" },
    { label: "Clientes activos", value: stats?.clientesActivos ?? "—", icon: "👥" },
    { label: "Ingresos del mes", value: stats ? `$${stats.ingresosMes.toLocaleString("es-AR")}` : "—", icon: "📈" },
  ];

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-char-900">Panel principal</h1>
          <p className="text-char-900/60 text-sm">Resumen del día de hoy</p>
        </div>
        <button onClick={load} className="btn-secondary text-sm">
          🔄 Actualizar
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {cards.map((c) => (
          <div key={c.label} className="card">
            <div className="text-2xl mb-2">{c.icon}</div>
            <p className="text-2xl font-semibold text-char-900">
              {loading ? "..." : c.value}
            </p>
            <p className="text-sm text-char-900/60 mt-1">{c.label}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
