# Orden y filtros de jugadores del organizador

En `/panel` y `/panel-cpa`, la sección Jugadores permite combinar criterios por prioridad:

- Ranking por puntos, de mayor a menor o de menor a mayor.
- Nombre y apellido, de A a Z o de Z a A.
- Categoría, de 1ra a 9na o de 9na a 1ra.
- Cuenta vinculada, con cuenta primero o sin cuenta primero. Se determina por `players.user_id`.

Las flechas del diálogo permiten mover los criterios y se pueden agregar o quitar. El primer criterio tiene prioridad y los siguientes resuelven los empates. Los valores vacíos quedan al final; los empates completos se resuelven por nombre e ID para mantener páginas estables. La búsqueda conserva primero las coincidencias más precisas.

Los filtros de categoría, sexo y cuenta se aplican al directorio completo antes de calcular totales y paginar. La búsqueda por nombre/DNI, email o teléfono sigue disponible.

## Guardado y permisos

**Guardar configuración** conserva el orden y los tres filtros en `public.tenant_player_list_settings`, con una fila para `surface = 'panel'`. Se recuperan en la primera carga del servidor y en las búsquedas sin configuración temporal explícita. El texto de búsqueda y la página actual son temporales.

La configuración es compartida entre los organizadores de la base seleccionada. FV y Elite tienen bases independientes. Solo miembros activos `owner` o `admin` pueden guardar, con controles en la acción del servidor y RLS. Los demás miembros activos pueden leer y cambiar su vista temporalmente.

**Restablecer vista** vuelve a ranking descendente, nombre ascendente y todos los filtros abiertos; requiere guardar para conservar ese cambio.

## Publicación pendiente

El propietario debe desplegar por su CI/CD la migración `20261128224113_add_player_list_settings.sql` en FV y Elite y publicar la aplicación. No se aplicó ninguna migración remota durante la implementación.

Si la tabla todavía no existe, el directorio sigue funcionando con orden y filtros temporales, y muestra el guardado como no disponible. Otros errores de lectura se informan sin sustituir silenciosamente una configuración existente.

## Validación

- Pruebas Jest: prioridades, empates, nulos, categorías numéricas, paginación, filtros combinados, relevancia de búsqueda, esquema de entrada, recuperación de configuración y permisos de la acción.
- Migración ejecutada solamente en Supabase local. RLS comprobada con administrador, miembro, usuario sin membresía y rol anónimo; los datos de esa comprobación se revirtieron.
- Navegador local: agregar y mover un criterio, aplicar orden, filtrar por cuenta vinculada, guardar mediante Server Action y recargar recuperando la misma vista. Diseño móvil inspeccionado.
- TypeScript global: reporta errores fuera de los archivos de esta función; no se reportaron errores en los archivos de la implementación en la comprobación realizada.

```powershell
npx jest --runInBand --runTestsByPath lib/services/__tests__/player-list-settings.test.ts lib/services/__tests__/player-list-settings.service.test.ts lib/services/__tests__/player-search-service.test.ts app/actions/__tests__/player-list-settings.test.ts app/api/players/search/__tests__/route.test.ts
```
