# Activación de ranking FV y Elite — 28/11/2026

**Estado: completada y verificada en ambas bases. Se conservaron las categorías de todos los jugadores.**

La activación se ejecutó a pedido del propietario después del [diagnóstico inicial](diagnostico-ranking-y-reinicio-fv-2026-11-28.md). Se utilizaron las funciones ya desplegadas; no se aplicaron migraciones, no se crearon categorías y no se acreditaron torneos pendientes.

## Destinos y horarios efectivos

| Organizador | Proyecto Supabase | Política activada | Inicio, Argentina (UTC−3) |
| --- | --- | --- | --- |
| Padel FV | `bfmaqrythlwbfjuqumom` | `FV_LEAGUE` | 28/11/2026 19:34:14 |
| TPE / Padel Elite | `lzowflvgnspjdbvdxliy` | `ELITE_AMERICAN` | 28/11/2026 19:34:37 |

Valores exactos de `started_at`: FV `2026-11-28T22:34:14.484235Z`; Elite `2026-11-28T22:34:37.135194Z`.

Las transacciones son independientes por base. Se ejecutó y verificó FV antes de activar Elite.

## Resultado del corte

| Control | FV | Elite |
| --- | ---: | ---: |
| Jugadores existentes | 3.311 | 2.749 |
| Jugadores reales / de prueba | 3.303 / 8 | 2.740 / 9 |
| Saldos anteriores distintos de cero | 2.921 | 2.533 |
| Saldos anteriores nulos | 1 | 0 |
| Jugadores con saldo cero después | **3.311** | **2.749** |
| Jugadores respaldados | **3.311** | **2.749** |
| Jugadores sin respaldo | **0** | **0** |
| Jugadores del respaldo que faltan en la base | **0** | **0** |
| Puntajes distintos de cero o nulos después | **0** | **0** |
| Categorías modificadas frente al respaldo | **0** | **0** |
| Filas de configuración de ranking | 1 | 1 |

Los jugadores que ya tenían cero también se incluyeron en el respaldo. Se reiniciaron los 8 jugadores de prueba de FV y los 9 de Elite, conservando sus categorías igual que para el resto.

El respaldo se conserva en **`tournament_points_private.ranking_before_reset` de cada base**, con ID de jugador, puntaje anterior y categoría anterior. No es necesario publicar ni exportar datos personales para verificar los conteos.

La transacción comprobó además que no cambiaran `category_revision` ni `is_categorized` de ningún jugador.

## Históricos conservados

Estos conteos fueron iguales antes y después de la activación:

| Tabla | FV | Elite |
| --- | ---: | ---: |
| `player_tournament_history` | 440 | 0 |
| `ranking_snapshots` | 549 | 44 |
| `match_points_couples` | 478 | 0 |
| `player_recategorizations` | 0 | 0 |
| `tournament_points_settlements` | 0 | 0 |

No se eliminaron ni se reinterpretaron resultados deportivos. Los cierres históricos pueden seguir mostrando sus puntajes anteriores; el saldo activo de inicio del ranking es cero.

## Operación ejecutada y controles

Se reforzaron los scripts [activar FV](../supabase/operations/activate-fv-ranking.sql) y [activar Elite](../supabase/operations/activate-elite-ranking.sql) antes de utilizarlos:

1. Límite de espera de bloqueo de 5 segundos y de sentencia de 30 segundos.
2. Bloqueo con el mismo orden que la función de activación y la acreditación de puntos.
3. Rechazo si el ranking ya está activado o el respaldo no está vacío.
4. Captura en memoria de ID, categoría, revisión y estado de categorización de todos los jugadores.
5. Activación de la política correcta y respaldo de todos los saldos por la función existente.
6. Comparación de las categorías y controles de saldo cero y respaldo completo **antes del `COMMIT`**. Cualquier incumplimiento aborta la transacción.

Comandos utilizados desde la raíz del repositorio:

```powershell
npx supabase db query --linked --project-ref bfmaqrythlwbfjuqumom --file supabase/operations/activate-fv-ranking.sql
npx supabase db query --linked --project-ref lzowflvgnspjdbvdxliy --file supabase/operations/activate-elite-ranking.sql
```

**La operación ya está realizada. No hay que volver a ejecutar esos comandos de activación.** Una segunda activación se rechaza para evitar borrar los puntos de la nueva etapa.

### Qué sucede al hacer `git push origin main`

El push **no vuelve a reiniciar los puntajes**. El workflow `.github/workflows/supabase-migrations.yml` se dispara cuando el push a `main` modifica ese workflow, `supabase/migrations/**` o `supabase/config.toml`. Su tarea es aplicar migraciones pendientes; las versiones ya registradas en cada base no se vuelven a ejecutar.

Los scripts de activación están en `supabase/operations/`, fuera de los archivos que ejecuta ese workflow, y tampoco son llamados por los comandos de build de la aplicación. La migración de ranking crea la función de activación, pero no la invoca para reiniciar datos. Además, tanto los scripts como la función rechazan una segunda activación si existe `ranking_settings`.

## Cómo repetir la verificación

Se agregó [verify-ranking-reset.sql](../supabase/operations/verify-ranking-reset.sql), que solo consulta datos. Puede ejecutarse desde la CLI o copiarse completo al SQL Editor del proyecto correspondiente.

En PowerShell:

```powershell
Set-Location -LiteralPath 'C:\Users\54116\Downloads\padel-fv'

npx supabase db query --linked --project-ref bfmaqrythlwbfjuqumom --file supabase/operations/verify-ranking-reset.sql

npx supabase db query --linked --project-ref lzowflvgnspjdbvdxliy --file supabase/operations/verify-ranking-reset.sql
```

