# Ranking FV: implementación y diagnóstico previo al reinicio

Fecha: 28/11/2026. Proyecto consultado: **Padel FV, `bfmaqrythlwbfjuqumom`**.

> Actualización del 28/11/2026 a las 19:34 ART: **el reinicio y la activación se completaron en FV y Elite, conservando todas las categorías**. Consultar el [acta de ejecución y los comandos de verificación](activacion-ranking-fv-elite-2026-11-28.md). Los inventarios de este diagnóstico corresponden al estado previo al corte.

## Conclusión

La implementación de ranking está incorporada al código y sus migraciones están registradas en la base remota de FV. **En el inventario inicial el nuevo ranking aún no estaba activado y los puntajes anteriores no se habían reiniciado.** Posteriormente se ejecutó el mecanismo de activación y respaldo existente; los resultados de ambas bases están en el acta enlazada arriba.

La regla confirmada por el propietario en esta revisión es:

- Los puntos ordenan el ranking dentro de la categoría oficial. Alcanzar un puntaje no produce un ascenso ni un descenso.
- Los cambios de categoría por decisión del organizador siguen siendo manuales.
- **Se mantienen los ascensos automáticos por título de Liga**, con posibilidad de rechazarlos antes de acreditar o revertirlos después. Esta excepción deportiva está aprobada y no debe eliminarse por interpretar que todos los ascensos tienen que ser manuales.

La etapa inicial de diagnóstico fue de solo lectura, sin consultas a Elite. La ejecución posterior, solicitada por el propietario, reinició los puntajes y activó el ranking de FV y Elite, sin cambiar categorías, acreditar torneos ni ejecutar migraciones remotas.

## Documentación que ya existía

