# GastoClaro — Tu dinero, mejor organizado

Aplicación web de finanzas personales, presupuesto semanal y alimentación económica diseñada especialmente para **estudiantes universitarios** que administran una cantidad limitada de dinero cada semana.

- **Repositorio:** https://github.com/fabricioluxury-ops/gastoclaro
- **Aplicación publicada (GitHub Pages):** https://fabricioluxury-ops.github.io/gastoclaro/

> Proyecto final individual de la asignatura **Algoritmos y Programación** (Ingeniería Mecánica — Instituto Tecnológico de Ciudad Madero, Tecnológico Nacional de México), actualizado con las observaciones del **D. C. C. Alejandro Estrada Padilla**.

---

## 1. Descripción general

**GastoClaro** permite al estudiante comprender su situación económica semanal en segundos: cuánto dinero tiene disponible, cuánto corresponde a compromisos pendientes, qué porcentaje del límite semanal ha utilizado, en qué categorías gasta más y cómo mantener el control mediante respaldos exportables e importables en JSON o CSV.

Funciona completamente en el navegador sin necesidad de servidores, cuentas de usuario ni integraciones bancarias, conservando los datos en `localStorage`.

---

## 2. Problema que busca resolver

Muchos estudiantes universitarios reciben una cantidad limitada de dinero para la semana y llevan el control de memoria, en notas del celular o en una libreta. Esto dificulta saber cuánto dinero real queda disponible para los días restantes, identificar las categorías donde más se gasta, detectar cuando se acercan al límite semanal y mantener sus registros seguros ante un borrado del navegador.

---

## 3. Objetivo

Desarrollar una aplicación web funcional, intuitiva y responsiva que permita registrar, editar, eliminar y filtrar ingresos y gastos, administrar un presupuesto semanal con límites y alertas visuales, consultar gráficas claras por categoría, respaldar y restaurar la información en JSON/CSV y servir de base para validación práctica con otros estudiantes.

---

## 4. Beneficiarios

- **Beneficiario inicial:** Estudiante universitario autor del proyecto, probando la herramienta con movimientos semanales reales.
- **Beneficiarios extendidos:** Otros estudiantes universitarios (2 a 3 compañeros en prueba piloto de una semana — formato listo en [docs/EVALUACION_ESTUDIANTES.md](docs/EVALUACION_ESTUDIANTES.md), actualmente con **validación pendiente**).

---

## 5. Funcionalidades

### Nivel mínimo obligatorio
1. Registro de ingresos y gastos en pesos mexicanos (MXN).
2. Listado e historial organizado de movimientos.
3. Edición y eliminación de movimientos con diálogo de confirmación.
4. Cálculo automático de saldo bruto, disponible real y totales de ingresos y gastos.
5. Filtros combinables por categoría, tipo de movimiento (`Ingreso` / `Gasto`), rango de fechas y búsqueda por texto.
6. Configuración del presupuesto semanal (ingreso base, día de inicio de semana y límite de gasto semanal).
7. Alertas visuales y barra de progreso cuando el gasto se acerca (≥ 75%) o supera (≥ 100%) el límite semanal o por categoría.
8. Almacenamiento persistente en el navegador mediante `localStorage`.

### Nivel esperado
1. Resumen de gastos por categoría (semanal e histórico).
2. Gráficas claras (barras horizontales semanales por categoría, dona histórica y comparativa entre las últimas 4 semanas).
3. Resumen semanal de ingresos y gastos.
4. Exportación de respaldos en **JSON** (completo, solo movimientos o configuración de presupuesto) y **CSV**.
5. Importación validada desde archivos **JSON o CSV** previamente exportados, con vista previa y confirmación obligatoria antes de reemplazar los datos existentes.
6. Validación estricta de todos los campos (cantidades vacías, negativas, cero, letras en campos numéricos, fechas calendario inválidas, descripciones vacías, categorías sin seleccionar y archivos de respaldo corruptos).
7. Presentación visual moderna estilo aplicación comercial de finanzas personales, adaptable a computadora, tablet y celular.

### Visión futura / funciones complementarias conservadas
- Gestión de compromisos pendientes dentro del presupuesto semanal.
- Sección **Alimentación** con 12 recetas económicas equilibradas, lista de compras semanal y comparador local de precios (con comercios cercanos vía OpenStreetMap y referencia transparente de PROFECO QQP).
- **Plan de ahorro inteligente** que protege primero las categorías esenciales.
- Formato integrado de **Evaluación con otros estudiantes** (cuestionario previo, retroalimentación posterior y bitácora vacía lista para recabar respuestas reales).

---

## 6. Tecnologías utilizadas

