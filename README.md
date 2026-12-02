# GastoClaro — Tu dinero, mejor organizado

Aplicación web de finanzas personales, presupuesto semanal, ahorro responsable y alimentación económica diseñada especialmente para **estudiantes universitarios foráneos** que administran una cantidad limitada de dinero cada semana.

> Proyecto final de la asignatura **Algoritmos y Programación** (Ingeniería Mecánica — Instituto Tecnológico de Ciudad Madero, Tecnológico Nacional de México), evolucionado a partir del anteproyecto individual original (*Propuesta_GarciaGarciaEricFabricio.pdf*).

---

## 1. Descripción

**GastoClaro** ayuda al estudiante a comprender su situación económica en segundos: cuánto dinero tiene disponible en la semana, cuánto está comprometido en pagos pendientes, cuánto puede gastar al día sin quedarse sin recursos, qué comidas económicas y nutritivas puede preparar en casa y cómo ahorrar pequeñas cantidades sin descuidar sus necesidades básicas.

Funciona completamente en el navegador sin necesidad de servidores, cuentas de usuario ni contraseñas, conservando todos los registros localmente mediante `localStorage`.

---

## 2. Problema que busca resolver

Muchos estudiantes universitarios —en especial quienes viven fuera de su hogar— reciben un monto fijo semanal para cubrir alimentación, transporte, materiales escolares, servicios y gastos personales. Al llevar el control de memoria, en notas del celular o en una libreta:

- Resulta difícil saber cuánto dinero **realmente libre** queda para los días restantes de la semana.
- Se confunde el saldo restante con dinero disponible para gastar sin considerar compromisos pendientes (pasajes de fin de semana, renta o cooperación de servicios).
- No se visualizan qué categorías concentran el gasto ni se planifican compras económicas de despensa.

---

## 3. Objetivo general

Desarrollar una aplicación web funcional, intuitiva y responsiva que permita a un estudiante universitario registrar y organizar sus ingresos y gastos semanales, gestionar un presupuesto con compromisos pendientes, consultar recomendaciones de alimentación económica y precios locales de su zona, planificar ahorros seguros y analizar su comportamiento financiero mediante gráficas claras.

---

## 4. Funcionalidades principales

- **Panel de inicio (Dashboard):** Saldo disponible real de la semana, porcentaje de presupuesto utilizado, ingresos y gastos semanales, cuota diaria recomendada para los días restantes, meta de ahorro, gráficas semanales, movimientos recientes y consejos personalizados.
- **Presupuesto semanal inteligente:** Configuración del ingreso semanal base, día de inicio de la semana (lunes, domingo, etc.), ingresos adicionales, límites por categoría con alertas visuales y registro de **compromisos pendientes** para diferenciar el restante bruto del dinero realmente disponible para gastar.
- **Registro de ingresos y gastos (Movimientos):** Alta, edición y eliminación con confirmación, validaciones estrictas de monto/descripción/fecha, 9 categorías de gasto y 5 de ingreso en pesos mexicanos (MXN), y filtros combinables por búsqueda, tipo, categoría y rango de fechas.
- **Alimentación económica para estudiantes foráneos:** Catálogo de 12 recetas equilibradas (desayunos, comidas y cenas), costo total y por porción, tiempo de preparación, alternativas de ingredientes, checklist interactivo (*"¿Qué ingredientes ya tengo?"*) que recalcula el costo faltante y **lista de compras semanal** convertible a gasto real.
- **Precios actuales de la zona:** Preparada por defecto para **Ciudad Madero y Tampico, Tamaulipas**, con selector manual de zonas y búsqueda de ciudades en México (Nominatim), geolocalización opcional bajo consentimiento, consulta en vivo de comercios cercanos reales mediante **OpenStreetMap (Nominatim y Overpass API)**, enlace directo a **PROFECO Quién es Quién en los Precios** y comparador local que diferencia explícitamente entre *Estimado (referencia)*, *Ingresado por ti* y *Verificado manualmente*.
- **Plan de ahorro inteligente:** Metas semanales y mensuales, historial de aportes/retiros, gráfica de evolución acumulada y cálculo automático de capacidad segura de ahorro (nunca recomienda ahorrar comprometiendo alimentación, transporte, escuela o servicios).
- **Estadísticas y análisis:** Comparativa de las últimas 4 semanas, categoría con mayor gasto, gráficas de distribución y evolución de ahorro, y exportación a CSV.
- **Configuración y respaldos:** Perfil del estudiante, exportación/importación completa en JSON, exportación CSV, modo de datos de ejemplo y reinicio limpio a cero.

