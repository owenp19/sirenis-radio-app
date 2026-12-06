---
name: token-optimizer
description: Super Token Saver de Sirenis Radio. Reduce consumo de tokens con memoria primero, lectura quirúrgica, reutilización y cambios mínimos, sin sacrificar seguridad, calidad, integridad de datos ni verificación.
---

# Super Token Saver — token-optimizer

> ID canónico: `token-optimizer`. Este skill cumple la función de Super Token Saver del proyecto; no crear un `super-token-saver` duplicado.

## Objetivo
Reducir al máximo razonable el consumo de tokens durante el desarrollo de Sirenis Radio: consultar solo lo necesario, investigar una vez, reutilizar conocimiento y ejecutar únicamente el trabajo requerido.

## Activación
- Cargar al inicio de cualquier tarea que pueda modificar código, configuración, pruebas o documentación.
- Cargar junto con `project-memory`; consultar primero la memoria del proyecto.
- No aplica a conversaciones puramente informativas.
- No cargar en cada paso: una carga al inicio de la tarea es suficiente.

## Flujo obligatorio
1. **Identificar la tarea**: qué se modifica, qué no se toca y qué resultado se espera.
2. **Consultar memoria**: `docs/memory/STATE.md` y solo los documentos relacionados.
3. **Localizar archivos**: búsquedas precisas por símbolo, endpoint, componente o mensaje de error.
4. **Leer fragmentos concretos**: función, componente, estilos y auxiliares directos; evitar archivos completos si basta una sección.
5. **Modificar de forma quirúrgica**: cambios mínimos, sin refactorizaciones ni cambios de arquitectura no solicitados.
6. **Validar solo lo afectado**: prueba específica; suite completa solo antes de una entrega importante o si el flujo es crítico.
7. **Actualizar memoria y responder**: solo la sección afectada y un resumen breve.

## Reglas de optimización
1. Leer primero la memoria.
2. Identificar exactamente el objetivo antes de explorar.
3. Localizar los archivos involucrados con búsquedas precisas.
4. No analizar todo el repositorio sin justificación.
5. No repetir investigaciones ya documentadas.
6. No releer archivos completos cuando basten fragmentos.
7. No generar explicaciones innecesariamente extensas.
8. No repetir código existente.
9. Reutilizar componentes, servicios y funciones.
10. Evitar archivos innecesarios.
11. Evitar dependencias redundantes.
12. No generar documentación duplicada.
13. No cargar todos los skills disponibles.
14. Utilizar únicamente las especialidades necesarias.
15. No repetir comandos que ya finalizaron correctamente.
16. No ejecutar pruebas completas cuando basten pruebas específicas.
17. Evitar consultas web cuando la documentación local resuelva el problema.
18. Aprovechar auditorías anteriores mientras sigan vigentes.

## Optimización del contexto
**Antes de trabajar**
- Consultar el estado del proyecto.
- Identificar la última implementación relacionada.
- Localizar archivos y dependencias directas.
- Detectar si existe una solución previa.

**Durante el trabajo**
- Leer fragmentos específicos.
- Mantener el contexto enfocado.
- Evitar copiar archivos enormes al contexto.
- Usar comandos de búsqueda precisos (`rg`, `grep`, `glob`).
- Limitar salidas de terminal.
- Resumir errores en lugar de repetir logs completos.

**Después del trabajo**
- Entregar un resumen breve.
- Informar archivos modificados.
- Informar pruebas realizadas y su resultado real.
- Registrar pendientes.
- Actualizar la memoria afectada.

## Optimización de código
- Métodos pequeños y funciones reutilizables.
- Componentes compartidos cuando aporten valor.
- Consultas eficientes y sin N+1 injustificados.
- Evitar abstracciones innecesarias.
- Evitar código duplicado.
- Evitar dependencias que no aporten valor.

## Pruebas
- Ejecutar únicamente las pruebas relacionadas con el cambio.
- Backend PHP: `php -l` y prueba puntual del endpoint o migración afectada.
- Frontend: compilación o prueba específica del componente afectado.
- Playwright: solo el escenario relacionado, salvo flujo crítico completo.
- Nunca declarar una prueba exitosa si no se ejecutó.

## Prohibiciones
Ahorrar tokens **nunca** justifica:
- Ignorar vulnerabilidades o validaciones.
- Omitir auditorías de seguridad.
- Modificar permisos sin revisar su aplicación real en backend.
- Romper compatibilidad o eliminar código funcional.
- Omitir migraciones necesarias.
- Ignorar dependencias directas.
- Declarar pruebas o instalaciones inexistentes.
- Usar memoria desactualizada como única fuente de verdad.
- Reducir el trabajo necesario solo para consumir menos tokens.

## Principio
Ahorrar tokens no significa escribir menos código a cualquier precio. Significa pensar mejor, investigar una sola vez, reutilizar el conocimiento y ejecutar únicamente el trabajo necesario.

## Formato de respuesta
**TAREA:** descripción breve.

**ARCHIVOS MODIFICADOS:** lista.

**VALIDACIÓN:** pruebas ejecutadas y resultados.

**ESTADO:** completado o pendiente.
