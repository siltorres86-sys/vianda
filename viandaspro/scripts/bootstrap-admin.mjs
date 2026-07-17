// scripts/bootstrap-admin.mjs
//
// Crea (una sola vez) el primer usuario administrador de ViandasPro.
// Se corre LOCAL, desde tu computadora, con Node — nunca en el navegador —
// porque necesita la Service Role Key, que da acceso total a la base de datos.
//
// Uso:
//   1) npm install @supabase/supabase-js
//   2) SUPABASE_URL=https://xxxx.supabase.co \
//      SUPABASE_SERVICE_ROLE_KEY=eyJ... \
//      ADMIN_EMAIL=torresbau2@gmail.com \
//      ADMIN_PASSWORD='Maximina13!' \
//      node scripts/bootstrap-admin.mjs
//
// La Service Role Key la sacás de: Supabase Dashboard > Project Settings > API.
// IMPORTANTE: cambiá la contraseña del admin desde la app después del primer login,
// y no dejes este comando guardado en tu historial de shell con la contraseña real.

import { createClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
const email = process.env.ADMIN_EMAIL;
const password = process.env.ADMIN_PASSWORD;

if (!url || !serviceKey || !email || !password) {
  console.error("Faltan variables de entorno. Revisá el comentario al inicio del archivo.");
  process.exit(1);
}

const supabase = createClient(url, serviceKey);

async function main() {
  // 1. Crear el usuario (si ya existe, seguimos igual)
  let userId;
  const { data: created, error: createErr } = await supabase.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });

  if (createErr) {
    if (createErr.message?.toLowerCase().includes("already registered")) {
      const { data: list } = await supabase.auth.admin.listUsers();
      const existing = list.users.find((u) => u.email === email);
      if (!existing) {
        console.error("El usuario ya existe pero no se pudo encontrar:", createErr);
        process.exit(1);
      }
      userId = existing.id;
      console.log("El usuario ya existía, se usa su ID:", userId);
    } else {
      console.error("Error creando usuario:", createErr);
      process.exit(1);
    }
  } else {
    userId = created.user.id;
    console.log("Usuario creado:", email, userId);
  }

  // 2. Asignarle rol admin (idempotente)
  const { error: roleErr } = await supabase
    .from("user_roles")
    .upsert({ user_id: userId, role: "admin" }, { onConflict: "user_id,role" });

  if (roleErr) {
    console.error("Error asignando rol admin:", roleErr);
    process.exit(1);
  }

  console.log("Listo. El usuario", email, "ahora es admin de ViandasPro.");
}

main();
