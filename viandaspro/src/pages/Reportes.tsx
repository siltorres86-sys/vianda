import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";

interface ProductoVendido {
  nombre: string;
  cantidad: number;
  total: number;
}

interface ClienteFrecuente {
  nombre: string;
  pedidos: number;
  total: number;
}

export default function Reportes() {
  const [ventasDiarias, setVentasDiarias] = useState<{ fecha: string; total: number }[]>([]);
  const [ventasMensuales, setVentasMensuales] = useState<{ mes: string; total: number }[]>([]);
  const [productosTop, setProductosTop] = useState<ProductoVendido[]>([]);
  const [clientesFrecuentes, setClientesFrecuentes] = useState<ClienteFrecuente[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);

    const desde = new Date();
    desde.setDate(desde.getDate() - 30);

    const { data: pedidos } = await supabase
      .from("pedidos")
      .select("id, total, created_at, cliente_id, clientes(nombre)")
      .neq("estado", "cancelado")
      .gte("created_at", desde.toISOString());

    const { data: items } = await supabase
      .from("pedido_items")
      .select("nombre_producto, cantidad, precio_unitario, pedido_id");

    // Ventas por día (últimos 30 días)
    const porDia: Record<string, number> = {};
    const porMes: Record<string, number> = {};
    const porCliente: Record<string, { pedidos: number; total: number }> = {};

    (pedidos ?? []).forEach((p: any) => {
      const fecha = new Date(p.created_at);
      const diaKey = fecha.toLocaleDateString("es-AR");
      const mesKey = fecha.toLocaleDateString("es-AR", { month: "short", year: "numeric" });
      porDia[diaKey] = (porDia[diaKey] ?? 0) + Number(p.total);
      porMes[mesKey] = (porMes[mesKey] ?? 0) + Number(p.total);

      const nombreCliente = p.clientes?.nombre ?? "Mostrador";
      if (!porCliente[nombreCliente]) porCliente[nombreCliente] = { pedidos: 0, total: 0 };
      porCliente[nombreCliente].pedidos += 1;
      porCliente[nombreCliente].total += Number(p.total);
    });

    setVentasDiarias(Object.entries(porDia).map(([fecha, total]) => ({ fecha, total })).slice(-14));
    setVentasMensuales(Object.entries(porMes).map(([mes, total]) => ({ mes, total })));
    setClientesFrecuentes(
      Object.entries(porCliente)
        .map(([nombre, v]) => ({ nombre, ...v }))
        .sort((a, b) => b.pedidos - a.pedidos)
        .slice(0, 8)
    );

    // Productos más vendidos
    const pedidoIdsEnRango = new Set((pedidos ?? []).map((p: any) => p.id));
    const porProducto: Record<string, ProductoVendido> = {};
    (items ?? []).forEach((it: any) => {
      if (!pedidoIdsEnRango.has(it.pedido_id)) return;
      if (!porProducto[it.nombre_producto]) {
        porProducto[it.nombre_producto] = { nombre: it.nombre_producto, cantidad: 0, total: 0 };
      }
      porProducto[it.nombre_producto].cantidad += Number(it.cantidad);
      porProducto[it.nombre_producto].total += Number(it.cantidad) * Number(it.precio_unitario);
    });
    setProductosTop(Object.values(porProducto).sort((a, b) => b.cantidad - a.cantidad).slice(0, 8));

    setLoading(false);
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-char-900">Reportes</h1>
        <p className="text-char-900/60 text-sm">Últimos 30 días</p>
      </div>

      {loading && <p className="text-char-900/50">Cargando reportes...</p>}

      {!loading && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="card">
            <h2 className="font-semibold text-char-900 mb-4">Ventas diarias</h2>
            <div className="space-y-2">
              {ventasDiarias.map((v) => (
                <div key={v.fecha} className="flex items-center gap-3">
                  <span className="text-xs text-char-900/50 w-20">{v.fecha}</span>
                  <div className="flex-1 bg-clay-50 rounded-full h-3">
                    <div
                      className="bg-clay-500 h-3 rounded-full"
                      style={{ width: `${Math.min(100, (v.total / Math.max(...ventasDiarias.map(x => x.total), 1)) * 100)}%` }}
                    />
                  </div>
                  <span className="text-xs font-medium w-20 text-right">${v.total.toLocaleString("es-AR")}</span>
                </div>
              ))}
              {ventasDiarias.length === 0 && <p className="text-sm text-char-900/50">Sin datos aún.</p>}
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-char-900 mb-4">Ventas mensuales</h2>
            <div className="space-y-2">
              {ventasMensuales.map((v) => (
                <div key={v.mes} className="flex justify-between text-sm border-b border-clay-50 py-2">
                  <span className="capitalize">{v.mes}</span>
                  <span className="font-medium">${v.total.toLocaleString("es-AR")}</span>
                </div>
              ))}
              {ventasMensuales.length === 0 && <p className="text-sm text-char-900/50">Sin datos aún.</p>}
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-char-900 mb-4">Productos más vendidos</h2>
            <div className="space-y-2">
              {productosTop.map((p, idx) => (
                <div key={p.nombre} className="flex justify-between text-sm border-b border-clay-50 py-2">
                  <span>{idx + 1}. {p.nombre}</span>
                  <span className="font-medium">{p.cantidad} u. · ${p.total.toLocaleString("es-AR")}</span>
                </div>
              ))}
              {productosTop.length === 0 && <p className="text-sm text-char-900/50">Sin ventas registradas.</p>}
            </div>
          </div>

          <div className="card">
            <h2 className="font-semibold text-char-900 mb-4">Clientes frecuentes</h2>
            <div className="space-y-2">
              {clientesFrecuentes.map((c, idx) => (
                <div key={c.nombre} className="flex justify-between text-sm border-b border-clay-50 py-2">
                  <span>{idx + 1}. {c.nombre}</span>
                  <span className="font-medium">{c.pedidos} pedidos · ${c.total.toLocaleString("es-AR")}</span>
                </div>
              ))}
              {clientesFrecuentes.length === 0 && <p className="text-sm text-char-900/50">Sin datos aún.</p>}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
