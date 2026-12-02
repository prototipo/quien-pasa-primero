# ¿Quién pasa primero? — v0.5.0

Simulador educativo de prioridades de circulación en España, íntegramente en el navegador, sin cuentas, servidor de aplicación ni recopilación de datos. [Aplicación publicada](https://prototipo.github.io/quien-pasa-primero/).

**Proyecto educativo independiente.** No está avalado, homologado ni certificado por la DGT ni por ninguna otra entidad oficial. No sustituye la formación vial ni el Reglamento General de Circulación. No debe utilizarse mientras se conduce ni para tomar decisiones en tráfico real. Sus soluciones simplificadas pueden contener errores.

## Versión 0.5.0

Reorganización del código de v0.4, no ampliación de las normas. Se conservan los 59 ejercicios clásicos, las 22 categorías de generación aleatoria, la interfaz, el formato de los escenarios compartidos y la clave de estadísticas locales `cruces-v1`.

El motor se distribuye en módulos TypeScript independientes de la interfaz. Se conserva temporalmente el controlador DOM anterior; la migración a React, Vite, Vitest y Ajv queda pendiente. El compilador es TypeScript 5.8.3, fijado en `package.json`; el código del navegador no requiere bibliotecas externas. Los tipos del dominio y las funciones principales están comprobados, aunque aún se permite `any` implícito en código heredado y el controlador DOM tiene una excepción temporal de comprobación. El esquema JSON describe la estructura exportada; el validador existente conserva la autoridad sobre las combinaciones admitidas.

## Desarrollo

Requiere Node.js 22 o superior. Desde la raíz:

```powershell
npm install
npm run typecheck
npm test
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

En `Settings → Pages → Build and deployment → Source`, elegir **GitHub Actions** en lugar de la publicación directa desde la rama. El flujo `.github/workflows/pages.yml` ejecuta la comprobación de tipos, la compilación, las pruebas del motor y del navegador antes de publicar `dist/` desde `main`. No publica pull requests. Si alguna prueba falla, no se ejecuta el despliegue. La primera ejecución remota sigue pendiente de comprobar.

Después de extraer la distribución sobre el repositorio de v0.4, retirar los antiguos `index.html`, `engine.js`, `app.js`, `style.css`, `icon.svg`, `manifest.webmanifest`, `sw.js`, `test-engine.cjs`, `test-ui.py` y `build-standalone.py` de la raíz. Han sido reemplazados por sus equivalentes en los directorios nuevos. No borrar `.git`. Conservar el resto de archivos propios del repositorio. La URL pública no cambia. En caso de caché antigua, recargar la página tras el nuevo despliegue.

## Documentación

- [Arquitectura](docs/architecture.md)
- [Referencias normativas](docs/regulations.md) y [limitaciones del modelo](docs/limitations.md)
- [Plan de desarrollo](docs/roadmap.md)
- [Historial](CHANGELOG.md) y [documentación histórica de v0.4](docs/history-v0.4.md)
- [Resultados de verificación](docs/verification-v0.5.0.md)
