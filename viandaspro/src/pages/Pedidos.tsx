import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Cliente, EstadoPedido, Pedido, Producto } from "../types";

const ESTADOS: { value: EstadoPedido; label: string; color: string }[] = [
  { value: "pendiente", label: "Pendiente", color: "bg-amber-100 text-amber-800" },
  { value: "en_preparacion", label: "En preparación", color: "bg-blue-100 text-blue-800" },
  { value: "listo", label: "Listo", color: "bg-purple-100 text-purple-800" },
  { value: "entregado", label: "Entregado", color: "bg-green-100 text-green-800" },
  { value: "cancelado", label: "Cancelado", color: "bg-gray-200 text-gray-700" },
];

interface ItemForm {
  producto_id: string;
  nombre_producto: string;
  cantidad: number;
  precio_unitario: number;
}

export default function Pedidos() {
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [productos, setProductos] = useState<Producto[]>([]);
  const [filtro, setFiltro] = useState<EstadoPedido | "todos">("todos");
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const [clienteId, setClienteId] = useState("");
  const [notas, setNotas] = useState("");
  const [items, setItems] = useState<ItemForm[]>([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const [pRes, cRes, prRes] = await Promise.all([
      supabase
        .from("pedidos")
        .select("*, clientes(nombre)")
        .order("created_at", { ascending: false }),
      supabase.from("clientes").select("*").order("nombre"),
      supabase.from("productos").select("*").eq("activo", true).order("nombre"),
    ]);
    setPedidos((pRes.data as any) ?? []);
    setClientes(cRes.data ?? []);
    setProductos(prRes.data ?? []);
    setLoading(false);
  }

  function resetForm() {
    setEditId(null);
    setClienteId("");
    setNotas("");
    setItems([]);
    setShowForm(false);
  }

  function addItem() {
    if (productos.length === 0) return;
    const p = productos[0];
    setItems([...items, { producto_id: p.id, nombre_producto: p.nombre, cantidad: 1, precio_unitario: p.precio }]);
  }

  function updateItem(idx: number, patch: Partial<ItemForm>) {
    setItems(items.map((it, i) => (i === idx ? { ...it, ...patch } : it)));
  }

  function removeItem(idx: number) {
    setItems(items.filter((_, i) => i !== idx));
  }

  function onSelectProducto(idx: number, productoId: string) {
    const p = productos.find((x) => x.id === productoId);
    if (!p) return;
    updateItem(idx, { producto_id: p.id, nombre_producto: p.nombre, precio_unitario: p.precio });
  }

  const total = items.reduce((acc, it) => acc + it.cantidad * it.precio_unitario, 0);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (items.length === 0) {
      alert("Agregá al menos un producto al pedido");
      return;
    }

    if (editId) {
      await supabase
        .from("pedidos")
        .update({ cliente_id: clienteId || null, notas, total })
        .eq("id", editId);
      // Simplificación: en edición reemplazamos los items
      await supabase.from("pedido_items").delete().eq("pedido_id", editId);
      await supabase.from("pedido_items").insert(
        items.map((it) => ({ ...it, pedido_id: editId }))
      );
    } else {
      const { data, error } = await supabase
        .from("pedidos")
        .insert({ cliente_id: clienteId || null, notas, total, estado: "pendiente" })
        .select()
        .single();
      if (!error && data) {
        await supabase.from("pedido_items").insert(
          items.map((it) => ({ ...it, pedido_id: data.id }))
        );
      }
    }

    resetForm();
    load();
  }

  async function editPedido(p: Pedido) {
    setEditId(p.id);
    setClienteId(p.cliente_id ?? "");
    setNotas(p.notas ?? "");
    const { data } = await supabase.from("pedido_items").select("*").eq("pedido_id", p.id);
    setItems(
      (data ?? []).map((it) => ({
        producto_id: it.producto_id ?? "",
        nombre_producto: it.nombre_producto,
        cantidad: Number(it.cantidad),
        precio_unitario: Number(it.precio_unitario),
      }))
    );
    setShowForm(true);
  }

  async function cambiarEstado(id: string, estado: EstadoPedido) {
    await supabase.from("pedidos").update({ estado }).eq("id", id);
    load();
  }

  async function eliminarPedido(id: string) {
    if (!confirm("¿Eliminar este pedido?")) return;
    await supabase.from("pedidos").delete().eq("id", id);
    load();
  }

  const pedidosFiltrados = pedidos.filter((p) => filtro === "todos" || p.estado === filtro);

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-char-900">Pedidos</h1>
          <p className="text-char-900/60 text-sm">Creá, editá y seguí el estado de cada pedido</p>
        </div>
        <button
          className="btn-primary"
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          + Nuevo pedido
        </button>
      </div>

      {/* Filtros por estado */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-1">
        <button
          onClick={() => setFiltro("todos")}
          className={`badge whitespace-nowrap border ${filtro === "todos" ? "bg-char-900 text-white" : "bg-white text-char-900/70 border-clay-100"}`}
        >
          Todos ({pedidos.length})
        </button>
        {ESTADOS.map((e) => (
          <button
            key={e.value}
            onClick={() => setFiltro(e.value)}
            className={`badge whitespace-nowrap ${filtro === e.value ? e.color : "bg-white text-char-900/70 border border-clay-100"}`}
          >
            {e.label} ({pedidos.filter((p) => p.estado === e.value).length})
          </button>
        ))}
      </div>

      {/* Formulario */}
      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 space-y-4">
          <h2 className="font-semibold text-char-900">{editId ? "Editar pedido" : "Nuevo pedido"}</h2>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-char-900/80">Cliente</label>
              <select className="input mt-1" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Sin cliente / mostrador</option>
                {clientes.map((c) => (
                  <option key={c.id} value={c.id}>{c.nombre}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Notas</label>
              <input className="input mt-1" value={notas} onChange={(e) => setNotas(e.target.value)} placeholder="Opcional" />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-sm font-medium text-char-900/80">Productos</label>
              <button type="button" onClick={addItem} className="text-sm text-clay-600 font-medium">
                + agregar producto
              </button>
            </div>

            <div className="space-y-2">
              {items.map((it, idx) => (
                <div key={idx} className="flex flex-wrap gap-2 items-center">
                  <select
                    className="input flex-1 min-w-[150px]"
                    value={it.producto_id}
                    onChange={(e) => onSelectProducto(idx, e.target.value)}
                  >
                    {productos.map((p) => (
                      <option key={p.id} value={p.id}>{p.nombre} (${p.precio})</option>
                    ))}
                  </select>
                  <input
                    type="number"
                    min={1}
                    className="input w-20"
                    value={it.cantidad}
                    onChange={(e) => updateItem(idx, { cantidad: Number(e.target.value) })}
                  />
                  <input
                    type="number"
                    className="input w-28"
                    value={it.precio_unitario}
                    onChange={(e) => updateItem(idx, { precio_unitario: Number(e.target.value) })}
                  />
                  <button type="button" onClick={() => removeItem(idx)} className="text-red-500 text-sm">
                    quitar
                  </button>
                </div>
              ))}
              {items.length === 0 && (
                <p className="text-sm text-char-900/50">Todavía no agregaste productos.</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-clay-100 pt-4">
            <p className="font-semibold text-char-900">Total: ${total.toLocaleString("es-AR")}</p>
            <div className="flex gap-2">
              <button type="button" onClick={resetForm} className="btn-secondary">Cancelar</button>
              <button type="submit" className="btn-primary">{editId ? "Guardar cambios" : "Crear pedido"}</button>
            </div>
          </div>
        </form>
      )}

      {/* Listado */}
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-char-900/50 border-b border-clay-100">
              <th className="py-2 pr-4">Cliente</th>
              <th className="py-2 pr-4">Total</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2 pr-4">Fecha</th>
              <th className="py-2 pr-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr><td colSpan={5} className="py-6 text-center text-char-900/50">Cargando...</td></tr>
            )}
            {!loading && pedidosFiltrados.length === 0 && (
              <tr><td colSpan={5} className="py-6 text-center text-char-900/50">No hay pedidos en este estado.</td></tr>
            )}
            {pedidosFiltrados.map((p) => {
              const estadoInfo = ESTADOS.find((e) => e.value === p.estado)!;
              return (
                <tr key={p.id} className="border-b border-clay-50 last:border-0">
                  <td className="py-3 pr-4">{p.clientes?.nombre ?? "Mostrador"}</td>
                  <td className="py-3 pr-4">${Number(p.total).toLocaleString("es-AR")}</td>
                  <td className="py-3 pr-4">
                    <select
                      value={p.estado}
                      onChange={(e) => cambiarEstado(p.id, e.target.value as EstadoPedido)}
                      className={`badge border-0 ${estadoInfo.color}`}
                    >
                      {ESTADOS.map((e) => (
                        <option key={e.value} value={e.value}>{e.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 pr-4 text-char-900/60">
                    {new Date(p.created_at).toLocaleDateString("es-AR")}
                  </td>
                  <td className="py-3 pr-4 space-x-3">
                    <button onClick={() => editPedido(p)} className="text-clay-600 font-medium">Editar</button>
                    <button onClick={() => eliminarPedido(p.id)} className="text-red-500 font-medium">Eliminar</button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
