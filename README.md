# ¿Quién pasa primero? — v0.6.0

Simulador educativo de prioridades de circulación en España, íntegramente en el navegador, sin cuentas, servidor de aplicación ni recopilación de datos. [Aplicación publicada](https://prototipo.github.io/quien-pasa-primero/).

**Proyecto educativo independiente.** No está avalado, homologado ni certificado por la DGT ni por ninguna otra entidad oficial. No sustituye la formación vial ni el Reglamento General de Circulación. No debe utilizarse mientras se conduce ni para tomar decisiones en tráfico real. Sus soluciones simplificadas pueden contener errores.

## Versión 0.6.0

Primera etapa del modelo general de carreteras: nodos y carriles dirigidos, conexiones entre carriles, trayectorias poligonales, controles propios de cada carril y participantes asociados a movimientos. El motor de cruces ordinarios de tres o cuatro accesos y de dos carriles rectos utiliza el nuevo modelo para detectar conflictos con el criterio de compatibilidad anterior. Se incluye un inspector desplegable de carriles y conexiones en la aplicación. Las glorietas, cruces oblicuos, pasos transversales, grupos de ciclistas y plantillas avanzadas continúan en el motor especializado anterior. No se modifican las reglas jurídicas, ni se afirma que cualquier red estructuralmente válida pueda resolverse.

Se conservan los 59 ejercicios clásicos, las 22 categorías de generación aleatoria, el formato de los escenarios compartidos y la clave de estadísticas locales `cruces-v1`. La API de redes es adicional y aún no reemplaza el JSON exportado por el editor. No se añaden dependencias de ejecución; TypeScript estricto y CI en Ubuntu 24.04 se mantienen. React, Vite, Vitest y Ajv siguen pendientes.

## Desarrollo

Requiere Node.js 22 o superior. Desde la raíz:

```powershell
npm install
npm run typecheck
npm test
npm run test:coverage
```

La compilación produce `dist/` (sitio estático) y `.build/standalone.html` (versión autónoma). Los archivos generados no se incluyen en Git. Para probar el sitio, puede ejecutarse `python -m http.server 8000 --directory dist` y abrir `http://localhost:8000`. También puede abrirse el HTML autónomo directamente.

Pruebas de navegador (requieren Python y Chromium):

```powershell
python -m pip install -r tests/requirements.txt
python -m playwright install chromium
npm run test:e2e
```

La prueba de navegador usa Chromium de Playwright o un Chromium del sistema; puede indicarse `CHROMIUM_PATH`. Se comprueba tanto la versión autónoma como la web compilada servida en una subruta, las estadísticas anteriores y la recarga sin conexión con el service worker. En GitHub Actions se instalan las dependencias del navegador.

## Migración y GitHub Pages

En `Settings → Pages → Build and deployment → Source`, elegir **GitHub Actions** en lugar de la publicación directa desde la rama. El flujo `.github/workflows/pages.yml` ejecuta la comprobación de tipos, la compilación, las pruebas del motor y del navegador antes de publicar `dist/` desde `main`. No publica pull requests. Si alguna prueba falla, no se ejecuta el despliegue. La corrección a Ubuntu 24.04 se conserva en ambos trabajos del flujo: Playwright 1.57.0 no pudo instalar Chromium con Ubuntu 26.04. El usuario confirmó la ejecución remota correcta tras esa corrección en v0.5.0. El despliegue de v0.6.0 queda por verificar.

Si ya se migró a v0.5.0 o v0.5.1, basta con extraer esta distribución en la raíz y conservar `.git`; no se retira ningún archivo. No hace falta modificar Settings → Pages nuevamente. En instalaciones anteriores a v0.5.0, seguir primero las instrucciones de migración de esa versión. La URL pública no cambia.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Referencias normativas](docs/regulations.md) y [limitaciones del modelo](docs/limitations.md)
- [Plan de desarrollo](docs/roadmap.md)
- [Historial](CHANGELOG.md) y [documentación histórica de v0.4](docs/history-v0.4.md)
- [Modelo de redes](docs/network-model.md)
- [Resultados de verificación](docs/verification-v0.6.0.md)