| Tecnología | Propósito en el proyecto |
| --- | --- |
| **React 18 + TypeScript** | Construcción modular de componentes y tipado estricto en cálculos y validaciones. |
| **Vite 6** | Servidor de desarrollo rápido y empaquetado estático para GitHub Pages. |
| **Tailwind CSS 3** | Diseño limpio, minimalista, tarjetas redondeadas y diseño responsivo. |
| **Recharts 2** | Gráficas interactivas de barras, dona y área. |
| **Lucide React** | Iconografía consistente y ligera. |
| **Web Storage API (`localStorage`)** | Persistencia local en formato JSON sin servidor ni cuentas de usuario. |
| **OpenStreetMap (Nominatim / Overpass)** | Consulta opcional de comercios reales cercanos y búsqueda de ciudades en México. |
| **Vitest + Testing Library + Edge E2E** | Pruebas unitarias, de integración y verificación en navegador real. |

---

## 7. Requisitos

- **Node.js** 18 o superior (probado en `v24.19.0`).
- **npm** 9 o superior (probado en `11.17.0`).
- Navegador web moderno (Microsoft Edge, Google Chrome, Firefox o Safari).

---

## 8. Instalación

```bash
git clone https://github.com/fabricioluxury-ops/gastoclaro.git
cd gastoclaro
npm install
```

*(En Windows PowerShell, si la política de ejecución bloquea scripts `.ps1`, utiliza `npm.cmd install`.)*

---

## 9. Instrucciones para ejecutar

- **Inicio rápido en Windows (un clic):** Haz doble clic en [Ejecutar_GastoClaro.bat](Ejecutar_GastoClaro.bat) para iniciar el servidor local y abrir la aplicación automáticamente en tu navegador.
- **Modo desarrollo desde terminal:**
  ```bash
  npm run dev
  ```
  *(O `npm.cmd run dev` en PowerShell.)*
- **Ejecutar pruebas automatizadas:**
  ```bash
  npm test
  ```
- **Compilar versión de producción:**
  ```bash
  npm run build
  npm run preview
  ```

---

## 10. Estructura de archivos

```text
gastoclaro/
├── docs/
│   ├── ARQUITECTURA.md             # Diseño técnico y fórmulas financieras
│   ├── EVALUACION_ESTUDIANTES.md   # Cuestionarios y bitácora para pruebas con compañeros (pendiente)
│   ├── MATERIAL_DOCUMENTACION_PDF.md
│   └── screenshots/                # Capturas reales de la aplicación
├── public/
│   └── favicon.svg
├── src/
│   ├── components/                 # Layout, Modal de movimientos, ConfirmDialog, StudentEvaluationModal
│   ├── context/                    # Estado global reactivo sincronizado con localStorage
│   ├── data/                       # Categorías, ubicaciones, recetas, precios de referencia, demo
│   ├── pages/                      # Inicio, Mi presupuesto, Movimientos, Alimentación, Ahorro, Estadísticas, Configuración
│   ├── services/                   # Integración opcional sin credenciales con OpenStreetMap
│   ├── tests/                      # 4 suites (16 pruebas automatizadas con Vitest)
│   ├── types/                      # Contratos TypeScript
│   ├── utils/                      # Motores de presupuesto, ahorro, consejos, fechas, validaciones y respaldos
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── Ejecutar_GastoClaro.bat         # Lanzador rápido en Windows
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── LICENSE
└── README.md
```

---

## 11. Capturas de pantalla

| Panel de inicio (Escritorio) | Mi presupuesto y alertas |
| --- | --- |
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![Presupuesto](docs/screenshots/02-presupuesto.png) |

| Movimientos y filtros | Estadísticas por categoría |
| --- | --- |
| ![Movimientos](docs/screenshots/03-movimientos.png) | ![Estadísticas](docs/screenshots/07-estadisticas.png) |

| Configuración, respaldos y evaluación | Alimentación económica |
| --- | --- |
| ![Configuración](docs/screenshots/08-configuracion.png) | ![Alimentación](docs/screenshots/04-alimentacion-recetas.png) |

| Plan de ahorro | Vista móvil responsiva |
| --- | --- |
| ![Ahorro](docs/screenshots/06-ahorro.png) | ![Vista móvil](docs/screenshots/09-movil-dashboard.png) |

---

## 12. Explicación de las funciones principales

