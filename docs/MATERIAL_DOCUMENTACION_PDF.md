# Material de Evidencias y Referencia para Documentación Académica (GastoClaro)

Este documento reúne la información técnica, funcional y de validación verificada para elaborar el informe PDF final del proyecto **GastoClaro**.

---

## 1. Datos generales del proyecto

- **Nombre:** GastoClaro (*Tu dinero, mejor organizado*)
- **Autor:** Eric Fabricio García García (Matrícula: `26070626`)
- **Institución:** Tecnológico Nacional de México — Instituto Tecnológico de Ciudad Madero
- **Carrera:** Ingeniería Mecánica
- **Asignatura:** Algoritmos y Programación
- **Docente:** Alejandro Estrada Padilla
- **Anteproyecto de referencia:** `Propuesta_GarciaGarciaEricFabricio.pdf` (Ciudad Madero, Tamaulipas, 16 de noviembre de 2026)

---

## 2. Repositorio de GitHub (preparación local lista para `push`)

El proyecto está estructurado como repositorio Git listo para publicarse bajo el nombre sugerido `gastoclaro`:
- Incluye código fuente completo (`src/`), `package.json`, `tsconfig.json`, `vite.config.ts`, `tailwind.config.js`, `.gitignore`, `LICENSE` (MIT), `README.md` y flujo `.github/workflows/deploy.yml` para despliegue automático en GitHub Pages.
- **Para subirlo a tu cuenta de GitHub:**
  1. Crea un repositorio vacío llamado `gastoclaro` en GitHub.
  2. Ejecuta:
     ```bash
     git remote add origin https://github.com/<tu-usuario>/gastoclaro.git
     git branch -M main
     git push -u origin main
     ```
  3. El enlace resultante será `https://github.com/<tu-usuario>/gastoclaro` (y al activar GitHub Pages desde Actions: `https://<tu-usuario>.github.io/gastoclaro/`).

---

## 3. Evolución desde el anteproyecto y descripción de funcionalidades

| Requisito del anteproyecto | Evolución implementada en GastoClaro |
| --- | --- |
| Nivel mínimo: registrar ingreso/gasto, listar, eliminar, saldo, `localStorage` | Alta, edición y eliminación con confirmación, validación estricta de montos/fechas/descripción, cálculo en tiempo real y persistencia versionada en `localStorage`. |
| Nivel esperado: filtros por tipo/categoría y totales | Filtros combinables por búsqueda de texto, tipo, categoría y rango de fechas (esta semana, semana pasada, este mes o rango personalizado) con totales dinámicos. |
| Nivel ideal: límite de gasto semanal y alerta visual | Presupuesto semanal configurable por día de inicio, límites por 9 categorías, alertas al 75%/100% y gestión de **compromisos pendientes** para diferenciar el restante bruto del dinero gastable libremente. |
| Alcance ampliado: alimentación económica | 12 recetas económicas equilibradas (desayunos, comidas, cenas), costos por porción, alternativas, checklist de ingredientes existentes y lista de compras semanal convertible en gasto. |
| Alcance ampliado: precios locales | Selección de zona (Ciudad Madero/Tampico por defecto), geolocalización opcional, búsqueda de ciudades (Nominatim), consulta en vivo de comercios cercanos reales (OpenStreetMap Nominatim + respaldo Overpass API), enlace a PROFECO QQP y comparador con distinción estricta entre *Estimado (referencia)*, *Ingresado por ti* y *Verificado manualmente*. |
| Alcance ampliado: plan de ahorro y análisis | Metas semanal/mensual, historial de ahorro, cálculo de capacidad segura respetando categorías esenciales, gráficas interactivas (Recharts), consejos determinísticos propios y exportación JSON/CSV. |

---

## 4. Tecnologías utilizadas y propósito

- **React 18 + TypeScript:** Interfaz por componentes y seguridad de tipos en cálculos monetarios.
- **Vite 6:** Servidor de desarrollo instantáneo y compilación optimizada para producción estática.
- **Tailwind CSS 3:** Diseño limpio, minimalista y adaptable a computadora, tablet y celular.
- **Recharts 2:** Gráficas de barras diarias, comparativa de 4 semanas, distribución por categoría y evolución del ahorro.
- **Lucide React:** Iconografía vectorial consistente.
- **Web Storage API (`localStorage`):** Almacenamiento local persistente en formato JSON.
- **OpenStreetMap Overpass API & Nominatim:** Consulta pública sin llaves de comercios cercanos y búsqueda de ciudades.
- **Vitest + React Testing Library + Playwright-Core (Microsoft Edge):** Pruebas unitarias, de integración y E2E en navegador real.

---

## 5. Proceso de desarrollo

1. **Análisis del anteproyecto (`Propuesta_GarciaGarciaEricFabricio.pdf`):** Identificación de objetivos, público usuario (estudiantes universitarios), flujo básico de uso y restricciones (sin servidor ni cuentas).
2. **Investigación de fuentes de precios:** Validación técnica de que OpenStreetMap Overpass API permite consultar comercios reales desde el navegador sin credenciales, mientras que PROFECO QQP no ofrece API REST abierta con CORS en tiempo real; se definió un modelo transparente que nunca inventa precios verificados.
3. **Diseño de arquitectura y lógica pura:** Separación de motores determinísticos (`budgetEngine.ts`, `savingsEngine.ts`, `recommendations.ts`, `dateUtils.ts`) respecto a la capa visual React.
4. **Implementación de las 7 secciones y experiencia responsiva:** Inicio, Mi presupuesto, Movimientos, Alimentación (Recetas, Lista de compras y Precios de la zona), Plan de ahorro, Estadísticas y Configuración.
5. **Pruebas, inspección visual y correcciones:** Ejecución de pruebas automatizadas (`Vitest`), verificación en Microsoft Edge headless (`1280x860` y `390x844`), revisión de capturas reales y ajustes visuales (corrección de truncamientos de texto y tiempos de animación en gráficas).

