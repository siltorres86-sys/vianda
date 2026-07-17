import { useEffect, useState } from "react";
import { supabase } from "../lib/supabaseClient";
import type { AppRole, UsuarioConRol } from "../types";

export default function UsuariosPermisos() {
  const [usuarios, setUsuarios] = useState<UsuarioConRol[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    load();
  }, []);

  async function callFn(name: string, body?: any) {
    const { data: sessionData } = await supabase.auth.getSession();
    const token = sessionData.session?.access_token;
    const { data, error } = await supabase.functions.invoke(name, {
      body,
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
    });
    if (error) throw error;
    return data;
  }

  async function load() {
    setLoading(true);
    setError(null);
    try {
      const data = await callFn("list-users");
      setUsuarios(data.users ?? []);
    } catch (e: any) {
      setError(
        "No se pudo cargar la lista de usuarios. Verificá que las Edge Functions " +
          "'list-users' y 'update-role' estén desplegadas en tu proyecto de Supabase."
      );
    }
    setLoading(false);
  }

  async function setRole(userId: string, role: AppRole) {
    try {
      await callFn("update-role", { action: "set_role", target_user_id: userId, role });
      load();
    } catch (e: any) {
      alert("Error asignando rol: " + e.message);
    }
  }

  async function removeRole(userId: string, role: AppRole) {
    try {
      await callFn("update-role", { action: "remove_role", target_user_id: userId, role });
      load();
    } catch (e: any) {
      alert("Error quitando rol: " + e.message);
    }
  }

  async function deleteUser(userId: string, email: string | null) {
    if (!confirm(`¿Eliminar definitivamente al usuario ${email}?`)) return;
    try {
      await callFn("update-role", { action: "delete_user", target_user_id: userId });
      load();
    } catch (e: any) {
      alert("Error eliminando usuario: " + e.message);
    }
  }

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-display text-2xl font-semibold text-char-900">Usuarios y permisos</h1>
        <p className="text-char-900/60 text-sm">
          Los usuarios nuevos no tienen acceso hasta que les asignes un rol acá.
        </p>
      </div>

      {error && (
        <div className="card mb-4 border-red-200 bg-red-50 text-red-700 text-sm">{error}</div>
      )}

      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-char-900/50 border-b border-clay-100">
              <th className="py-2 pr-4">Email</th>
              <th className="py-2 pr-4">Roles</th>
              <th className="py-2 pr-4">Último acceso</th>
              <th className="py-2 pr-4">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {loading && <tr><td colSpan={4} className="py-6 text-center text-char-900/50">Cargando...</td></tr>}
            {!loading && usuarios.length === 0 && !error && (
              <tr><td colSpan={4} className="py-6 text-center text-char-900/50">No hay usuarios registrados.</td></tr>
            )}
            {usuarios.map((u) => (
              <tr key={u.id} className="border-b border-clay-50 last:border-0">
                <td className="py-3 pr-4 font-medium">{u.email}</td>
                <td className="py-3 pr-4">
                  {u.roles.length === 0 && <span className="badge bg-gray-100 text-gray-600">Sin rol (sin acceso)</span>}
                  {u.roles.includes("admin") && <span className="badge bg-clay-100 text-clay-700 mr-1">Admin</span>}
                  {u.roles.includes("staff") && <span className="badge bg-basil-500/10 text-basil-600 mr-1">Staff</span>}
                </td>
                <td className="py-3 pr-4 text-char-900/60">
                  {u.last_sign_in_at ? new Date(u.last_sign_in_at).toLocaleString("es-AR") : "Nunca ingresó"}
                </td>
                <td className="py-3 pr-4 space-x-2">
                  {!u.roles.includes("admin") && (
                    <button onClick={() => setRole(u.id, "admin")} className="text-clay-600 font-medium">Hacer admin</button>
                  )}
                  {!u.roles.includes("staff") && (
                    <button onClick={() => setRole(u.id, "staff")} className="text-clay-600 font-medium">Hacer staff</button>
                  )}
                  {u.roles.includes("admin") && (
                    <button onClick={() => removeRole(u.id, "admin")} className="text-amber-600 font-medium">Quitar admin</button>
                  )}
                  {u.roles.includes("staff") && (
                    <button onClick={() => removeRole(u.id, "staff")} className="text-amber-600 font-medium">Quitar staff</button>
                  )}
                  <button onClick={() => deleteUser(u.id, u.email)} className="text-red-500 font-medium">Eliminar</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
