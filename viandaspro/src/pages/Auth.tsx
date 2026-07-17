import { useState } from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "../contexts/AuthContext";

export default function Auth() {
  const { session, signIn, hasAccess, loading } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && session && hasAccess) {
    return <Navigate to="/" replace />;
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    const { error } = await signIn(email, password);
    if (error) setError(error);
    setSubmitting(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-clay-50 px-4">
      <div className="w-full max-w-sm">
        <div className="text-center mb-8">
          <div className="text-4xl mb-2">🍲</div>
          <h1 className="font-display text-2xl font-semibold text-char-900">ViandasPro</h1>
          <p className="text-sm text-char-900/60 mt-1">Gestión para rotiserías y viandas</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4">
          <div>
            <label className="text-sm font-medium text-char-900/80">Email</label>
            <input
              type="email"
              required
              className="input mt-1"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="tu@email.com"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-char-900/80">Contraseña</label>
            <input
              type="password"
              required
              className="input mt-1"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
            />
          </div>

          {error && (
            <p className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {session && !hasAccess && (
            <p className="text-sm text-clay-700 bg-clay-100 border border-clay-300 rounded-lg px-3 py-2">
              Tu cuenta todavía no tiene un rol asignado. Pedile a un administrador que te dé
              acceso desde "Usuarios y permisos".
            </p>
          )}

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            {submitting ? "Ingresando..." : "Ingresar"}
          </button>
        </form>

        <p className="text-xs text-center text-char-900/50 mt-6">
          Los nuevos usuarios no tienen acceso hasta que un administrador les asigne un rol.
        </p>
      </div>
    </div>
  );
}
