/*
# Revoke EXECUTE on has_role / has_any_role helper functions

1. Resumen
   Las funciones helper `public.has_role(_role)` y `public.has_any_role()`
   fueron creadas como SECURITY DEFINER (necesario para que las políticas
   RLS puedan consultar `public.user_roles` sin que el usuario tenga SELECT
   directo sobre esa tabla). Por defecto, Postgres otorga EXECUTE a PUBLIC
   (que incluye a los roles `anon` y `authenticated`), lo que permite a
   cualquier cliente llamarlas vía `/rest/v1/rpc/...` y averiguar si un
   usuario tiene o no un rol determinado. Eso es una fuga de información.

2. Cambios
   - `REVOKE EXECUTE ON FUNCTION public.has_role(public.app_role) FROM PUBLIC, anon, authenticated;`
   - `REVOKE EXECUTE ON FUNCTION public.has_any_role() FROM PUBLIC, anon, authenticated;`
   - Las políticas RLS siguen funcionando porque se evalúan con el rol
     interno de Postgres (no via la API REST), y SECURITY DEFINER ya
     eleva el contexto de ejecución al dueño de la función.

3. Notas
   - No se cambia la lógica de las funciones ni las políticas.
   - Migración idempotente: segura de re-ejecutar.
*/

revoke execute on function public.has_role(public.app_role) from public;
revoke execute on function public.has_role(public.app_role) from anon;
revoke execute on function public.has_role(public.app_role) from authenticated;

revoke execute on function public.has_any_role() from public;
revoke execute on function public.has_any_role() from anon;
revoke execute on function public.has_any_role() from authenticated;