- [Plan de puntos y ascensos manuales del 27/10/2026](plan-puntajes-americanos-y-ascensos-manuales.md): diagnóstico y propuesta anterior. Conserva fórmulas ELO y problemas previos a la implementación; no describe por sí solo el resultado de noviembre.
- [Activación de FV](../supabase/operations/activate-fv-ranking.sql): operación preparada para el propietario, con respaldo y reinicio atómico.
- [Activación de Elite](../supabase/operations/activate-elite-ranking.sql): operación independiente para otro proyecto. No corresponde ejecutarla para FV.
- [Información pública de ranking y categorías](https://www.padelfv.com/info/categorias): la aplicación ya tenía una explicación del reglamento; al realizar el inventario inicial mostraba que estaba pendiente de activación.

No se encontró un documento de cierre que consolidara los cambios de ranking de noviembre. Este archivo cumple esa función y registra lo que falta para el inicio.

## Cambios incorporados

| Cambio | Implementación y efecto |
| --- | --- |
| Revisión conjunta de puntos y categorías | `248e73b`, 27/10/2026: revisión de cierre, decisiones manuales y acreditación atómica. El procesador histórico `processTournamentPoints` quedó bloqueado para impedir una acreditación por fuera de la revisión. |
| Ranking por categoría y puntajes fijos | `c2578b2`, 18/11/2026: políticas `FV_LEAGUE` y `ELITE_AMERICAN`, niveles de categoría, puntaje inicial cero, respaldo y activación independiente por base. |
| Eliminación de rangos de puntaje de categoría | Migración `20261118021103`: elimina `categories.lower_range` y `upper_range`; utiliza `level` e `initial_score`. La categoría oficial deja de deducirse del puntaje. |
| Ascensos de Liga y auditoría | Registro de categoría anterior/nueva, saldo, actor y torneo; página `/panel/ascensos` y reversión con motivo y control de cambios posteriores. |
| Revisión por resultado deportivo | `670c297`, 26/11/2026: agrupa jugadores por resultado/copa, muestra puntos y decisiones, y permite quitar individualmente el ascenso propuesto. |
| Reapertura de torneo | Migración `20261126124558` y su interfaz: revisión previa y reversión controlada de puntos, títulos y cambios de categoría cuando el cierre guardado permite restaurarlos. No todos los cierres históricos pueden reabrirse automáticamente. |

Los cambios de ranking de noviembre llegaron a `main` mediante los merges `c321e61` y `0dfee8a`, del 26/11/2026. La revisión local partió de `fc0bddf`, del 27/11/2026; ese hash identifica el código inspeccionado, no certifica el commit exacto desplegado en Vercel.

## Reglas efectivas después de activar FV

### Puntajes

La política `FV_LEAGUE` aplica la escala fija a los torneos de tipo **`LONG` / Liga**. Su activación no convierte todos los otros tipos de torneo a esa escala: un Americano de FV continúa por el cálculo anterior mientras no se cambie ese alcance en código.

| Concepto | Puntos por jugador |
| --- | ---: |
| Victoria efectivamente jugada | +12 |
| Derrota | 0 |
| Eliminación en 16vos | +30 |
| Eliminación en 8vos | +50 |
| Eliminación en cuartos | +100 |
| Eliminación en semifinal | +150 |
| Finalista | +200 |
| Campeón que permanece en su categoría | +300 |

Se suman las victorias y un único bono de instancia, tomando el mayor que corresponda. Los bonos de instancia son de la llave principal/Oro; las victorias jugadas en Plata también suman. Los BYEs y resultados administrativos no suman puntos por victoria.

### Categorías y ascensos

- El campeón de una Liga de categoría única puede ascender automáticamente un nivel si su categoría coincide con la del torneo, existe el destino y se cumplen las condiciones deportivas. El origen admitido por el algoritmo es de nivel 8 a nivel 4, con destino de nivel 7 a nivel 3.
- La final con suplencia, descalificación o resultado administrativo, las categorías combinadas y los torneos de prueba no habilitan esa promoción automática normal. Los casos que no cumplen las condiciones se señalan para revisión cuando corresponde.
- El ascenso viene propuesto al abrir la revisión. Confirmar sin cambiar esa decisión lo aplica; **no exige seleccionar manualmente el ascenso**.
- Cada integrante de la pareja puede conservar su categoría. Si se rechaza su ascenso antes de acreditar, conserva el saldo anterior, suma sus victorias y recibe +300 de campeón.
- Si asciende, empieza con **0 puntos en la nueva categoría**. El historial conserva los puntos de la categoría de origen; no se agrega el bono de +300 como si además hubiera permanecido en ella.
- Con ranking fijo, un cambio manual de categoría dentro de la revisión también deja el saldo activo en 0. La recategorización independiente del torneo igualmente reinicia el saldo cuando el ranking está activado.
- Un torneo acreditado tardíamente en una categoría anterior puede guardar sus puntos en el historial sin sumarlos al saldo de la categoría actual.
- La reversión de un ascenso de Liga exige permisos, motivo y que no exista otro cambio de categoría posterior. Restaura la categoría de origen y el saldo correspondiente, incluido el bono del título.

Referencias: `lib/services/points/config/fixed-ranking.ts`, `lib/services/points/services/points-review.engine.ts`, `lib/services/points/services/points-review-decisions.ts` y `supabase/migrations/20261117154016_category_ranking_and_league_promotions.sql`.

## Estado remoto verificado antes de la activación

Consultas de lectura realizadas el 28/11/2026; inventario principal a las **19:24 ART (UTC−3)**. Se usó la CLI con `--linked --project-ref bfmaqrythlwbfjuqumom`, sin utilizar un MCP genérico de Supabase. No se extrajeron nombres ni datos personales de jugadores.

| Indicador | Resultado |
| --- | ---: |
| Jugadores totales | 3.311 |
| Jugadores con `es_prueba = false` | 3.303 |
| Jugadores de prueba | 8 |
| Puntajes distintos de 0 | 2.921 |
| Puntajes iguales a 0 | 389 |
| Puntajes nulos | 1 |
| Jugadores reales con puntaje distinto de 0 | 2.913 |
| Puntaje mínimo / máximo | -54 / 2.400 |
| Filas en `ranking_settings` | 0 |
| Filas en `tournament_points_private.ranking_before_reset` | 0 |
| Liquidaciones en `tournament_points_settlements` | 0 |
| Ascensos registrados como `LEAGUE_PROMOTION`, excluyendo prueba | 0 |
| Ligas con puntos pendientes, excluyendo prueba | 49 |
| Americanos con puntos pendientes, excluyendo prueba | 1 |

Están registradas las migraciones `20261027145242`, `20261117154016`, `20261118021103` y `20261126124558`. Existen la tabla de configuración, la tabla privada de respaldo y la función de activación. Se inspeccionó también la definición remota de esa función y coincide con el procedimiento descrito más abajo.

La página pública `/info/categorias` respondió HTTP 200 y mostró: «El nuevo reglamento está pendiente de activación». Esto coincide con la ausencia de configuración en la base.

Los históricos existentes no están vacíos: hay 440 filas en `player_tournament_history`, 549 en `ranking_snapshots` y 478 en `match_points_couples`. El reinicio preparado **no elimina ni recalcula esos registros**.

## Qué hace exactamente el reinicio preparado

Archivo: [supabase/operations/activate-fv-ranking.sql](../supabase/operations/activate-fv-ranking.sql).

La operación llama a `tournament_points_private.activate_ranking('FV_LEAGUE')` dentro de una transacción. La función:

1. Impide dos activaciones concurrentes y rechaza una segunda activación si ya hay una fila en `ranking_settings`.
2. Bloquea escrituras concurrentes sobre jugadores mientras realiza el corte.
3. Copia **todos los jugadores existentes**, con ID, puntaje y categoría, a `tournament_points_private.ranking_before_reset`.
4. Guarda la política `FV_LEAGUE` y la fecha efectiva de inicio en `ranking_settings`.
5. Deja `players.score = 0` para todo puntaje distinto de cero, incluidos los nulos. Los que ya están en cero también quedan en el respaldo.

No cambia categorías, inscripciones, resultados ni estados de torneo. El alcance incluye los 8 jugadores de prueba: el script no filtra por `es_prueba`. Con el inventario actual, respaldaría 3.311 jugadores y cambiaría 2.922 saldos; estos conteos deben repetirse al ejecutar porque puede haber actividad posterior.

La fecha de inicio también delimita el nuevo cálculo de puntos semanales. Los nuevos jugadores y las inicializaciones de categoría posteriores comienzan con cero.

La función no está concedida a `anon`, `authenticated` ni `service_role`; la activación es una operación del propietario de la base, no un botón del cliente.

## Puntos que deben quedar explícitos antes del corte

### Torneos anteriores pendientes de acreditar

Hay **49 Ligas y 1 Americano** cerrados con puntos pendientes. Las Ligas incluyen fechas de cierre desde el 01/12/2025 hasta el 28/11/2026; el Americano pendiente cerró el 11/10/2026. Ninguno de esos 50 torneos tiene filas en `player_tournament_history` al momento de esta revisión.

Activar el ranking no los acredita ni los descarta. El motor selecciona la escala por política y tipo de torneo; **no excluye una Liga por haberse disputado antes de `started_at`**. Si el organizador acredita una de esas Ligas después del corte, utilizará la escala fija nueva. Debe registrarse el criterio deportivo para esos pendientes antes de procesarlos; no asumir que el reset también los deja fuera del ranking.

### Categorías disponibles para ascender

Las categorías remotas de FV son `1ra`, `4ta`, `5ta`, `6ta`, `7ma`, `8va` y `9na`, todas con `initial_score = 0`. **No existen `3ra` ni `2da` en el catálogo actual.**

Por lo tanto, hoy el algoritmo tiene destinos para `8va → 7ma`, `7ma → 6ta`, `6ta → 5ta` y `5ta → 4ta`. Un campeón de `4ta` no puede recibir el ascenso automático esperado a `3ra`: queda para revisión y recibe el bono si permanece en su categoría. `9na → 8va` tampoco está dentro del rango automático implementado.

Esto no impide poner los saldos en cero, pero limita el reglamento de ascensos que puede cumplirse con el catálogo actual. No se crearon categorías ni se modificaron esas reglas durante este diagnóstico.

### Cierres históricos y trazabilidad

El respaldo del reset conserva los saldos y categorías anteriores, mientras que los históricos deportivos permanecen guardados. Las pantallas de cierres viejos pueden seguir mostrando los puntajes históricos; eso no implica que el saldo activo no se haya reiniciado.

La reapertura automática de acreditaciones exige un cierre persistido del ranking actual y controles de movimientos posteriores. No debe presentarse como un mecanismo universal para deshacer cierres anteriores al corte, ni como una restauración global del ranking después de nueva actividad.

## Procedimiento utilizado para completar la activación

1. Mantener este documento como registro de reglas e inventario previo. Registrar el criterio para las Ligas antiguas pendientes y el alcance real de los ascensos según el catálogo.
2. Repetir los conteos inmediatamente antes del corte y confirmar que `ranking_settings` y el respaldo siguen vacíos.
3. El propietario ejecuta **el script de activación de FV** en `bfmaqrythlwbfjuqumom`, en un momento sin acreditaciones en curso. Las migraciones ya figuran desplegadas: esta activación es una operación posterior y distinta. Las migraciones futuras siguen bajo el CI/CD y control del propietario según `AGENTS.md`.
4. Verificar que existe una sola configuración con `policy = FV_LEAGUE` y registrar `started_at`; comprobar que el respaldo tiene todos los jugadores previos y que no quedan saldos distintos de cero ni nulos al terminar el corte.
5. Comparar las categorías con el respaldo y confirmar que no cambiaron. Verificar también que los históricos conservan sus filas.
6. Revisar `/ranking` y `/info/categorias` para confirmar el inicio del reglamento y los saldos visibles. La validación deportiva del primer cierre debe usar un torneo real revisado por el organizador, sin acreditar pendientes en masa.
7. Registrar la fecha efectiva, los conteos antes/después y el resultado de la verificación. **Completado:** ver el [acta de activación](activacion-ranking-fv-elite-2026-11-28.md).

## Validación de esta revisión

Se ejecutaron las suites existentes:

```text
npm test -- --runInBand --runTestsByPath lib/services/points/__tests__/fixed-ranking.test.ts lib/services/points/__tests__/points-review.engine.test.ts lib/services/points/__tests__/points-review-results.test.ts app/api/tournaments/__tests__/points-review-route.test.ts app/api/tournaments/__tests__/tournament-reopen-route.test.ts
```

Resultado: **5 suites y 60 pruebas aprobadas**. Cubren escala fija, ascenso por campeonato, rechazo individual del ascenso y bono de campeón, decisiones manuales, revisión/acreditación y rutas de reapertura. Son pruebas de motor y rutas; no sustituyen una activación real ni una prueba completa con sesión del organizador.

Jest informó una colisión de nombre de paquete con `.local/mcp-main-typecheck-baseline/package.json`; no impidió que las cinco suites terminaran correctamente. No se modificó esa carpeta como parte de este trabajo.

## Registro de ejecución

- 28/11/2026, etapa inicial: diagnóstico y documentación completados, sin ejecutar el reinicio.
- 28/11/2026, 19:34 ART: **activación y reinicio completados en FV y Elite; cero categorías modificadas en ambas bases**. [Resultados y verificación](activacion-ranking-fv-elite-2026-11-28.md).