---

## 6. Evidencias de capturas de pantalla

Las capturas reales generadas durante la validación en navegador se encuentran en `docs/screenshots/`:
- `01-dashboard.png`: Panel de inicio con KPIs, gráficas y consejos reales.
- `02-presupuesto.png`: Presupuesto semanal, límites por categoría y compromisos pendientes.
- `03-movimientos.png`: Historial con filtros y acciones de edición/eliminación.
- `04-alimentacion-recetas.png`: Catálogo de 12 comidas económicas y equilibradas.
- `05-precios-zona.png`: Ubicación en Ciudad Madero, comercios cercanos y comparador de precios.
- `06-ahorro.png`: Plan de ahorro inteligente con capacidad segura y evolución.
- `07-estadisticas.png`: Comparativa de 4 semanas y distribución histórica.
- `08-configuracion.png`: Perfil, respaldos JSON/CSV y reinicio de datos.
- `09-movil-dashboard.png`: Vista responsiva en pantalla de teléfono celular (`390x844`).

---

## 6B. Matriz de pruebas ejecutadas y resultados reales

### Pruebas unitarias y de integración (`Vitest` + `Testing Library`)
| Suite | Casos probados | Resultado |
| --- | --- | --- |
| `src/tests/budgetEngine.test.ts` (7 pruebas) | Cálculo semanal iniciando lunes/domingo, rechazo de montos negativos/cero/descripciones vacías, descuento de compromisos pendientes del saldo libre, cuota diaria restante, alertas 75%/100%, comparativa de 4 semanas | 7/7 exitosas |
| `src/tests/savingsAndAdvice.test.ts` (3 pruebas) | Protección de necesidades básicas (no sugerir ahorro sin margen real), cálculo acumulado y sugerencia prudente con excedente, detección de aumento de gasto en alimentación respecto a semana anterior | 3/3 exitosas |
| `src/tests/appIntegration.test.tsx` (1 prueba) | Renderizado completo de la app, registro de gasto en modal, persistencia en `localStorage`, filtrado por búsqueda en Movimientos y apertura de receta económica | 1/1 exitosa |

### Pruebas End-to-End en navegador real (`Microsoft Edge` headless vía `playwright-core`)
- **Entorno:** `1280×860` (escritorio) y `390×844` (móvil), sirviendo el paquete compilado de producción (`dist/`).
- **Resultados verificados (15/15 exitosas):**
  1. Carga inicial del Dashboard.
  2. Registro de gasto desde el Dashboard.
  3. Persistencia de los datos en `localStorage` tras recargar la página (`page.reload()`).
  4. Visualización y cálculo en *Mi presupuesto* (restante bruto, compromisos pendientes y disponible real).
  5. Filtro de búsqueda en *Movimientos*.
  6. Edición de movimiento y actualización inmediata de montos.
  7. Navegación a *Alimentación* y lista de compras desde receta.
  8. Consulta en vivo de establecimientos reales cercanos en Ciudad Madero mediante OpenStreetMap Nominatim (Soriana, H-E-B, Arteli Corona, Arteli, Chedraui con distancia y dirección).
  9. Captura de precio local en comparador con etiqueta *Ingresado por ti*.
  10. Visualización y cálculo de capacidad segura en *Plan de ahorro*.
  11. Visualización de gráficas comparativas e históricas en *Estadísticas*.
  12. Visualización de respaldos y gestión de datos en *Configuración*.
  13. Diseño responsivo móvil (`390×844`) sin desbordamiento horizontal.
  14. Cero errores en la consola del navegador.
  15. Cero excepciones no controladas en la página.

---

## 7. Limitaciones reales y posibles mejoras futuras

### Limitaciones reales
1. Persistencia limitada al navegador local (`localStorage`); sin sincronización automática entre dispositivos si no se exporta un respaldo JSON.
2. Ausencia de API pública en tiempo real de PROFECO para precios minoristas en navegador, por lo que los precios base son orientativos y los precios reales dependen del registro del usuario.
3. La consulta de comercios cercanos requiere conexión a internet y depende de la completitud de los datos de OpenStreetMap en cada colonia.

### Posibles mejoras futuras
1. Sincronización opcional en la nube (por ejemplo, cuentas ligeras o respaldo en Google Drive) manteniendo modo offline.
2. Backend ligero o tarea programada que descargue e indexe datos abiertos históricos/semanales de PROFECO QQP para consultas rápidas por ciudad.
3. Modo PWA (Progressive Web App) instalable en Android/iOS para registrar gastos desde la pantalla de inicio sin abrir navegador.
4. Planeador semanal automático de menú (lunes a domingo) que genere la lista de compras consolidada de toda la semana.

---

## 8. Declaración transparente sobre uso de Inteligencia Artificial

- **Google Antigravity (Gemini):** Apoyó en el análisis técnico, arquitectura de carpetas, desarrollo completo de la interfaz y motores de cálculo en TypeScript/React, integración de OpenStreetMap (Nominatim y Overpass API), creación de pruebas automatizadas en Vitest, verificación E2E en navegador Edge y redacción del `README.md`.
- **Claude:** Se empleará posteriormente por el estudiante para estructurar y redactar el documento académico PDF final a partir de este material de respaldo.
- **Pruebas verificadas directamente:** Compilación estricta TypeScript (`tsc -b`), construcción de producción (`vite build`), 11 pruebas unitarias/integración en `Vitest` y verificación E2E completa en Microsoft Edge headless.