1. **Cálculo automático del presupuesto y disponible real:** A partir del ingreso semanal base más los ingresos adicionales de la semana menos los gastos registrados, calcula el saldo bruto, el porcentaje usado del límite semanal y descuenta los compromisos pendientes para mostrar el dinero realmente libre por día restante.
2. **Validación estricta de datos:** `validateTransactionInput` e `isValidLocalDate` rechazan montos vacíos, negativos, iguales a cero, cadenas con letras, fechas calendario inexistentes (ej. 30 de febrero) y descripciones o categorías vacías, mostrando mensajes claros junto al campo correspondiente.
3. **Respaldos y restauración segura:** Permite exportar el respaldo completo en JSON, solo movimientos (JSON o CSV) o configuración del presupuesto (JSON). Al importar un archivo, `validateAndParseBackup` verifica cada fila y campo antes de pedir confirmación explícita al usuario para reemplazar los datos actuales.
4. **Gráficas dinámicas por categoría y semana:** Calculadas directamente desde los movimientos reales guardados en `localStorage`.

---

## 13. Instrucciones para respaldar y restaurar información

1. Ve a **Configuración** → tarjeta **Respaldo y restauración** (o exporta directamente CSV/JSON desde **Movimientos**).
2. Haz clic en **Respaldo completo (JSON)** para guardar en tu dispositivo tanto tu presupuesto semanal como tus movimientos, compromisos y metas.
3. Para restaurar en otro navegador o tras limpiar datos locales, presiona **Importar respaldo (JSON o CSV validado)**, selecciona tu archivo y confirma en el cuadro de diálogo tras revisar el resumen validado.

---

## 14. Pruebas realizadas

- **Pruebas unitarias y de integración (`npm.cmd test` — Vitest):** **4 archivos, 16/16 pruebas aprobadas**:
  - `budgetEngine.test.ts` (7 pruebas): cálculo semanal, saldo descontando compromisos, alertas 75%/100%, comparativo de 4 semanas.
  - `validationAndBackup.test.ts` (5 pruebas): rechazo de montos vacíos/negativos/cero/letras, fechas inválidas, descripciones/categorías vacías, exportación/importación JSON y CSV, y rechazo de respaldos corruptos.
  - `savingsAndAdvice.test.ts` (3 pruebas): protección de necesidades básicas y consejos basados en datos reales.
  - `appIntegration.test.tsx` (1 prueba): flujo de UI completo con persistencia en `localStorage`.
- **Pruebas End-to-End en navegador real (Microsoft Edge headless sobre `dist/`):** **17/17 verificaciones exitosas** en escritorio (`1280×860`) y móvil (`390×844`), incluyendo validación de errores en formulario, alta/edición/eliminación, filtros por tipo y categoría, persistencia al recargar, gráficas, descarga e importación confirmada de respaldos, rechazo de archivo inválido, modal de evaluación estudiantil y **cero errores de consola**.
- **Validación con otros estudiantes (2 a 3 compañeros durante 1 semana):** **Pendiente de aplicación práctica**; los cuestionarios previos, posteriores y tabla de observaciones reales se encuentran listos en [docs/EVALUACION_ESTUDIANTES.md](docs/EVALUACION_ESTUDIANTES.md) y dentro de **Configuración**.

---

## 15. Limitaciones conocidas

- **Almacenamiento en `localStorage`:** Los datos permanecen únicamente en el navegador local donde se capturan; si se borran los datos del sitio sin haber exportado un respaldo JSON/CSV, la información no se recupera automáticamente.
- **Sin servidor ni cuentas de usuario:** Por delimitación académica del prototipo, no sincroniza datos en la nube ni conecta con bancos.
- **Precios locales:** PROFECO QQP no ofrece API REST pública en tiempo real con CORS para navegador sin backend; los precios base son orientativos y el usuario puede registrar precios reales verificados.
- **Validación con compañeros pendiente:** La evaluación empírica con 2–3 compañeros durante 1 semana está preparada para ejecutarse y registrarse posteriormente sin datos inventados.

---

## 16. Uso de herramientas de inteligencia artificial

- **Google Antigravity (Gemini):** Utilizado como asistente de desarrollo para analizar el proyecto existente y las observaciones del profesor, ampliar validaciones de formularios y archivos de respaldo, agregar la gráfica semanal por categoría, diseñar los formatos de evaluación con estudiantes, ejecutar pruebas unitarias/E2E y preparar la publicación en GitHub.
- **Claude:** Herramienta que utilizará el autor posteriormente para elaborar el documento académico PDF final del proyecto a partir de las evidencias técnicas y capturas obtenidas.
- **Supervisión:** Toda la lógica, validaciones, persistencia y funcionamiento visual fueron verificados mediante pruebas automatizadas y ejecución real en navegador.

---

## 17. Autor

- **Nombre:** Eric Fabricio García García
- **Matrícula:** `26070626`
- **Carrera:** Ingeniería Mecánica
- **Institución:** Tecnológico Nacional de México — Instituto Tecnológico de Ciudad Madero
- **Asignatura:** Algoritmos y Programación
- **Docente:** D. C. C. Alejandro Estrada Padilla

---

## 18. Licencia

Distribuido bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE).
