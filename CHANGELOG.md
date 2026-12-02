# Historial de cambios

## 0.5.0

- Motor reorganizado en módulos TypeScript, API compatible con v0.4.
- Interfaz SVG y almacenamiento separados del motor; controlador DOM conservado durante la transición.
- Compilación estática y HTML autónomo con el mismo código; caché versionada mediante la huella de la compilación.
- Regresión exacta frente a v0.4, esquema JSON documentado, prueba de recursos y service worker simulado, flujo de GitHub Actions que condiciona la publicación a la ejecución de las pruebas.
- Sin cambios en las reglas de circulación ni en los 59 ejercicios clásicos.
- Pendientes: migración de interfaz a React y de herramientas a Vite, Vitest y Ajv; verificación real de la PWA y del primer despliegue remoto.

## 0.4 y anteriores

Véase [historial de la versión 0.4](docs/history-v0.4.md), que incluye los cambios de las versiones 0.2–0.4.
