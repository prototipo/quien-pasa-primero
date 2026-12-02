# ¿Quién pasa primero? — v0.7.0

Simulador educativo de prioridades de circulación en España, íntegramente en el navegador, sin cuentas, servidor de aplicación ni recopilación de datos. [Aplicación publicada](https://prototipo.github.io/quien-pasa-primero/).

**Proyecto educativo independiente.** No está avalado, homologado ni certificado por la DGT ni por ninguna otra entidad oficial. No sustituye la formación vial ni el Reglamento General de Circulación. No debe utilizarse mientras se conduce ni para tomar decisiones en tráfico real. Sus soluciones simplificadas pueden contener errores.

## Versión 0.7.0

El botón **Editor de redes (nuevo)** abre un editor adicional que no sustituye a los modos clásicos. Permite cruces ortogonales de tres o cuatro accesos y uno o dos carriles por sentido (mismo número en cada acceso), además de glorietas de un carril con tres a seis accesos distribuidos uniformemente. Se pueden elegir las señales, semáforos y movimientos admitidos por cada carril de un cruce, hasta seis coches y sus movimientos locales. El grafo se muestra opcionalmente sobre la calzada. Los once ejercicios nuevos se seleccionan desde el propio editor; incluye un generador reproducible desde el motor, exportación e importación con un contrato JSON de red separado del antiguo. Cambiar la geometría reinicia los participantes y controles. No se admiten colas ni recorridos completos por glorietas; los conflictos no evaluables se indican como tales.

Se conservan los 59 ejercicios clásicos, las 22 categorías de generación aleatoria, los escenarios compartidos anteriores y las estadísticas de los modos originales (`cruces-v1`). Las redes nuevas no se incluyen en las estadísticas de esos modos. Se han redibujado los peatones, ciclistas y agentes; las letras de los usuarios vulnerables se sitúan fuera de la figura. No se cambian las reglas de los escenarios anteriores.

La resolución de redes usa distancias entre segmentos, conexión compartida y las reglas de preferencia del cruce ordinario (arts. 56–58 y 74 del RGC). Las glorietas se limitan a maniobras locales de entrada, continuación y salida; las entradas respetan a quienes circulan por el anillo cuando sus movimientos interfieren. No se aplica el motor a geometrías, fases o usuarios arbitrarios. Se conserva el aviso educativo y la revisión profesional pendiente.

No se añaden dependencias de ejecución; TypeScript estricto y CI en Ubuntu 24.04 se mantienen. React, Vite, Vitest y Ajv siguen pendientes.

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
- [Resultados de verificación](docs/verification-v0.7.0.md)
