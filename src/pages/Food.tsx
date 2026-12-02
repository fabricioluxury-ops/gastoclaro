import React, { useEffect, useMemo, useState } from 'react';
import {
  Check,
  Clock,
  ExternalLink,
  Info,
  ListChecks,
  LocateFixed,
  MapPin,
  Plus,
  RefreshCw,
  Search,
  ShoppingBag,
  Sparkles,
  Store,
  Trash2,
  Users,
  Utensils,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { PRESET_ZONES } from '../data/locations';
import { ECONOMIC_RECIPES } from '../data/recipes';
import { BASIC_PRODUCTS_CATALOG, REFERENCE_PRICE_RECORDS } from '../data/referencePrices';
import {
  requestBrowserGeolocation,
  reverseGeocodeCity,
  searchMexicanCity,
} from '../services/locationService';
import {
  fetchNearbyFoodStores,
  getCachedNearbyStores,
  OverpassQueryResult,
} from '../services/overpassService';
import { LocationZone, MealTime, PriceSourceType, Recipe } from '../types';
import { computeWeeklyBudgetSummary } from '../utils/budgetEngine';
import { formatMXN, roundCurrency } from '../utils/formatters';

type FoodTab = 'recipes' | 'shopping' | 'prices';

export const Food: React.FC = () => {
  const {
    state,
    today,
    addShoppingItems,
    toggleShoppingItem,
    updateShoppingItemPrice,
    deleteShoppingItem,
    clearPurchasedShoppingItems,
    convertPurchasedShoppingToExpense,
    addOrUpdateCustomPrice,
    deleteCustomPrice,
    setSelectedZone,
    notify,
  } = useApp();

  const [tab, setTab] = useState<FoodTab>('recipes');

  // --- Recetas ---
  const [mealFilter, setMealFilter] = useState<'Todos' | MealTime>('Todos');
  const [onlyBudgetFriendly, setOnlyBudgetFriendly] = useState(false);
  const [selectedRecipe, setSelectedRecipe] = useState<Recipe | null>(null);
  const [ownedIngredients, setOwnedIngredients] = useState<Record<string, boolean>>({});

  // --- Lista de compras ---
  const [newShopName, setNewShopName] = useState('');
  const [newShopQty, setNewShopQty] = useState('');
  const [newShopPrice, setNewShopPrice] = useState('');

  // --- Ubicación, establecimientos y precios ---
  const [citySearch, setCitySearch] = useState('');
  const [cityResults, setCityResults] = useState<LocationZone[]>([]);
  const [searchingCity, setSearchingCity] = useState(false);
  const [geoLoading, setGeoLoading] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  const [radiusMeters, setRadiusMeters] = useState<number>(3000);
  const [storesResult, setStoresResult] = useState<OverpassQueryResult | null>(() =>
    getCachedNearbyStores(state.profile.selectedZone.id, 3000)
  );
  const [storesLoading, setStoresLoading] = useState(false);
  const [storesError, setStoresError] = useState<string | null>(null);

  // Formulario de nuevo precio real
  const [priceProductId, setPriceProductId] = useState(BASIC_PRODUCTS_CATALOG[0].productId);
  const [priceStoreName, setPriceStoreName] = useState('');
  const [priceAmount, setPriceAmount] = useState('');
  const [priceSource, setPriceSource] = useState<PriceSourceType>('user');
  const [priceNotes, setPriceNotes] = useState('');
  const [productFilter, setProductFilter] = useState<string>('all');

  const budgetSummary = useMemo(() => computeWeeklyBudgetSummary(state, today), [state, today]);

  useEffect(() => {
    const cached = getCachedNearbyStores(state.profile.selectedZone.id, radiusMeters);
    setStoresResult(cached);
    setStoresError(null);
  }, [state.profile.selectedZone.id, radiusMeters]);

  const filteredRecipes = useMemo(() => {
    return ECONOMIC_RECIPES.filter((r) => {
      if (mealFilter !== 'Todos' && r.mealTime !== mealFilter) return false;
      if (onlyBudgetFriendly && budgetSummary.dailyRecommendedSpend > 0) {
        const perServing = r.estimatedTotalCost / r.servings;
        if (perServing > budgetSummary.dailyRecommendedSpend * 0.65) return false;
      }
      return true;
    });
  }, [mealFilter, onlyBudgetFriendly, budgetSummary.dailyRecommendedSpend]);

  const openRecipeModal = (recipe: Recipe) => {
    setSelectedRecipe(recipe);
    setOwnedIngredients({});
  };

  const missingRecipeIngredients = useMemo(() => {
    if (!selectedRecipe) return [];
    return selectedRecipe.ingredients.filter((ing) => !ownedIngredients[ing.id]);
  }, [selectedRecipe, ownedIngredients]);

  const missingRecipeCost = useMemo(() => {
    return roundCurrency(
      missingRecipeIngredients.reduce((sum, ing) => sum + ing.estimatedCost, 0)
    );
  }, [missingRecipeIngredients]);

  const handleAddMissingToShopping = () => {
    if (!selectedRecipe || missingRecipeIngredients.length === 0) return;
    addShoppingItems(
      missingRecipeIngredients.map((ing) => ({
        name: ing.name,
        quantity: ing.quantity,
        estimatedPrice: ing.estimatedCost,
        fromRecipe: selectedRecipe.title,
      }))
    );
    setSelectedRecipe(null);
  };

  // Lista de compras cálculos
  const shoppingTotals = useMemo(() => {
    const pending = roundCurrency(
      state.shoppingList.filter((i) => !i.purchased).reduce((s, i) => s + i.estimatedPrice, 0)
    );
    const purchased = roundCurrency(
      state.shoppingList.filter((i) => i.purchased).reduce((s, i) => s + i.estimatedPrice, 0)
    );
    return {
      pending,
      purchased,
      purchasedCount: state.shoppingList.filter((i) => i.purchased).length,
    };
  }, [state.shoppingList]);

  const handleAddManualShoppingItem = (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(newShopPrice) || 0;
    if (!newShopName.trim() || price < 0) {
      notify('Escribe el nombre del producto y un precio válido.', 'error');
      return;
    }
    addShoppingItems([
      {
        name: newShopName.trim(),
        quantity: newShopQty.trim() || '1 pza',
        estimatedPrice: price,
      },
    ]);
    setNewShopName('');
    setNewShopQty('');
    setNewShopPrice('');
  };

  // Ubicación y Overpass API
  const handleRequestLocation = async () => {
    setGeoLoading(true);
    setGeoError(null);
    try {
      const coords = await requestBrowserGeolocation();
      const zone = await reverseGeocodeCity(coords.lat, coords.lon);
      setSelectedZone(zone);
    } catch (err) {
      setGeoError(err instanceof Error ? err.message : 'No fue posible obtener la ubicación.');
    } finally {
      setGeoLoading(false);
    }
  };

  const handleSearchCity = async (e: React.FormEvent) => {
    e.preventDefault();
    if (citySearch.trim().length < 2) return;
    setSearchingCity(true);
    try {
      const found = await searchMexicanCity(citySearch);
      setCityResults(found);
      if (found.length === 0) {
        notify('No se encontraron ciudades con ese nombre en México.', 'info');
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Error al buscar ciudad.', 'error');
    } finally {
      setSearchingCity(false);
    }
  };

  const handleLoadNearbyStores = async () => {
    setStoresLoading(true);
    setStoresError(null);
    try {
      const zone = state.profile.selectedZone;
      const result = await fetchNearbyFoodStores(zone.lat, zone.lon, radiusMeters, zone.id);
      setStoresResult(result);
      if (result.stores.length === 0) {
        setStoresError(
          'OpenStreetMap no devolvió comercios etiquetados en ese radio. Intenta ampliar el radio a 5 km.'
        );
      }
    } catch (err) {
      setStoresError(
        err instanceof Error
          ? `${err.message} Puedes seguir registrando y comparando precios manualmente.`
          : 'No se pudo consultar OpenStreetMap en este momento.'
      );
    } finally {
      setStoresLoading(false);
    }
  };

  const combinedPrices = useMemo(() => {
    const all = [...state.customPrices, ...REFERENCE_PRICE_RECORDS];
    if (productFilter === 'all') return all;
    return all.filter((p) => p.productId === productFilter);
  }, [state.customPrices, productFilter]);

  const cheapestByProduct = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of [...state.customPrices, ...REFERENCE_PRICE_RECORDS]) {
      const curr = map.get(p.productId);
      if (curr === undefined || p.price < curr) {
        map.set(p.productId, p.price);
      }
    }
    return map;
  }, [state.customPrices]);

  const handleSaveCustomPrice = (e: React.FormEvent) => {
    e.preventDefault();
    const numeric = Number(priceAmount);
    const catalogItem = BASIC_PRODUCTS_CATALOG.find((p) => p.productId === priceProductId);
    if (!catalogItem || !priceStoreName.trim() || !Number.isFinite(numeric) || numeric <= 0) {
      notify('Selecciona un producto, escribe el establecimiento e ingresa un precio > $0.', 'error');
      return;
    }

    addOrUpdateCustomPrice({
      productId: catalogItem.productId,
      productName: catalogItem.productName,
      unit: catalogItem.unit,
      category: catalogItem.category,
      storeName: priceStoreName.trim(),
      city: state.profile.selectedZone.city,
      price: numeric,
      sourceType: priceSource,
      updatedAt: today,
      notes: priceNotes.trim() || undefined,
    });
    setPriceAmount('');
    setPriceNotes('');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">
            Alimentación y precios locales
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Comidas económicas y nutritivas para estudiantes foráneos, lista de compras y precios de tu zona.
          </p>
        </div>
      </div>

      {/* Sub-navegación */}
      <div className="inline-flex flex-wrap gap-1.5 rounded-2xl bg-slate-200/60 p-1.5">
        <button
          type="button"
          onClick={() => setTab('recipes')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === 'recipes'
              ? 'bg-white text-brand-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Utensils className="w-4 h-4" />
          Comidas económicas
        </button>
        <button
          type="button"
          onClick={() => setTab('shopping')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === 'shopping'
              ? 'bg-white text-brand-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ListChecks className="w-4 h-4" />
          Lista de compras
          {state.shoppingList.length > 0 && (
            <span className="rounded-full bg-brand-100 text-brand-800 px-2 py-0.5 text-xs font-bold">
              {state.shoppingList.length}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('prices')}
          className={`flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition-all ${
            tab === 'prices'
              ? 'bg-white text-brand-700 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <MapPin className="w-4 h-4" />
          Precios de la zona
        </button>
      </div>

      {/* TAB 1: RECETAS ECONÓMICAS */}
      {tab === 'recipes' && (
        <div className="space-y-5">
          {/* Nota de bienestar nutricional */}
          <div className="rounded-2xl border border-brand-200 bg-brand-50/60 p-4 flex items-start gap-3">
            <Sparkles className="w-5 h-5 text-brand-700 shrink-0 mt-0.5" />
            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              <strong className="text-slate-900">Equilibrio sin restricciones:</strong> Todas las
              opciones combinan proteína, cereal o leguminosa y verduras accesibles. Ahorrar en
              comida significa comprar inteligente y cocinar práctico, nunca saltarte comidas.
            </p>
          </div>

          {/* Filtros de comidas */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {(['Todos', 'Desayuno', 'Comida', 'Cena'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMealFilter(m)}
                  className={`rounded-xl px-3.5 py-2 text-xs font-bold transition-colors ${
                    mealFilter === m
                      ? 'bg-brand-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer bg-white border border-slate-200 rounded-xl px-3.5 py-2">
              <input
                type="checkbox"
                checked={onlyBudgetFriendly}
                onChange={(e) => setOnlyBudgetFriendly(e.target.checked)}
                className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
              />
              Ajustadas a mi disponible diario ({formatMXN(budgetSummary.dailyRecommendedSpend)})
            </label>
          </div>

          {/* Grid de recetas */}
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {filteredRecipes.map((recipe) => {
              const perServing = roundCurrency(recipe.estimatedTotalCost / recipe.servings);
              return (
                <article
                  key={recipe.id}
                  className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card flex flex-col justify-between hover:shadow-soft transition-shadow"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-lg bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                        {recipe.mealTime}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5" /> {recipe.prepMinutes} min
                      </span>
                    </div>

                    <h3 className="mt-3 text-base font-bold text-slate-900 leading-snug">
                      {recipe.title}
                    </h3>
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {recipe.summary}
                    </p>
                    <p className="mt-2 text-[11px] font-medium text-brand-800 bg-brand-50/70 rounded-lg px-2.5 py-1 inline-block">
                      {recipe.nutritionBalance}
                    </p>
                  </div>

                  <div className="mt-4 pt-4 border-t border-slate-100">
                    <div className="flex items-center justify-between text-xs mb-3">
                      <span className="text-slate-500 inline-flex items-center gap-1">
                        <Users className="w-3.5 h-3.5" /> {recipe.servings}{' '}
                        {recipe.servings === 1 ? 'porción' : 'porciones'}
                      </span>
                      <div className="text-right">
                        <span className="block font-extrabold text-slate-900 text-sm">
                          {formatMXN(perServing)} / porción
                        </span>
                        <span className="text-[11px] text-slate-400">
                          Total est. {formatMXN(recipe.estimatedTotalCost)}
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => openRecipeModal(recipe)}
                      className="w-full rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 transition-colors"
                    >
                      Ver ingredientes y preparación
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: LISTA DE COMPRAS */}
      {tab === 'shopping' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-base font-bold text-slate-900">Mi lista de compras semanal</h2>
                <p className="text-xs text-slate-500">
                  Marca lo que vayas poniendo en tu carrito y ajusta el precio real que pagaste.
                </p>
              </div>
              {shoppingTotals.purchasedCount > 0 && (
                <button
                  type="button"
                  onClick={clearPurchasedShoppingItems}
                  className="text-xs font-semibold text-slate-500 hover:text-slate-800"
                >
                  Limpiar comprados
                </button>
              )}
            </div>

            {/* Agregar manual */}
            <form onSubmit={handleAddManualShoppingItem} className="grid grid-cols-1 sm:grid-cols-12 gap-2">
              <input
                type="text"
                placeholder="Producto (ej. Huevo blanco)"
                value={newShopName}
                onChange={(e) => setNewShopName(e.target.value)}
                className="sm:col-span-5 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
              />
              <input
                type="text"
                placeholder="Cantidad (ej. 1 kg)"
                value={newShopQty}
                onChange={(e) => setNewShopQty(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min="0"
                step="1"
                placeholder="Precio est. $"
                value={newShopPrice}
                onChange={(e) => setNewShopPrice(e.target.value)}
                className="sm:col-span-3 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm focus:border-brand-500 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                aria-label="Agregar producto a lista"
                className="sm:col-span-1 rounded-xl bg-brand-600 text-white hover:bg-brand-700 flex items-center justify-center py-2"
              >
                <Plus className="w-4 h-4" />
              </button>
            </form>

            {state.shoppingList.length === 0 ? (
              <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-8 text-center">
                <p className="text-sm font-semibold text-slate-700">Tu lista está vacía</p>
                <p className="text-xs text-slate-500 mt-1">
                  Agrega productos arriba o envía ingredientes faltantes desde cualquier receta económica.
                </p>
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {state.shoppingList.map((item) => (
                  <div
                    key={item.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <button
                        type="button"
                        onClick={() => toggleShoppingItem(item.id)}
                        className={`w-6 h-6 rounded-lg border flex items-center justify-center transition-colors ${
                          item.purchased
                            ? 'bg-brand-600 border-brand-600 text-white'
                            : 'border-slate-300 text-transparent hover:border-brand-500'
                        }`}
                        aria-label={`Marcar ${item.name}`}
                      >
                        <Check className="w-3.5 h-3.5" />
                      </button>
                      <div className="min-w-0">
                        <p
                          className={`text-sm font-semibold ${
                            item.purchased ? 'line-through text-slate-400' : 'text-slate-900'
                          }`}
                        >
                          {item.name}
                        </p>
                        <p className="text-xs text-slate-500">
                          {item.quantity}
                          {item.fromRecipe ? ` · Para: ${item.fromRecipe}` : ''}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs text-slate-400">$</span>
                      <input
                        type="number"
                        min="0"
                        step="1"
                        aria-label={`Precio de ${item.name}`}
                        value={item.estimatedPrice}
                        onChange={(e) =>
                          updateShoppingItemPrice(item.id, Number(e.target.value) || 0)
                        }
                        className="w-20 rounded-lg border border-slate-200 px-2 py-1 text-xs font-semibold text-right"
                      />
                      <button
                        type="button"
                        onClick={() => deleteShoppingItem(item.id)}
                        aria-label={`Eliminar ${item.name}`}
                        className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-3">
              <div className="flex items-center gap-2">
                <ShoppingBag className="w-5 h-5 text-brand-600" />
                <h3 className="text-base font-bold text-slate-900">Resumen de despensa</h3>
              </div>

              <div className="space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>Por comprar:</span>
                  <span className="font-bold text-slate-900">
                    {formatMXN(shoppingTotals.pending)}
                  </span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>En carrito (marcados):</span>
                  <span className="font-bold text-brand-700">
                    {formatMXN(shoppingTotals.purchased)}
                  </span>
                </div>
              </div>

              <button
                type="button"
                disabled={shoppingTotals.purchasedCount === 0 || shoppingTotals.purchased <= 0}
                onClick={convertPurchasedShoppingToExpense}
                className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
              >
                Registrar comprados como gasto ({formatMXN(shoppingTotals.purchased)})
              </button>
              <p className="text-[11px] text-slate-500">
                Esto crea automáticamente un gasto en la categoría <strong>Alimentación</strong> y
                limpia los artículos ya comprados.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PRECIOS DE LA ZONA */}
      {tab === 'prices' && (
        <div className="space-y-6">
          {/* Aviso de transparencia */}
          <div className="rounded-2xl border border-sky-200 bg-sky-50/70 p-4 flex items-start gap-3">
            <Info className="w-5 h-5 text-sky-700 shrink-0 mt-0.5" />
            <div className="text-xs text-slate-700 space-y-1 leading-relaxed">
              <p className="font-bold text-slate-900">
                Transparencia de datos y fuentes de precios
              </p>
              <p>
                Los comercios cercanos se consultan en vivo desde{' '}
                <strong>OpenStreetMap (Nominatim y Overpass API)</strong> cuando tienes conexión. Los precios
                base sin captura propia se muestran claramente como{' '}
                <strong>Estimado (referencia)</strong> porque PROFECO QQP no ofrece una API REST
                pública en tiempo real directa para navegador. Puedes consultar los precios oficiales
                vigentes de Tampico/Ciudad Madero en{' '}
                <a
                  href="https://qqp.profeco.gob.mx"
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-sky-800 underline inline-flex items-center gap-0.5"
                >
                  qqp.profeco.gob.mx <ExternalLink className="w-3 h-3" />
                </a>{' '}
                y registrar tus precios reales aquí abajo.
              </p>
            </div>
          </div>

          {/* Selección de ubicación y consulta de establecimientos */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <div className="lg:col-span-5 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
              <div>
                <h2 className="text-base font-bold text-slate-900">Tu ciudad o zona</h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  Zona activa: <strong className="text-slate-800">{state.profile.selectedZone.name}</strong>
                </p>
              </div>

              <button
                type="button"
                onClick={handleRequestLocation}
                disabled={geoLoading}
                className="w-full flex items-center justify-center gap-2 rounded-xl border border-brand-200 bg-brand-50 px-4 py-2.5 text-xs font-bold text-brand-800 hover:bg-brand-100 transition-colors"
              >
                <LocateFixed className="w-4 h-4" />
                {geoLoading ? 'Solicitando ubicación...' : 'Usar mi ubicación actual (opcional)'}
              </button>
              {geoError && <p className="text-xs text-amber-700">{geoError}</p>}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Seleccionar zona manualmente
                </label>
                <select
                  value={
                    PRESET_ZONES.some((z) => z.id === state.profile.selectedZone.id)
                      ? state.profile.selectedZone.id
                      : ''
                  }
                  onChange={(e) => {
                    const found = PRESET_ZONES.find((z) => z.id === e.target.value);
                    if (found) setSelectedZone(found);
                  }}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                >
                  <option value="" disabled>
                    Elige una zona predefinida...
                  </option>
                  {PRESET_ZONES.map((z) => (
                    <option key={z.id} value={z.id}>
                      {z.name}
                    </option>
                  ))}
                </select>
              </div>

              <form onSubmit={handleSearchCity} className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">
                  O busca otra ciudad de México
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder="Ej. Veracruz, Saltillo, León..."
                    value={citySearch}
                    onChange={(e) => setCitySearch(e.target.value)}
                    className="flex-1 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                  />
                  <button
                    type="submit"
                    disabled={searchingCity}
                    className="rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    <Search className="w-4 h-4" />
                  </button>
                </div>
                {cityResults.length > 0 && (
                  <div className="rounded-xl border border-slate-200 divide-y divide-slate-100 max-h-40 overflow-y-auto">
                    {cityResults.map((z) => (
                      <button
                        key={z.id}
                        type="button"
                        onClick={() => {
                          setSelectedZone(z);
                          setCityResults([]);
                        }}
                        className="w-full text-left px-3 py-2 text-xs hover:bg-slate-50"
                      >
                        {z.name}
                      </button>
                    ))}
                  </div>
                )}
              </form>
            </div>

            {/* Comercios cercanos OSM */}
            <div className="lg:col-span-7 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Establecimientos cercanos ({state.profile.selectedZone.city})
                  </h2>
                  <p className="text-xs text-slate-500">
                    {storesResult
                      ? `Última consulta: ${new Date(storesResult.fetchedAt).toLocaleString('es-MX')} (${
                          storesResult.fromCache ? 'caché local' : storesResult.sourceLabel
                        })`
                      : 'Consulta supermercados, mercados y tienditas reales desde OpenStreetMap.'}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <select
                    aria-label="Radio de búsqueda"
                    value={radiusMeters}
                    onChange={(e) => setRadiusMeters(Number(e.target.value))}
                    className="rounded-xl border border-slate-200 px-2.5 py-1.5 text-xs font-semibold"
                  >
                    <option value={2000}>2 km</option>
                    <option value={3000}>3 km</option>
                    <option value={5000}>5 km</option>
                  </select>
                  <button
                    type="button"
                    onClick={handleLoadNearbyStores}
                    disabled={storesLoading}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-50"
                  >
                    <RefreshCw className={`w-3.5 h-3.5 ${storesLoading ? 'animate-spin' : ''}`} />
                    {storesLoading ? 'Consultando...' : 'Buscar cercanos'}
                  </button>
                </div>
              </div>

              {storesError && (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                  {storesError}
                </div>
              )}

              {!storesResult || storesResult.stores.length === 0 ? (
                <div className="rounded-xl bg-slate-50 border border-dashed border-slate-200 p-7 text-center">
                  <Store className="w-7 h-7 text-slate-400 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-700">
                    Sin establecimientos consultados todavía
                  </p>
                  <p className="text-xs text-slate-500 mt-1">
                    Presiona &ldquo;Buscar cercanos&rdquo; para consultar comercios reales alrededor de{' '}
                    {state.profile.selectedZone.city}.
                  </p>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-64 overflow-y-auto pr-1 scrollbar-thin">
                  {storesResult.stores.map((store) => (
                    <div
                      key={store.id}
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-3 flex items-start justify-between gap-2"
                    >
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-slate-900 truncate">{store.name}</p>
                        <p className="text-[11px] text-slate-500">{store.categoryLabel}</p>
                        {store.address && (
                          <p className="text-[11px] text-slate-400 truncate mt-0.5">
                            {store.address}
                          </p>
                        )}
                      </div>
                      <div className="text-right shrink-0 space-y-1">
                        <span className="block text-[11px] font-bold text-brand-700">
                          {store.distanceKm} km
                        </span>
                        <div className="flex items-center gap-1.5 justify-end">
                          <button
                            type="button"
                            onClick={() => setPriceStoreName(store.name)}
                            className="text-[10px] font-semibold text-slate-600 hover:text-brand-700 underline"
                          >
                            Usar tienda
                          </button>
                          <a
                            href={store.osmUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="text-slate-400 hover:text-slate-700"
                            title="Ver en OpenStreetMap"
                          >
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Capturar precio real y comparador */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            <form
              onSubmit={handleSaveCustomPrice}
              className="lg:col-span-4 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-3.5 h-fit"
            >
              <h2 className="text-base font-bold text-slate-900">Registrar o actualizar precio</h2>
              <p className="text-xs text-slate-500">
                Anota precios reales que viste en tienda o verificaste en PROFECO QQP para comparar opciones económicas.
              </p>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Producto</label>
                <select
                  value={priceProductId}
                  onChange={(e) => setPriceProductId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                >
                  {BASIC_PRODUCTS_CATALOG.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.productName} ({p.unit})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Establecimiento
                </label>
                <input
                  type="text"
                  placeholder="Ej. Mercado Madero, Chedraui, Tienda esquina..."
                  value={priceStoreName}
                  onChange={(e) => setPriceStoreName(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                />
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Precio (MXN)
                  </label>
                  <input
                    type="number"
                    min="0.5"
                    step="0.5"
                    placeholder="0.00"
                    value={priceAmount}
                    onChange={(e) => setPriceAmount(e.target.value)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">
                    Tipo de dato
                  </label>
                  <select
                    value={priceSource}
                    onChange={(e) => setPriceSource(e.target.value as PriceSourceType)}
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold"
                  >
                    <option value="user">Ingresado por ti</option>
                    <option value="verified">Verificado manualmente</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">
                  Nota opcional
                </label>
                <input
                  type="text"
                  placeholder="Ej. Oferta de martes, bolsa 900g..."
                  value={priceNotes}
                  onChange={(e) => setPriceNotes(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Guardar precio
              </button>
            </form>

            {/* Tabla comparativa */}
            <div className="lg:col-span-8 rounded-2xl border border-slate-200/80 bg-white p-5 shadow-card space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900">Comparador de precios</h2>
                  <p className="text-xs text-slate-500">
                    Diferenciando claramente estimaciones de referencia, precios capturados y verificados.
                  </p>
                </div>
                <select
                  aria-label="Filtrar por producto"
                  value={productFilter}
                  onChange={(e) => setProductFilter(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-1.5 text-xs font-semibold"
                >
                  <option value="all">Todos los básicos</option>
                  {BASIC_PRODUCTS_CATALOG.map((p) => (
                    <option key={p.productId} value={p.productId}>
                      {p.productName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="divide-y divide-slate-100">
                {combinedPrices.map((record) => {
                  const isCheapest = cheapestByProduct.get(record.productId) === record.price;
                  const sourceBadge =
                    record.sourceType === 'verified'
                      ? {
                          label: 'Verificado manualmente',
                          cls: 'bg-brand-50 text-brand-700 border-brand-200',
                        }
                      : record.sourceType === 'user'
                        ? {
                            label: 'Ingresado por ti',
                            cls: 'bg-sky-50 text-sky-700 border-sky-200',
                          }
                        : {
                            label: 'Estimado (referencia)',
                            cls: 'bg-amber-50 text-amber-800 border-amber-200',
                          };

                  const isCustom = !record.id.startsWith('ref-');

                  return (
                    <div
                      key={record.id}
                      className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="text-sm font-bold text-slate-900">
                            {record.productName}
                          </span>
                          <span className="text-xs text-slate-400">({record.unit})</span>
                          {isCheapest && (
                            <span className="rounded-full bg-brand-600 px-2 py-0.5 text-[10px] font-bold text-white">
                              Opción más económica
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-slate-600 mt-0.5">
                          {record.storeName} · {record.city}
                        </p>
                        <div className="flex flex-wrap items-center gap-2 mt-1">
                          <span
                            className={`inline-block rounded-md border px-2 py-0.5 text-[10px] font-bold ${sourceBadge.cls}`}
                          >
                            {sourceBadge.label}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            Actualizado: {record.updatedAt}
                          </span>
                        </div>
                        {record.notes && (
                          <p className="text-[11px] text-slate-500 mt-1">{record.notes}</p>
                        )}
                      </div>

                      <div className="flex items-center gap-2 self-end sm:self-center">
                        <span className="text-base font-extrabold text-slate-900">
                          {formatMXN(record.price)}
                        </span>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() => deleteCustomPrice(record.id)}
                            aria-label="Eliminar precio capturado"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLE DE RECETA */}
      {selectedRecipe && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/40 backdrop-blur-[2px] p-0 sm:p-4 animate-fade-in"
        >
          <div className="w-full sm:max-w-2xl rounded-t-3xl sm:rounded-2xl bg-white p-6 shadow-xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-slide-up">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="rounded-lg bg-brand-50 border border-brand-200 px-2.5 py-0.5 text-[11px] font-bold text-brand-700">
                  {selectedRecipe.mealTime} · {selectedRecipe.prepMinutes} min ·{' '}
                  {selectedRecipe.servings}{' '}
                  {selectedRecipe.servings === 1 ? 'porción' : 'porciones'}
                </span>
                <h2 className="mt-2 text-xl font-extrabold text-slate-900">
                  {selectedRecipe.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">{selectedRecipe.nutritionBalance}</p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedRecipe(null)}
                className="rounded-xl p-2 text-slate-400 hover:bg-slate-100"
                aria-label="Cerrar receta"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              {/* Checklist "¿Qué ingredientes ya tengo?" */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                  <h3 className="text-sm font-bold text-slate-900">
                    Ingredientes (marca los que ya tienes en casa)
                  </h3>
                  <span className="text-xs font-bold text-brand-700">
                    Costo faltante estimado: {formatMXN(missingRecipeCost)}
                  </span>
                </div>

                <div className="rounded-xl border border-slate-200 divide-y divide-slate-100">
                  {selectedRecipe.ingredients.map((ing) => {
                    const checked = Boolean(ownedIngredients[ing.id]);
                    return (
                      <label
                        key={ing.id}
                        className="flex items-start justify-between gap-3 p-3 cursor-pointer hover:bg-slate-50"
                      >
                        <div className="flex items-start gap-2.5">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={(e) =>
                              setOwnedIngredients((prev) => ({
                                ...prev,
                                [ing.id]: e.target.checked,
                              }))
                            }
                            className="mt-0.5 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                          />
                          <div>
                            <p
                              className={`text-sm font-semibold ${
                                checked ? 'line-through text-slate-400' : 'text-slate-900'
                              }`}
                            >
                              {ing.name}{' '}
                              <span className="font-normal text-slate-500">({ing.quantity})</span>
                            </p>
                            {ing.alternative && (
                              <p className="text-[11px] text-brand-700 mt-0.5">
                                Alternativa económica: {ing.alternative}
                              </p>
                            )}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-slate-700 shrink-0">
                          ~{formatMXN(ing.estimatedCost)}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Preparación */}
              <div>
                <h3 className="text-sm font-bold text-slate-900 mb-2">Preparación paso a paso</h3>
                <ol className="space-y-2 list-decimal list-inside text-sm text-slate-700">
                  {selectedRecipe.steps.map((step, idx) => (
                    <li key={idx} className="leading-relaxed">
                      {step}
                    </li>
                  ))}
                </ol>
              </div>

              <div className="rounded-xl bg-amber-50/70 border border-amber-200 p-3 text-xs text-amber-950">
                <strong>Tip estudiantil:</strong> {selectedRecipe.tips}
              </div>

              <div className="flex flex-wrap justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setSelectedRecipe(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Cerrar
                </button>
                <button
                  type="button"
                  disabled={missingRecipeIngredients.length === 0}
                  onClick={handleAddMissingToShopping}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-700 disabled:opacity-40"
                >
                  Agregar {missingRecipeIngredients.length} faltante(s) a lista de compras
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
