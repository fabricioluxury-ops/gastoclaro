# Documentación Técnica — GastoClaro

## 1. Evolución respecto al anteproyecto original

El anteproyecto original (*Propuesta_GarciaGarciaEricFabricio.pdf*, Instituto Tecnológico de Ciudad Madero, Ingeniería Mecánica, 16 de noviembre de 2026) planteaba un prototipo web de una sola página en HTML, CSS y JavaScript puro con almacenamiento en `localStorage`, enfocado en registrar ingresos y gastos, consultar saldo y filtrar por tipo y categoría (niveles Mínimo, Esperado e Ideal).

La implementación final conserva al 100% la esencia de ese anteproyecto (aplicación cliente-primero sin necesidad de servidor ni cuentas, persistencia en `localStorage`, simplicidad para uso diario y enfoque en estudiantes con presupuesto semanal limitado), pero la evoluciona hacia una **aplicación web modular con React, TypeScript, Tailwind CSS y Vite** que incorpora:

- Presupuesto semanal configurable por día de inicio, límites por categoría y **gestión de compromisos pendientes** (evitando confundir saldo bruto con dinero gastable libremente).
- Catálogo de **12 comidas económicas y equilibradas** para estudiantes foráneos con calculadora interactiva de ingredientes faltantes y **lista de compras semanal**.
- Módulo de **Precios actuales de la zona** (Ciudad Madero, Tampico y otras ciudades de México) con consulta opcional de establecimientos cercanos reales vía **OpenStreetMap Overpass API**, geolocalización opcional bajo consentimiento, enlace a **PROFECO Quién es Quién en los Precios** y diferenciación estricta entre precio estimado, ingresado por el usuario y verificado manualmente.
- **Plan de ahorro inteligente** que protege categorías esenciales antes de sugerir un ahorro semanal.
- **Estadísticas gráficas** (Recharts) y **motor propio de recomendaciones** en JavaScript/TypeScript basado en datos reales.

## 2. Arquitectura por capas

```text
src/
├── types/          # Contratos TypeScript de movimientos, presupuesto, ahorro, recetas y precios
├── data/           # Catálogos base (categorías, zonas MX, 12 recetas, precios de referencia, datos demo)
├── utils/          # Lógica pura y determinística (sin dependencia de UI)
│   ├── dateUtils.ts        # Manejo de fechas locales YYYY-MM-DD y cálculo de semanas
│   ├── budgetEngine.ts     # Cálculo de saldo, compromisos, cuota diaria, alertas y validaciones
│   ├── savingsEngine.ts    # Cálculo de capacidad segura de ahorro y evolución acumulada
│   ├── recommendations.ts  # Motor de consejos personalizados basados en datos reales
│   ├── formatters.ts       # Formato MXN, redondeo seguro e IDs
│   └── storage.ts          # Persistencia versionada en localStorage y exportación CSV
├── services/       # Integraciones HTTP públicas sin credenciales
│   ├── locationService.ts  # Geolocalización con permiso explícito + Nominatim
│   └── overpassService.ts  # Consulta de comercios de alimentos cercanos + caché local
├── context/        # Estado reactivo global (AppContext)
├── components/     # Componentes reutilizables (Layout responsivo, Modal, Diálogos, Tarjetas, Toasts)
├── pages/          # Las 7 vistas principales de navegación
└── tests/          # Pruebas unitarias y de integración con Vitest + Testing Library
```

## 3. Reglas de cálculo financiero

1. **Semana configurable (`getWeekRange`)**: A partir del día de inicio (`0 = Domingo` a `6 = Sábado`), determina el bloque de 7 días al que pertenece la fecha actual, cuántos días han transcurrido (`1..7`) y cuántos restan incluyendo el día actual (`7..1`).
2. **Saldo bruto vs Disponible real (`computeWeeklyBudgetSummary`)**:
   - `totalWeeklyIncome = baseWeeklyIncome + additionalWeeklyIncome`
   - `grossBalance = totalWeeklyIncome - weeklyExpenses`
   - `budgetRemaining = weeklyExpenseLimit - weeklyExpenses`
   - `spendableBalance = min(grossBalance, budgetRemaining) - pendingCommitmentsTotal`
   - `dailyRecommendedSpend = max(0, spendableBalance) / daysRemaining`
3. **Protección de necesidades básicas (`computeSavingsSummary`)**: Antes de sugerir un aporte semanal al ahorro, descuenta lo gastado en categorías esenciales (`Alimentación`, `Transporte`, `Escuela`, `Renta`, `Servicios`, `Higiene personal`), el remanente planeado de dichas categorías y los compromisos pendientes. Si el margen resulta nulo o negativo, sugiere `$0` de ahorro forzado.

## 4. Transparencia en precios y fuentes externas

- **OpenStreetMap (Nominatim y Overpass API)**: se consulta bajo demanda para localizar supermercados y comercios de alimentos cercanos dentro de un radio configurable (2 a 5 km), usando Nominatim acotado como fuente rápida principal y Overpass API como respaldo. No requiere API key.
- **Nominatim (OpenStreetMap)**: permite buscar ciudades de México o resolver nombre de ciudad a partir de coordenadas GPS si el usuario autoriza su ubicación.
- **PROFECO (Quién es Quién en los Precios)**: dado que el portal oficial (`qqp.profeco.gob.mx`) no expone una API REST pública en tiempo real con CORS para consumo directo desde navegador sin servidor, la aplicación **no inventa ni simula precios en tiempo real**. Los precios precargados se etiquetan explícitamente como `Estimado (referencia)` con fecha visible y el usuario puede capturar o verificar manualmente precios reales en tienda.
