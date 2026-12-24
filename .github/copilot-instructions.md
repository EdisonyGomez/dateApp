# Instrucciones de pruebas y revisión

## Alcance obligatorio

- Aplica estas reglas a todos los cambios de código y a cualquier Pull Request que
  recibas o prepares.
- Antes de aprobar o marcar como listo un PR, comprueba que contiene pruebas
  suficientes para cubrir el cambio. Si el PR no tiene pruebas, añade las pruebas
  necesarias antes de aprobarlo.
- No apruebes ni des por terminado un cambio sin evidencia de ejecución de las
  pruebas correspondientes.

## Práctica TDD

- Sigue TDD en cada cambio:
  1. Escribe primero una prueba que describa el comportamiento esperado.
  2. Ejecuta la prueba y confirma que falla por el motivo correcto.
  3. Implementa el cambio mínimo necesario.
  4. Ejecuta de nuevo las pruebas hasta que pasen.
- Mantén los casos pequeños y centrados en el comportamiento observable.
- Añade también casos para límites, errores y regresiones relevantes.

## Pruebas E2E

- Escribe las pruebas de extremo a extremo en `e2e/*.test.ts`.
- Usa exclusivamente `bun:test`:

  ```ts
  import { describe, expect, test } from "bun:test";
  ```

- No añadas bibliotecas, paquetes ni dependencias nuevas para escribir o ejecutar
  las pruebas. Reutiliza las herramientas y APIs ya disponibles en el proyecto.
- Nombra las suites y los casos de prueba en español, describiendo claramente
  el comportamiento o escenario que se verifica. Prefiere nombres como
  `test("muestra un mensaje cuando el usuario no puede iniciar sesión", ...)`.
- Cada archivo de prueba debe tener un propósito concreto y evitar detalles de
  implementación irrelevantes.

## Validación final

- Antes de terminar cada tarea, ejecuta:

  ```sh
  bun test e2e/
  ```

- Corrige cualquier fallo relacionado con el cambio.
- Si no existen pruebas E2E o la carpeta `e2e/` aún no está creada, informa de
  la limitación con precisión; no agregues dependencias ni cambies el framework
  de pruebas para resolverlo.