Resultados comprobados inmediatamente después del corte:

- `settings_rows = 1`, con `policy = FV_LEAGUE` para FV y `ELITE_AMERICAN` para Elite.
- `players_total = zero_scores = players_backed_up`: 3.311 en FV y 2.749 en Elite.
- `invalid_scores = 0` y `changed_categories = 0`.
- `players_without_backup = 0` y `backup_players_missing = 0`.
- `previous_scores_reset`: 2.922 en FV, incluido el saldo nulo; 2.533 en Elite.

Las consultas posteriores al `COMMIT` se realizaron a las 19:34:24 en FV y 19:34:53 en Elite, hora de Argentina.

Con actividad deportiva posterior, es válido que aumenten los puntajes o que cambien categorías por decisiones o títulos. Los nuevos jugadores no existían al tomar el respaldo. Por eso los controles anteriores acreditan el estado **al momento del corte**, no una obligación de mantener el ranking siempre en cero.

## Verificación de los sitios y reglas activadas

Las páginas públicas de información respondieron HTTP 200 después del corte y mostraron que el ranking comenzó el **28/11/2026**, con cero puntos para todos:

- [FV: ranking y categorías](https://www.padelfv.com/info/categorias): +12 por victoria en Liga, derrota 0 y ascenso deportivo por campeonato según las condiciones existentes. El organizador puede rechazar o revertir el ascenso. Los puntos por sí solos no cambian la categoría.
- [Elite: ranking y categorías](https://www.tpepadel.com/info/categorias): +6 por victoria en Americano, derrota 0, títulos registrados y recategorización por decisión de la organización.

Esta revisión verificó la configuración remota, todos los saldos y categorías, y las páginas públicas de reglamento. No acreditó un torneo de producción para probar el primer cierre ni reprodujo el ranking completo con una sesión de organizador.

## Pendientes que el reinicio no altera

- FV conserva 49 Ligas y 1 Americano con puntos pendientes; Elite conserva 27 Americanos pendientes, según el inventario previo. No se procesaron en masa ni se cambiaron sus estados.
- Una Liga antigua de FV o un Americano antiguo de Elite que se acredite después del corte puede usar la nueva política: la fecha de inicio no los excluye automáticamente. Corresponde revisar esos torneos individualmente antes de acreditar.
- El catálogo de categorías de FV sigue sin `3ra` y `2da`; el destino `4ta → 3ra` no existe actualmente. El origen `9na` tampoco participa del ascenso automático implementado. No se alteraron categorías para resolver esas limitaciones.

## Validación local

Se ejecutó correctamente:

```text
node --import tsx scripts/test-fixed-ranking-local.mjs --fv
```

La prueba utiliza una base desechable y ejecuta **los dos scripts de activación**. Comprueba respaldo completo, conservación de categorías y reinicio de saldos nulos, negativos y cero; también ejecuta el script de verificación. Además pasa el recorrido de FV de ranking, ascensos, permisos, reapertura, reversión atómica, idempotencia y nueva acreditación.

Un intento previo de ejecutar el recorrido completo de ambos contenedores pasó FV, pero no pudo iniciar el de Elite porque su esquema local carece de una dependencia anterior (`long_substitution_private.points_context`). Por eso se validaron ambos scripts de activación sobre el esquema compartido actualizado del contenedor de FV. Esta limitación del contenedor local no afecta el resultado remoto: se comprobó previamente que ambas bases remotas tienen las migraciones requeridas y se verificaron por separado después de activarlas.

## Consulta del puntaje anterior desde la aplicación

Cambio preparado el 28/11/2026 para FV y Elite:

- En el directorio de jugadores del panel del organizador, el menú de tres puntitos agrega **Ver puntaje anterior**.
- El popup de edición y el popup de detalles del jugador en un torneo muestran **Puntaje anterior al reinicio**.
- Se presentan el puntaje guardado, la categoría de ese momento y la fecha del corte, aclarando que no se suman al ranking actual.
- Un cero se muestra como `0 pts`; un puntaje nulo como **Sin puntaje registrado**. Si el jugador no tiene fila en el respaldo, se indica que no hay puntaje anterior registrado.
- La consulta se hace al abrir la ventana, con estado de carga, mensaje de error y opción de reintentar. No se descargan todos los respaldos con el listado.

La [migración de lectura](../supabase/migrations/20261128224106_player_ranking_before_reset_read.sql) crea `get_player_ranking_before_reset`. Usa `SECURITY INVOKER`, solo puede invocarse con `service_role`, recibe el actor obtenido de la sesión en el servidor y verifica permisos de administrador, organizador activo, club propietario o gestión del torneo según el contexto. El esquema privado no se expone al navegador.

**Despliegue pendiente por el propietario/CI/CD en FV y Elite.** No se aplicó esta migración contra remotos. Esta migración solo habilita la lectura; no ejecuta nuevamente la activación, no modifica puntajes y no cambia categorías.

Validación del cambio:

- 23 pruebas de servidor, presentación y edición de jugadores aprobadas.
- TypeScript de los archivos modificados y sus dependencias: sin errores.
- Prueba de la migración y permisos en base local desechable: organizador activo, administrador y club propietario autorizados; jugador, miembro inactivo, club ajeno y torneo sin permiso rechazados; clientes anónimos/autenticados no pueden invocar directamente la función.
- Consulta de puntajes cero/nulos, jugador sin respaldo, categoría histórica después de una recategorización y ausencia de escrituras comprobadas en SQL.
- Navegador local con respuestas simuladas: acceso desde los tres puntitos, edición, popup del torneo, estados cero/nulo/sin respaldo y recuperación tras error. La revisión visual no consultó datos personales de producción.
