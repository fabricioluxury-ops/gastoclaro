import { NearbyStore } from '../types';

export interface OverpassQueryResult {
  stores: NearbyStore[];
  fetchedAt: string;
  fromCache: boolean;
  sourceLabel: string;
}

const CACHE_PREFIX = 'gastoclaro_osm_stores_v2_';

function haversineDistanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) * Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 100) / 100;
}

function mapOsmCategory(category?: string, type?: string): string {
  if (category === 'amenity' && type === 'marketplace') return 'Mercado municipal';
  switch (type) {
    case 'supermarket':
      return 'Supermercado';
    case 'greengrocer':
      return 'Frutería / Verdulería';
    case 'convenience':
      return 'Abarrotes / Tienda';
    case 'butcher':
      return 'Carnicería / Pollería';
    case 'bakery':
      return 'Panadería / Tortillería';
    default:
      return 'Comercio de alimentos';
  }
}

function buildNominatimAddress(addr?: Record<string, string>): string | undefined {
  if (!addr) return undefined;
  const road = addr.road || addr.pedestrian;
  const house = addr.house_number;
  const suburb = addr.suburb || addr.neighbourhood || addr.quarter;
  const parts = [road ? (house ? `${road} #${house}` : road) : undefined, suburb].filter(
    Boolean
  );
  return parts.length > 0 ? parts.join(', ') : undefined;
}

export function getCachedNearbyStores(
  zoneId: string,
  radiusMeters: number
): OverpassQueryResult | null {
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${zoneId}_${radiusMeters}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as OverpassQueryResult;
    if (!Array.isArray(parsed.stores)) return null;
    return { ...parsed, fromCache: true };
  } catch {
    return null;
  }
}

async function queryNominatimBounded(
  lat: number,
  lon: number,
  radiusMeters: number
): Promise<NearbyStore[]> {
  // 1 grado de latitud ≈ 111.32 km
  const degDelta = Math.max(0.015, radiusMeters / 111320);
  const viewbox = `${lon - degDelta},${lat + degDelta},${lon + degDelta},${lat - degDelta}`;
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&accept-language=es&q=${encodeURIComponent(
    '[supermarket]'
  )}&viewbox=${viewbox}&bounded=1&limit=25`;

  const res = await fetch(url, {
    signal: AbortSignal.timeout(9000),
  });
  if (!res.ok) {
    throw new Error(`El servidor de mapas respondió con estado ${res.status}.`);
  }

  const items = (await res.json()) as Array<{
    place_id: number;
    osm_type?: string;
    osm_id?: number;
    name?: string;
    display_name: string;
    lat: string;
    lon: string;
    category?: string;
    type?: string;
    address?: Record<string, string>;
  }>;

  const seen = new Set<string>();
  const stores: NearbyStore[] = [];

  for (const item of items) {
    const elLat = Number(item.lat);
    const elLon = Number(item.lon);
    if (!Number.isFinite(elLat) || !Number.isFinite(elLon)) continue;

    const name = (item.name || item.display_name.split(',')[0] || '').trim();
    if (!name) continue;

    const distanceKm = haversineDistanceKm(lat, lon, elLat, elLon);
    if (distanceKm > radiusMeters / 1000 + 1.2) continue;

    const key = `${name.toLowerCase()}-${elLat.toFixed(3)}-${elLon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    stores.push({
      id: `nom-${item.place_id}`,
      name,
      categoryLabel: mapOsmCategory(item.category, item.type),
      lat: elLat,
      lon: elLon,
      distanceKm,
      address: buildNominatimAddress(item.address),
      osmUrl: `https://www.openstreetmap.org/?mlat=${elLat}&mlon=${elLon}#map=17/${elLat}/${elLon}`,
    });
  }

  return stores.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 25);
}

async function queryOverpassFallback(
  lat: number,
  lon: number,
  radiusMeters: number
): Promise<NearbyStore[]> {
  const query = `[out:json][timeout:10];(nwr["shop"~"^(supermarket|greengrocer|convenience|butcher|bakery)$"](around:${radiusMeters},${lat},${lon});nwr["amenity"="marketplace"](around:${radiusMeters},${lat},${lon}););out center 25;`;
  const url = `https://overpass-api.de/api/interpreter?data=${encodeURIComponent(query)}`;

  const res = await fetch(url, { signal: AbortSignal.timeout(10000) });
  if (!res.ok) {
    throw new Error(`El servidor Overpass respondió con estado ${res.status}.`);
  }

  const json = (await res.json()) as {
    elements?: Array<{
      id: number;
      type: string;
      lat?: number;
      lon?: number;
      center?: { lat: number; lon: number };
      tags?: Record<string, string>;
    }>;
  };

  const seen = new Set<string>();
  const stores: NearbyStore[] = [];

  for (const el of json.elements ?? []) {
    const tags = el.tags ?? {};
    const name = tags.name?.trim();
    if (!name) continue;

    const elLat = el.lat ?? el.center?.lat;
    const elLon = el.lon ?? el.center?.lon;
    if (typeof elLat !== 'number' || typeof elLon !== 'number') continue;

    const key = `${name.toLowerCase()}-${elLat.toFixed(3)}-${elLon.toFixed(3)}`;
    if (seen.has(key)) continue;
    seen.add(key);

    stores.push({
      id: `${el.type}-${el.id}`,
      name,
      categoryLabel: mapOsmCategory(
        tags.amenity === 'marketplace' ? 'amenity' : 'shop',
        tags.amenity === 'marketplace' ? 'marketplace' : tags.shop
      ),
      lat: elLat,
      lon: elLon,
      distanceKm: haversineDistanceKm(lat, lon, elLat, elLon),
      address: tags['addr:street']
        ? `${tags['addr:street']}${tags['addr:housenumber'] ? ` #${tags['addr:housenumber']}` : ''}`
        : undefined,
      osmUrl: `https://www.openstreetmap.org/?mlat=${elLat}&mlon=${elLon}#map=17/${elLat}/${elLon}`,
    });
  }

  return stores.sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 25);
}

export async function fetchNearbyFoodStores(
  lat: number,
  lon: number,
  radiusMeters = 3000,
  zoneId = 'custom'
): Promise<OverpassQueryResult> {
  let stores: NearbyStore[] = [];
  let sourceLabel = 'OpenStreetMap (Nominatim)';

  try {
    stores = await queryNominatimBounded(lat, lon, radiusMeters);
  } catch (err) {
    // Si Nominatim falla por red/límite, intenta Overpass como respaldo
    try {
      stores = await queryOverpassFallback(lat, lon, radiusMeters);
      sourceLabel = 'OpenStreetMap (Overpass API)';
    } catch {
      if (err instanceof Error && (err.name === 'AbortError' || err.message.includes('aborted'))) {
        throw new Error('La consulta a OpenStreetMap tardó demasiado en responder.');
      }
      if (err instanceof TypeError) {
        throw new Error('No hubo conexión con el servicio de mapas OpenStreetMap.');
      }
      throw err instanceof Error ? err : new Error('Error de red al consultar mapas.');
    }
  }

  const result: OverpassQueryResult = {
    stores,
    fetchedAt: new Date().toISOString(),
    fromCache: false,
    sourceLabel,
  };

  try {
    window.localStorage.setItem(
      `${CACHE_PREFIX}${zoneId}_${radiusMeters}`,
      JSON.stringify(result)
    );
  } catch {
    // Ignorar si localStorage está lleno
  }

  return result;
}
