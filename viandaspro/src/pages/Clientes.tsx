import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Cliente, Pedido } from "../types";

export default function Clientes() {
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);
  const [busqueda, setBusqueda] = useState("");

  const [nombre, setNombre] = useState("");
  const [telefono, setTelefono] = useState("");
  const [direccion, setDireccion] = useState("");
  const [observaciones, setObservaciones] = useState("");

  const [historialCliente, setHistorialCliente] = useState<Cliente | null>(null);
  const [historial, setHistorial] = useState<Pedido[]>([]);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("clientes").select("*").order("nombre");
    setClientes(data ?? []);
    setLoading(false);
  }

  function resetForm() {
    setEditId(null);
    setNombre("");
    setTelefono("");
    setDireccion("");
    setObservaciones("");
    setShowForm(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { nombre, telefono, direccion, observaciones };
    if (editId) {
      await supabase.from("clientes").update(payload).eq("id", editId);
    } else {
      await supabase.from("clientes").insert(payload);
    }
    resetForm();
    load();
  }

  function editCliente(c: Cliente) {
    setEditId(c.id);
    setNombre(c.nombre);
    setTelefono(c.telefono ?? "");
    setDireccion(c.direccion ?? "");
    setObservaciones(c.observaciones ?? "");
    setShowForm(true);
  }

  async function eliminarCliente(id: string) {
    if (!confirm("¿Eliminar este cliente?")) return;
    await supabase.from("clientes").delete().eq("id", id);
    load();
  }

  async function verHistorial(c: Cliente) {
    setHistorialCliente(c);
    const { data } = await supabase
      .from("pedidos")
      .select("*")
      .eq("cliente_id", c.id)
      .order("created_at", { ascending: false });
    setHistorial((data as any) ?? []);
  }

  const clientesFiltrados = clientes.filter((c) =>
    c.nombre.toLowerCase().includes(busqueda.toLowerCase())
  );

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-char-900">Clientes</h1>
          <p className="text-char-900/60 text-sm">Base de clientes y su historial de compras</p>
        </div>
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          + Nuevo cliente
        </button>
      </div>

      <input
        className="input mb-4 max-w-sm"
        placeholder="Buscar por nombre..."
        value={busqueda}
        onChange={(e) => setBusqueda(e.target.value)}
      />

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 space-y-4">
          <h2 className="font-semibold text-char-900">{editId ? "Editar cliente" : "Nuevo cliente"}</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm font-medium text-char-900/80">Nombre</label>
              <input required className="input mt-1" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Teléfono</label>
              <input className="input mt-1" value={telefono} onChange={(e) => setTelefono(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-char-900/80">Dirección</label>
              <input className="input mt-1" value={direccion} onChange={(e) => setDireccion(e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-char-900/80">Observaciones</label>
              <textarea className="input mt-1" value={observaciones} onChange={(e) => setObservaciones(e.target.value)} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">{editId ? "Guardar cambios" : "Crear cliente"}</button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-char-900/50 border-b border-clay-100">
              <th className="py-2 pr-4">Nombre</th>
              <th className="py-2 pr-4">Teléfono</th>
              <th className="py-2 pr-4">Dirección</th>
              <th className="py-2 pr-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="py-6 text-center text-char-900/50">Cargando...</td></tr>}
            {!loading && clientesFiltrados.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-char-900/50">No se encontraron clientes.</td></tr>
            )}
            {clientesFiltrados.map((c) => (
              <tr key={c.id} className="border-b border-clay-50 last:border-0">
                <td className="py-3 pr-4 font-medium">{c.nombre}</td>
                <td className="py-3 pr-4 text-char-900/70">{c.telefono || "—"}</td>
                <td className="py-3 pr-4 text-char-900/70">{c.direccion || "—"}</td>
                <td className="py-3 pr-4 space-x-3">
                  <button onClick={() => verHistorial(c)} className="text-clay-600 font-medium">Historial</button>
                  <button onClick={() => editCliente(c)} className="text-clay-600 font-medium">Editar</button>
                  <button onClick={() => eliminarCliente(c.id)} className="text-red-500 font-medium">Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {historialCliente && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[80vh] overflow-y-auto p-6">
            <div className="flex justify-between items-center mb-4">
              <h3 className="font-semibold text-char-900">Historial de {historialCliente.nombre}</h3>
              <button onClick={() => setHistorialCliente(null)} className="text-char-900/50">✕</button>
            </div>
            {historial.length === 0 && <p className="text-sm text-char-900/50">Sin compras registradas.</p>}
            <div className="space-y-2">
              {historial.map((p) => (
                <div key={p.id} className="flex justify-between text-sm border-b border-clay-50 py-2">
                  <span>{new Date(p.created_at).toLocaleDateString("es-AR")} — {p.estado}</span>
                  <span className="font-medium">${Number(p.total).toLocaleString("es-AR")}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
