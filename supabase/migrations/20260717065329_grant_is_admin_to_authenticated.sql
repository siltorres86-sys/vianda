/*
# Ajuste de permisos EXECUTE en is_admin()

1. Resumen
   Postgres requiere EXECUTE en funciones SECURITY DEFINER incluso cuando
   se invocan desde políticas RLS. Por eso, revocar EXECUTE de `authenticated`
   rompía las políticas ("permission denied for function is_admin").

2. Cambios
   - Revocar EXECUTE de `public` y `anon` (cierra la exposición REST anónima,
     que es el riesgo real que marca el escáner).
   - Conceder EXECUTE a `authenticated` (necesario para que las políticas
     RLS de los usuarios logueados puedan invocar la función).
   - La función `is_admin()` solo devuelve un booleano sobre el rol del
     propio `auth.uid()`: un usuario logueado que la llame vía REST solo
     averigua si *él mismo* es admin, no filtra info de otros usuarios.

3. Notas
   - Idempotente.
*/

revoke execute on function public.is_admin() from public;
revoke execute on function public.is_admin() from anon;
grant execute on function public.is_admin() to authenticated;