---

## 5. Tecnologías utilizadas

| Tecnología | Propósito en el proyecto |
| --- | --- |
| **React 18 + TypeScript** | Construcción modular de componentes y tipado estricto en cálculos financieros. |
| **Vite 6** | Entorno de desarrollo rápido y empaquetado optimizado para producción y GitHub Pages. |
| **Tailwind CSS 3** | Sistema de diseño limpio, minimalista, adaptable a computadora, tablet y celular. |
| **Recharts 2** | Gráficas responsivas (barras diarias, comparativa semanal, dona por categoría, área de ahorro). |
| **Lucide React** | Iconografía consistente y ligera. |
| **localStorage + JSON** | Persistencia local en el navegador sin necesidad de backend ni cuentas. |
| **OpenStreetMap (Overpass API & Nominatim)** | Consulta opcional sin credenciales de comercios reales cercanos y búsqueda de ciudades en México. |
| **Vitest + Testing Library** | Pruebas unitarias de lógica financiera y pruebas de integración de interfaz. |

---

## 6. Estructura de carpetas

```text
gastoclaro/
├── .github/
│   └── workflows/
│       └── deploy.yml          # Despliegue automático en GitHub Pages
├── docs/
│   ├── ARQUITECTURA.md         # Documentación técnica y fórmulas de negocio
│   └── screenshots/            # Capturas de pantalla reales de la aplicación
├── public/
│   └── favicon.svg
├── src/
│   ├── components/             # Layout responsivo, modal de movimientos, confirmaciones y toasts
│   ├── context/                # Estado global reactivo sincronizado con localStorage
│   ├── data/                   # Categorías, ubicaciones MX, recetas, precios de referencia y demo
│   ├── pages/                  # Inicio, Mi presupuesto, Movimientos, Alimentación, Ahorro, Estadísticas, Configuración
│   ├── services/               # Clientes HTTP para geolocalización, Nominatim y Overpass API
│   ├── tests/                  # Pruebas automatizadas con Vitest
│   ├── types/                  # Definiciones TypeScript
│   ├── utils/                  # Motores de presupuesto, ahorro, consejos, fechas y almacenamiento
│   ├── App.tsx
│   ├── index.css
│   └── main.tsx
├── index.html
├── package.json
├── tailwind.config.js
├── tsconfig.json
├── vite.config.ts
├── LICENSE
└── README.md
```

---

## 7. Requisitos

- **Node.js** 18 o superior (probado en Node.js v24.19.0).
- **npm** 9 o superior (probado en npm 11.17.0).
- Navegador web moderno (Chrome, Edge, Firefox o Safari).

---

## 8. Instalación

1. Clona o descarga el repositorio:
   ```bash
   git clone https://github.com/<tu-usuario>/gastoclaro.git
   cd gastoclaro
   ```
2. Instala las dependencias:
   ```bash
   npm install
   ```
   *(En Windows PowerShell, si la política de ejecución bloquea scripts `.ps1`, utiliza `npm.cmd install`.)*

---

## 9. Instrucciones para ejecutar

- **Inicio rápido en Windows (un clic):** Haz doble clic en [Ejecutar_GastoClaro.bat](Ejecutar_GastoClaro.bat) para iniciar el servidor y abrir la aplicación automáticamente en tu navegador.

- **Modo desarrollo (local):**
  ```bash
  npm run dev
  ```
  Luego abre la URL indicada en la terminal (por ejemplo `http://localhost:5173`).

- **Ejecutar pruebas automatizadas:**
  ```bash
  npm test
  ```

- **Compilar versión de producción:**
  ```bash
  npm run build
  npm run preview
  ```

- **Publicar en GitHub Pages:**
  El repositorio incluye el flujo [.github/workflows/deploy.yml](.github/workflows/deploy.yml). Al subir el proyecto a la rama `main` de GitHub y activar **Settings → Pages → Source: GitHub Actions**, se compilará y publicará automáticamente.

---

## 10. Capturas de pantalla

| Panel de inicio (Escritorio) | Mi presupuesto |
| --- | --- |
| ![Dashboard](docs/screenshots/01-dashboard.png) | ![Presupuesto](docs/screenshots/02-presupuesto.png) |

