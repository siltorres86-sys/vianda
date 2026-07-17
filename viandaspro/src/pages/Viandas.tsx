import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { Cliente, PlanVianda } from "../types";

export default function Viandas() {
  const [planes, setPlanes] = useState<PlanVianda[]>([]);
  const [clientes, setClientes] = useState<Cliente[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);

  const [clienteId, setClienteId] = useState("");
  const [diasTotales, setDiasTotales] = useState(20);
  const [precioPlan, setPrecioPlan] = useState(0);
  const [montoPagado, setMontoPagado] = useState(0);

  useEffect(() => {
    load();
  }, []);

  async function load() {
    setLoading(true);
    const [pRes, cRes] = await Promise.all([
      supabase.from("planes_viandas").select("*, clientes(nombre)").order("created_at", { ascending: false }),
      supabase.from("clientes").select("*").order("nombre"),
    ]);
    setPlanes((pRes.data as any) ?? []);
    setClientes(cRes.data ?? []);
    setLoading(false);
  }

  async function crearPlan(e: React.FormEvent) {
    e.preventDefault();
    if (!clienteId) return;
    await supabase.from("planes_viandas").insert({
      cliente_id: clienteId,
      dias_totales: diasTotales,
      precio_plan: precioPlan,
      monto_pagado: montoPagado,
    });
    setClienteId("");
    setDiasTotales(20);
    setPrecioPlan(0);
    setMontoPagado(0);
    setShowForm(false);
    load();
  }

  async function registrarConsumo(plan: PlanVianda) {
    if (plan.dias_consumidos >= plan.dias_totales) {
      alert("Este plan ya alcanzó el total de días.");
      return;
    }
    await supabase.from("plan_consumos").insert({ plan_id: plan.id });
    await supabase
      .from("planes_viandas")
      .update({ dias_consumidos: plan.dias_consumidos + 1 })
      .eq("id", plan.id);
    load();
  }

  async function registrarPago(plan: PlanVianda) {
    const monto = prompt("Monto del pago a registrar:", String(plan.precio_plan - plan.monto_pagado));
    if (!monto) return;
    const nuevoMonto = plan.monto_pagado + Number(monto);
    await supabase.from("planes_viandas").update({ monto_pagado: nuevoMonto }).eq("id", plan.id);
    load();
  }

  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
        <div>
          <h1 className="font-display text-2xl font-semibold text-char-900">Viandas mensuales</h1>
          <p className="text-char-900/60 text-sm">Clientes abonados, días consumidos y pagos</p>
        </div>
        <button className="btn-primary" onClick={() => setShowForm(!showForm)}>
          + Nuevo plan
        </button>
      </div>

      {showForm && (
        <form onSubmit={crearPlan} className="card mb-6 space-y-4">
          <div className="grid sm:grid-cols-4 gap-4">
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-char-900/80">Cliente</label>
              <select required className="input mt-1" value={clienteId} onChange={(e) => setClienteId(e.target.value)}>
                <option value="">Seleccionar...</option>
                {clientes.map((c) => <option key={c.id} value={c.id}>{c.nombre}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Días del plan</label>
              <input type="number" className="input mt-1" value={diasTotales} onChange={(e) => setDiasTotales(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Precio total</label>
              <input type="number" className="input mt-1" value={precioPlan} onChange={(e) => setPrecioPlan(Number(e.target.value))} />
            </div>
            <div>
              <label className="text-sm font-medium text-char-900/80">Pagado hasta ahora</label>
              <input type="number" className="input mt-1" value={montoPagado} onChange={(e) => setMontoPagado(Number(e.target.value))} />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => setShowForm(false)} className="btn-secondary">Cancelar</button>
            <button type="submit" className="btn-primary">Crear plan</button>
          </div>
        </form>
      )}

      {loading && <p className="text-char-900/50">Cargando...</p>}

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {planes.map((plan) => {
          const restantes = plan.dias_totales - plan.dias_consumidos;
          const porTerminar = restantes <= 3 && restantes > 0;
          const terminado = restantes <= 0;
          const saldoPendiente = plan.precio_plan - plan.monto_pagado;

          return (
            <div key={plan.id} className="card">
              <div className="flex justify-between items-start mb-2">
                <h3 className="font-semibold text-char-900">{plan.clientes?.nombre}</h3>
                {terminado && <span className="badge bg-red-100 text-red-700">Finalizado</span>}
                {porTerminar && <span className="badge bg-amber-100 text-amber-800">Por finalizar</span>}
                {!terminado && !porTerminar && <span className="badge bg-green-100 text-green-700">Activo</span>}
              </div>

              <div className="mb-3">
                <div className="flex justify-between text-sm text-char-900/60 mb-1">
                  <span>Días consumidos</span>
                  <span>{plan.dias_consumidos} / {plan.dias_totales}</span>
                </div>
                <div className="w-full bg-clay-100 rounded-full h-2">
                  <div
                    className="bg-clay-500 h-2 rounded-full"
                    style={{ width: `${Math.min(100, (plan.dias_consumidos / plan.dias_totales) * 100)}%` }}
                  />
                </div>
              </div>

              <div className="text-sm space-y-1 mb-4">
                <div className="flex justify-between">
                  <span className="text-char-900/60">Total del plan</span>
                  <span>${plan.precio_plan.toLocaleString("es-AR")}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-char-900/60">Pagado</span>
                  <span>${plan.monto_pagado.toLocaleString("es-AR")}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span className={saldoPendiente > 0 ? "text-red-600" : "text-green-600"}>
                    {saldoPendiente > 0 ? "Pendiente de pago" : "Pagado completo"}
                  </span>
                  <span className={saldoPendiente > 0 ? "text-red-600" : "text-green-600"}>
                    ${saldoPendiente.toLocaleString("es-AR")}
                  </span>
                </div>
              </div>

              <div className="flex gap-2">
                <button onClick={() => registrarConsumo(plan)} className="btn-secondary text-sm flex-1">
                  + Registrar día
                </button>
                {saldoPendiente > 0 && (
                  <button onClick={() => registrarPago(plan)} className="btn-primary text-sm flex-1">
                    Registrar pago
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {!loading && planes.length === 0 && (
        <p className="text-char-900/50 text-center py-10">Todavía no hay planes de viandas cargados.</p>
      )}
    </div>
  );
}
