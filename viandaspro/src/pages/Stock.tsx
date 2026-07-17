import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Ingrediente, Producto } from "../types";

export default function Stock() {
  const [tab, setTab] = useState<"ingredientes" | "productos">("productos");

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-char-900">Stock</h1>
        <p className="text-char-900/60 text-sm">Materia prima y comidas preparadas</p>
      </div>

      <div className="flex gap-2 mb-6">
        <button
          onClick={() => setTab("productos")}
          className={`badge ${tab === "productos" ? "bg-char-900 text-white" : "bg-white border border-clay-100 text-char-900/70"}`}
        >
          🍱 Comidas preparadas
        </button>
        <button
          onClick={() => setTab("ingredientes")}
          className={`badge ${tab === "ingredientes" ? "bg-char-900 text-white" : "bg-white border border-clay-100 text-char-900/70"}`}
        >
          🥕 Ingredientes
        </button>
      </div>

      {tab === "productos" ? <StockProductos /> : <StockIngredientes />}
    </div>
  );
}

// ---------------- COMIDAS PREPARADAS ----------------
function StockProductos() {
  const [productos, setProductos] = useState<Producto[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [categoria, setCategoria] = useState("Viandas");
  const [precio, setPrecio] = useState(0);
  const [stockActual, setStockActual] = useState(0);
  const [stockMinimo, setStockMinimo] = useState(0);
  const [unidad, setUnidad] = useState("unidad");

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("productos").select("*").order("nombre");
    setProductos(data ?? []);
    setLoading(false);
  }

  function resetForm() {
    setEditId(null);
    setNombre(""); setCategoria("Viandas"); setPrecio(0);
    setStockActual(0); setStockMinimo(0); setUnidad("unidad");
    setShowForm(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { nombre, categoria, precio, stock_actual: stockActual, stock_minimo: stockMinimo, unidad };
    if (editId) {
      await supabase.from("productos").update(payload).eq("id", editId);
    } else {
      await supabase.from("productos").insert(payload);
    }
    resetForm();
    load();
  }

  function editProducto(p: Producto) {
    setEditId(p.id);
    setNombre(p.nombre); setCategoria(p.categoria); setPrecio(p.precio);
    setStockActual(p.stock_actual); setStockMinimo(p.stock_minimo); setUnidad(p.unidad);
    setShowForm(true);
  }

  async function ajustarStock(p: Producto, delta: number) {
    const nuevo = Math.max(0, p.stock_actual + delta);
    await supabase.from("productos").update({ stock_actual: nuevo }).eq("id", p.id);
    load();
  }

  async function eliminarProducto(id: string) {
    if (!confirm("¿Eliminar este producto?")) return;
    await supabase.from("productos").delete().eq("id", id);
    load();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          + Cargar comida preparada
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 space-y-4">
          <h2 className="font-semibold text-char-900">{editId ? "Editar producto" : "Nueva comida preparada"}</h2>
          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-char-900/80">Nombre</label>
              <input required className="input mt-1" value={nombre} onChange={(e) => setNombre(e.target.value)} placeholder="Ej: Vianda pollo con puré" />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Categoría</label>
              <input className="input mt-1" value={categoria} onChange={(e) => setCategoria(e.target.value)} placeholder="Viandas, Platos, Tartas..." />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Precio</label>
              <input type="number" className="input mt-1" value={precio} onChange={(e) => setPrecio(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Stock actual</label>
              <input type="number" className="input mt-1" value={stockActual} onChange={(e) => setStockActual(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Stock mínimo (alerta)</label>
              <input type="number" className="input mt-1" value={stockMinimo} onChange={(e) => setStockMinimo(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Unidad</label>
              <select className="input mt-1" value={unidad} onChange={(e) => setUnidad(e.target.value)}>
                <option value="unidad">unidad</option>
                <option value="porcion">porción</option>
                <option value="kg">kg</option>
              </select>
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">{editId ? "Guardar cambios" : "Cargar producto"}</button>
          </div>
        </form>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {loading && <p className="text-char-900/50">Cargando...</p>}
        {!loading && productos.length === 0 && (
          <p className="text-char-900/50">Todavía no cargaste comidas preparadas.</p>
        )}
        {productos.map((p) => {
          const bajo = p.stock_actual <= p.stock_minimo;
          return (
            <div key={p.id} className="card">
              <div className="flex justify-between items-start mb-1">
                <div>
                  <h3 className="font-semibold text-char-900">{p.nombre}</h3>
                  <p className="text-xs text-char-900/50">{p.categoria}</p>
                </div>
                {bajo && <span className="badge bg-red-100 text-red-700">Stock bajo</span>}
              </div>
              <p className="text-sm text-char-900/60 mb-3">${p.precio.toLocaleString("es-AR")} / {p.unidad}</p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <button onClick={() => ajustarStock(p, -1)} className="w-8 h-8 rounded-full bg-clay-100 hover:bg-clay-300 font-bold">−</button>
                  <span className="font-semibold w-10 text-center">{p.stock_actual}</span>
                  <button onClick={() => ajustarStock(p, 1)} className="w-8 h-8 rounded-full bg-clay-100 hover:bg-clay-300 font-bold">+</button>
                </div>
                <div className="space-x-3 text-sm">
                  <button onClick={() => editProducto(p)} className="text-clay-600 font-medium">Editar</button>
                  <button onClick={() => eliminarProducto(p.id)} className="text-red-500 font-medium">Eliminar</button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ---------------- INGREDIENTES ----------------
function StockIngredientes() {
  const [ingredientes, setIngredientes] = useState<Ingrediente[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editId, setEditId] = useState<string | null>(null);

  const [nombre, setNombre] = useState("");
  const [cantidad, setCantidad] = useState(0);
  const [unidad, setUnidad] = useState("kg");
  const [stockMinimo, setStockMinimo] = useState(0);

  useEffect(() => { load(); }, []);

  async function load() {
    setLoading(true);
    const { data } = await supabase.from("ingredientes").select("*").order("nombre");
    setIngredientes(data ?? []);
    setLoading(false);
  }

  function resetForm() {
    setEditId(null); setNombre(""); setCantidad(0); setUnidad("kg"); setStockMinimo(0);
    setShowForm(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payload = { nombre, cantidad_disponible: cantidad, unidad, stock_minimo: stockMinimo };
    if (editId) {
      await supabase.from("ingredientes").update(payload).eq("id", editId);
    } else {
      await supabase.from("ingredientes").insert(payload);
    }
    resetForm();
    load();
  }

  function editIngrediente(i: Ingrediente) {
    setEditId(i.id);
    setNombre(i.nombre); setCantidad(i.cantidad_disponible); setUnidad(i.unidad); setStockMinimo(i.stock_minimo);
    setShowForm(true);
  }

  async function eliminarIngrediente(id: string) {
    if (!confirm("¿Eliminar este ingrediente?")) return;
    await supabase.from("ingredientes").delete().eq("id", id);
    load();
  }

  return (
    <div>
      <div className="flex justify-end mb-4">
        <button className="btn-primary" onClick={() => { resetForm(); setShowForm(true); }}>
          + Nuevo ingrediente
        </button>
      </div>

      {showForm && (
        <form onSubmit={handleSubmit} className="card mb-6 space-y-4">
          <h2 className="font-semibold text-char-900">{editId ? "Editar ingrediente" : "Nuevo ingrediente"}</h2>
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-char-900/80">Nombre</label>
              <input required className="input mt-1" value={nombre} onChange={(e) => setNombre(e.target.value)} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Cantidad disponible</label>
              <input type="number" className="input mt-1" value={cantidad} onChange={(e) => setCantidad(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Unidad</label>
              <select className="input mt-1" value={unidad} onChange={(e) => setUnidad(e.target.value)}>
                <option value="kg">kg</option>
                <option value="litro">litro</option>
                <option value="unidad">unidad</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Stock mínimo (alerta)</label>
              <input type="number" className="input mt-1" value={stockMinimo} onChange={(e) => setStockMinimo(Number(e.target.value))} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={resetForm} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">{editId ? "Guardar cambios" : "Crear ingrediente"}</button>
          </div>
        </form>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-char-900/50 border-b border-clay-100">
              <th className="py-2 pr-4">Ingrediente</th>
              <th className="py-2 pr-4">Disponible</th>
              <th className="py-2 pr-4">Estado</th>
              <th className="py-2 pr-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="py-6 text-center text-char-900/50">Cargando...</td></tr>}
            {!loading && ingredientes.length === 0 && (
              <tr><td colSpan={4} className="py-6 text-center text-char-900/50">Sin ingredientes cargados.</td></tr>
            )}
            {ingredientes.map((i) => {
              const bajo = i.cantidad_disponible <= i.stock_minimo;
              return (
                <tr key={i.id} className="border-b border-clay-50 last:border-0">
                  <td className="py-3 pr-4 font-medium">{i.nombre}</td>
                  <td className="py-3 pr-4">{i.cantidad_disponible} {i.unidad}</td>
                  <td className="py-3 pr-4">
                    {bajo ? <span className="badge bg-red-100 text-red-700">Stock bajo</span> : <span className="badge bg-green-100 text-green-700">OK</span>}
                  </td>
                  <td className="py-3 pr-4 space-x-3">
                    <button onClick={() => editIngrediente(i)} className="text-clay-600 font-medium">Editar</button>
                    <button onClick={() => eliminarIngrediente(i.id)} className="text-red-500 font-medium">Eliminar</button>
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