| Movimientos y filtros | Alimentación económica |
| --- | --- |
| ![Movimientos](docs/screenshots/03-movimientos.png) | ![Alimentación](docs/screenshots/04-alimentacion-recetas.png) |

| Precios de la zona | Plan de ahorro |
| --- | --- |
| ![Precios de la zona](docs/screenshots/05-precios-zona.png) | ![Plan de ahorro](docs/screenshots/06-ahorro.png) |

| Estadísticas | Vista móvil responsiva |
| --- | --- |
| ![Estadísticas](docs/screenshots/07-estadisticas.png) | ![Vista móvil](docs/screenshots/09-movil-dashboard.png) |

---

## 11. Funcionamiento de las funciones principales

1. **Cálculo de disponible real:** Toma los ingresos semanales (base fija + ingresos extras registrados en la semana) menos los gastos reales, y descuenta los **compromisos pendientes** no pagados antes de calcular la cuota diaria sugerida para los días restantes de la semana.
2. **Motor de consejos propios:** Compara el gasto de la semana actual contra la semana anterior por categoría, vigila el ritmo diario disponible, alerta sobre compromisos pendientes y destaca avances positivos sin usar servicios de IA externos en tiempo de ejecución.
3. **Plan de ahorro seguro:** Evalúa primero las categorías esenciales (`Alimentación`, `Transporte`, `Escuela`, `Renta`, `Servicios`, `Higiene personal`) y los compromisos pendientes. Solo sugiere ahorrar cuando existe un excedente real libre.
4. **Ubicación y precios transparentes:** Si el usuario autoriza su ubicación o elige Ciudad Madero / Tampico (u otra ciudad), OpenStreetMap (Nominatim con respaldo Overpass API) consulta establecimientos reales cercanos. Los precios de referencia se muestran como estimaciones orientativas y el usuario puede capturar o verificar precios reales con fecha visible.

---

## 12. Limitaciones conocidas

- **Almacenamiento local (`localStorage`):** Los datos viven en el navegador y dispositivo donde se registran. Si el usuario limpia los datos del navegador o cambia de dispositivo sin exportar un respaldo JSON, la información no se sincronizará automáticamente (limitación heredada de la arquitectura sin servidor del anteproyecto).
- **Precios en tiempo real de supermercados:** El programa *Quién es Quién en los Precios (QQP)* de PROFECO monitorea Tampico y Ciudad Madero vía portal web, pero no dispone de una API REST pública con CORS para consumo directo desde navegador sin backend. Por ello, los precios base precargados son estimaciones de referencia y la actualización real depende del usuario o de consulta manual en `qqp.profeco.gob.mx`.
- **Cobertura de OpenStreetMap:** La lista de tiendas cercanas depende de los comercios mapeados por la comunidad en OpenStreetMap y requiere conexión a internet en el momento de la consulta (aunque conserva caché local de la última consulta exitosa).

---

## 13. Uso de inteligencia artificial

Este proyecto documenta de forma transparente el uso de herramientas de IA durante su ciclo de desarrollo:

- **Google Antigravity (modelo Gemini):** Utilizado como asistente principal de programación para el análisis del anteproyecto original, diseño de arquitectura en React + TypeScript, implementación de componentes, lógica de cálculos financieros, corrección de errores, generación de pruebas automatizadas y verificación en navegador.
- **Claude:** Herramienta destinada por el autor para la redacción y maquetación posterior del documento académico PDF final del proyecto a partir de las evidencias técnicas obtenidas.
- **Validación humana y mediante pruebas:** Toda la lógica matemática, validaciones de formularios, persistencia en `localStorage`, diseño responsivo y ausencia de errores en consola fueron verificados ejecutando la suite de pruebas (`Vitest`) y pruebas E2E en navegador real (`Microsoft Edge` mediante `playwright-core`).

---

## 14. Autoría

- **Autor:** Eric Fabricio García García
- **Matrícula:** 26070626
- **Institución:** Tecnológico Nacional de México — Instituto Tecnológico de Ciudad Madero
- **Carrera:** Ingeniería Mecánica
- **Asignatura:** Algoritmos y Programación
- **Docente:** Alejandro Estrada Padilla

---

## 15. Licencia

Este proyecto se distribuye bajo la licencia **MIT**. Consulta el archivo [LICENSE](LICENSE) para más información.
