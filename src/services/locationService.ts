import { LocationZone } from '../types';

export function requestBrowserGeolocation(): Promise<{ lat: number; lon: number }> {
  return new Promise((resolve, reject) => {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      reject(new Error('Tu navegador no admite geolocalización o fue bloqueada.'));
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        resolve({
          lat: position.coords.latitude,
          lon: position.coords.longitude,
        });
      },
      (error) => {
        if (error.code === error.PERMISSION_DENIED) {
          reject(
            new Error(
              'Permiso de ubicación denegado. Puedes seleccionar tu ciudad manualmente sin problema.'
            )
          );
          return;
        }
        reject(new Error('No se pudo obtener tu ubicación actual. Selecciona una ciudad manualmente.'));
      },
      {
        enableHighAccuracy: false,
        timeout: 10000,
        maximumAge: 300000,
      }
    );
  });
}

export async function reverseGeocodeCity(lat: number, lon: number): Promise<LocationZone> {
  try {
    const url = `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lon}&accept-language=es`;
    const res = await fetch(url);
    if (!res.ok) throw new Error('Reverse geocode error');
    const data = await res.json();
    const addr = data.address ?? {};
    const city =
      addr.city || addr.town || addr.municipality || addr.village || 'Ubicación actual';
    const state = addr.state || 'México';
    return {
      id: `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
      name: `${city}, ${state} (Ubicación actual)`,
      city,
      state,
      lat,
      lon,
      isGeolocation: true,
    };
  } catch {
    return {
      id: `geo-${lat.toFixed(3)}-${lon.toFixed(3)}`,
      name: `Mi ubicación (${lat.toFixed(3)}, ${lon.toFixed(3)})`,
      city: 'Ubicación actual',
      state: 'México',
      lat,
      lon,
      isGeolocation: true,
    };
  }
}

export async function searchMexicanCity(query: string): Promise<LocationZone[]> {
  const clean = query.trim();
  if (clean.length < 2) return [];

  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&countrycodes=mx&limit=5&accept-language=es&q=${encodeURIComponent(clean)}`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error('No se pudo consultar el servicio de ciudades en este momento.');
  }
  const items = (await res.json()) as Array<{
    place_id: number;
    display_name: string;
    lat: string;
    lon: string;
    name?: string;
  }>;

  return items.map((item) => {
    const parts = item.display_name.split(',').map((s) => s.trim());
    const city = item.name || parts[0] || clean;
    const state = parts.length >= 2 ? parts[parts.length - 2] : 'México';
    return {
      id: `nom-${item.place_id}`,
      name: parts.slice(0, 3).join(', '),
      city,
      state,
      lat: Number(item.lat),
      lon: Number(item.lon),
    };
  });
}
