import {
  ArrowDown,
  ArrowUp,
  LocateFixed,
  MapPin,
  Pin,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import {useEffect, useState} from 'react';
import {reverseGeocode, searchCities} from '../services/weatherApi';
import type {WeatherForecast, WeatherLocation} from '../types/weather';
import {describeWmoCode} from '../utils/wmo';
import {WeatherIcon} from './WeatherIcon';

interface CityManagerProps {
  mode: 'sidebar' | 'page';
  favorites: WeatherLocation[];
  activeLocation: WeatherLocation;
  cacheMap: Record<string, WeatherForecast>;
  isOnline: boolean;
  onSelectLocation: (loc: WeatherLocation) => void;
  onToggleFavorite: (loc: WeatherLocation) => void;
  onSetPrimary: (id: string) => void;
  onMoveFavorite: (id: string, direction: 'up' | 'down') => void;
}

export function CityManager({
  mode,
  favorites,
  activeLocation,
  cacheMap,
  isOnline,
  onSelectLocation,
  onToggleFavorite,
  onSetPrimary,
  onMoveFavorite,
}: CityManagerProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<WeatherLocation[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [isLocating, setIsLocating] = useState(false);
  const [geoError, setGeoError] = useState<string | null>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setResults([]);
      setSearchError(null);
      setIsSearching(false);
      return;
    }

    if (!isOnline) {
      setResults([]);
      setSearchError('Sin conexión. Puedes cambiar entre tus ciudades favoritas.');
      return;
    }

    const controller = new AbortController();
    setIsSearching(true);
    setSearchError(null);

    const timer = window.setTimeout(async () => {
      try {
        const items = await searchCities(trimmed, controller.signal);
        setResults(items);
        if (items.length === 0) {
          setSearchError('No se encontraron localidades con ese nombre.');
        }
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          setSearchError('No se pudo completar la búsqueda.');
        }
      } finally {
        setIsSearching(false);
      }
    }, 300);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [query, isOnline]);

  const handleUseMyLocation = () => {
    if (!navigator.geolocation) {
      setGeoError('Tu navegador no admite geolocalización.');
      return;
    }

    setIsLocating(true);
    setGeoError(null);

    navigator.geolocation.getCurrentPosition(
      async (position) => {
        try {
          const {latitude, longitude} = position.coords;
          const loc = await reverseGeocode(latitude, longitude);
          onSelectLocation(loc);
          setQuery('');
          setResults([]);
        } catch {
          setGeoError('No se pudo obtener tu localidad.');
        } finally {
          setIsLocating(false);
        }
      },
      (error) => {
        setIsLocating(false);
        if (error.code === error.PERMISSION_DENIED) {
          setGeoError('Permiso de ubicación denegado.');
        } else {
          setGeoError('No fue posible obtener la ubicación actual.');
        }
      },
      {enableHighAccuracy: false, timeout: 10000, maximumAge: 300000},
    );
  };

  const favoriteIds = new Set(favorites.map((f) => f.id));

  return (
    <div className="flex flex-col gap-5">
      {/* Search + GPS controls */}
      <div className="flex flex-col gap-2.5">
        <div className="relative flex items-center">
          <Search
            className="pointer-events-none absolute left-3.5 h-4 w-4 text-neutral-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Buscar ciudad o municipio…"
            aria-label="Buscar ciudad o municipio"
            className="min-h-[44px] w-full rounded-xl border border-neutral-200 bg-white pl-10 pr-11 text-sm text-neutral-900 placeholder:text-neutral-400 focus:border-neutral-900 focus:outline-none dark:border-neutral-800 dark:bg-[#171717] dark:text-white dark:focus:border-white"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setResults([]);
                setSearchError(null);
              }}
              aria-label="Limpiar búsqueda"
              className="absolute right-0.5 min-h-[44px] min-w-[44px] flex items-center justify-center text-neutral-400 hover:text-neutral-700 dark:hover:text-neutral-200 cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={isLocating}
          className="min-h-[44px] inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-white px-4 py-2 text-sm font-medium text-neutral-800 hover:bg-neutral-50 disabled:opacity-60 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 dark:hover:bg-neutral-800"
        >
          <LocateFixed
            className={`h-4 w-4 ${isLocating ? 'animate-pulse' : ''}`}
            aria-hidden="true"
          />
          <span>{isLocating ? 'Localizando…' : 'Mi ubicación'}</span>
        </button>

        {geoError && (
          <p className="text-xs text-rose-600 dark:text-rose-400" role="alert">
            {geoError}
          </p>
        )}
      </div>

      {/* Search results */}
      {query.trim().length >= 2 && (
        <div className="rounded-xl border border-neutral-200 bg-white divide-y divide-neutral-200 dark:border-neutral-800 dark:bg-[#171717] dark:divide-neutral-800">
          {isSearching && (
            <div className="px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400">
              Buscando localidades…
            </div>
          )}
          {!isSearching && searchError && (
            <div className="px-4 py-3 text-xs text-neutral-500 dark:text-neutral-400">
              {searchError}
            </div>
          )}
          {results.map((item) => {
            const isFav = favoriteIds.has(item.id);
            const subtitle = [item.admin1, item.country].filter(Boolean).join(' · ');
            return (
              <div
                key={item.id}
                className="flex items-center justify-between gap-2 px-3 py-2"
              >
                <button
                  type="button"
                  onClick={() => {
                    onSelectLocation(item);
                    setQuery('');
                    setResults([]);
                  }}
                  className="min-h-[44px] flex-1 text-left px-1.5 py-1 rounded-lg hover:bg-neutral-50 dark:hover:bg-neutral-800/70 transition-colors min-w-0 cursor-pointer"
                >
                  <div className="text-sm font-medium text-neutral-900 dark:text-white truncate">
                    {item.name}
                  </div>
                  {subtitle && (
                    <div className="text-xs text-neutral-500 dark:text-neutral-400 truncate">
                      {subtitle}
                    </div>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => onToggleFavorite(item)}
                  aria-label={
                    isFav
                      ? `Quitar ${item.name} de favoritas`
                      : `Añadir ${item.name} a favoritas`
                  }
                  className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg border transition-colors shrink-0 cursor-pointer ${
                    isFav
                      ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                      : 'border-neutral-200 text-neutral-600 hover:bg-neutral-50 dark:border-neutral-700 dark:text-neutral-300 dark:hover:bg-neutral-800'
                  }`}
                >
                  <Star className={`h-4 w-4 ${isFav ? 'fill-current' : ''}`} aria-hidden="true" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Favorites list */}
      <div>
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400">
            Ubicaciones favoritas ({favorites.length})
          </h2>
        </div>

        {favorites.length === 0 ? (
          <div className="rounded-xl border border-neutral-200 bg-white p-4 text-sm text-neutral-500 dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-400">
            No tienes ciudades favoritas guardadas todavía. Busca una localidad y pulsa la estrella para consultarla en un toque y sin conexión.
          </div>
        ) : (
          <div className="flex flex-col gap-2">
            {favorites.map((fav, idx) => {
              const isActive = fav.id === activeLocation.id;
              const cached = cacheMap[fav.id];
              const cachedWmo = cached
                ? describeWmoCode(cached.current.weatherCode, cached.current.isDay)
                : null;
              const subtitle = [fav.admin1, fav.country].filter(Boolean).join(' · ');

              return (
                <div
                  key={fav.id}
                  className={`flex items-center gap-1.5 rounded-xl border p-1.5 transition-colors ${
                    isActive
                      ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                      : 'border-neutral-200 bg-white text-neutral-900 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#171717] dark:text-white dark:hover:border-neutral-700'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => onSelectLocation(fav)}
                    className="min-h-[44px] flex-1 flex items-center justify-between gap-2 px-2.5 py-1.5 text-left min-w-0 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        {fav.isPrimary && (
                          <MapPin className="h-3.5 w-3.5 shrink-0 opacity-80" aria-hidden="true" />
                        )}
                        <span className="text-sm font-semibold truncate">{fav.name}</span>
                      </div>
                      {subtitle && (
                        <div
                          className={`text-xs truncate ${
                            isActive
                              ? 'text-neutral-300 dark:text-neutral-600'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {subtitle}
                        </div>
                      )}
                    </div>

                    {cached && cachedWmo && (
                      <div className="flex items-center gap-2 shrink-0">
                        <WeatherIcon
                          iconKey={cachedWmo.iconKey}
                          className={`h-4 w-4 ${isActive ? 'opacity-90' : ''}`}
                        />
                        <span className="font-mono-tabular text-sm font-semibold">
                          {Math.round(cached.current.temperature)}°
                        </span>
                      </div>
                    )}
                  </button>

                  {mode === 'page' && (
                    <div className="flex items-center gap-1 shrink-0 pr-1">
                      <button
                        type="button"
                        onClick={() => onSetPrimary(fav.id)}
                        disabled={fav.isPrimary}
                        aria-label={`Fijar ${fav.name} como ciudad principal`}
                        title={fav.isPrimary ? 'Ciudad principal' : 'Fijar como principal'}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-40 ${
                          isActive
                            ? 'hover:bg-white/15 dark:hover:bg-black/10'
                            : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <Pin className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveFavorite(fav.id, 'up')}
                        disabled={idx === 0}
                        aria-label={`Subir ${fav.name}`}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 ${
                          isActive
                            ? 'hover:bg-white/15 dark:hover:bg-black/10'
                            : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <ArrowUp className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onMoveFavorite(fav.id, 'down')}
                        disabled={idx === favorites.length - 1}
                        aria-label={`Bajar ${fav.name}`}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer disabled:opacity-30 ${
                          isActive
                            ? 'hover:bg-white/15 dark:hover:bg-black/10'
                            : 'hover:bg-neutral-100 dark:hover:bg-neutral-800'
                        }`}
                      >
                        <ArrowDown className="h-4 w-4" aria-hidden="true" />
                      </button>

                      <button
                        type="button"
                        onClick={() => onToggleFavorite(fav)}
                        aria-label={`Eliminar ${fav.name} de favoritas`}
                        className={`min-h-[44px] min-w-[44px] flex items-center justify-center rounded-lg transition-colors cursor-pointer ${
                          isActive
                            ? 'hover:bg-white/15 dark:hover:bg-black/10'
                            : 'hover:bg-neutral-100 text-neutral-500 hover:text-rose-600 dark:hover:bg-neutral-800 dark:text-neutral-400 dark:hover:text-rose-400'
                        }`}
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
