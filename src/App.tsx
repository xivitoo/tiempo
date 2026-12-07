import {
  CalendarDays,
  LocateFixed,
  MapPinned,
  Moon,
  Sun,
  SunMedium,
  Wifi,
  WifiOff,
} from 'lucide-react';
import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {BackToSuiteButton} from './components/BackToSuiteButton';
import {BrandMark} from './components/BrandMark';
import {CityManager} from './components/CityManager';
import {CurrentWeatherHero} from './components/CurrentWeatherHero';
import {DailyForecastList} from './components/DailyForecastList';
import {HourlyChart} from './components/HourlyChart';
import {KofiFloatingToast, KofiFooterButton} from './components/KofiSupport';
import {PWAInstallButton} from './components/PWAInstallButton';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  getCachedForecast,
  loadActiveLocation,
  loadFavorites,
  loadThemeMode,
  loadWeatherCacheMap,
  resolveWeatherForNow,
  saveActiveLocation,
  saveFavorites,
  saveForecastToCache,
  saveThemeMode,
} from './services/storage';
import {fetchForecast, reverseGeocode} from './services/weatherApi';
import type {AppTab, ThemeMode, WeatherForecast, WeatherLocation} from './types/weather';
import {describeWmoCode, formatRelativeAge} from './utils/wmo';

export default function App() {
  const isOnline = useOnlineStatus();

  const [theme, setTheme] = useState<ThemeMode>(() => loadThemeMode());
  const [favorites, setFavorites] = useState<WeatherLocation[]>(() => loadFavorites());
  const [activeLocation, setActiveLocation] = useState<WeatherLocation>(() =>
    loadActiveLocation(loadFavorites()),
  );
  const [cacheMap, setCacheMap] = useState<Record<string, WeatherForecast>>(() =>
    loadWeatherCacheMap(),
  );
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isLocatingMobile, setIsLocatingMobile] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [, setClockTick] = useState<number>(0);

  const prefetchedRef = useRef<boolean>(false);

  // Sync theme with <html> and localStorage
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'dark');
    saveThemeMode(theme);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute('content', theme === 'dark' ? '#0f0f0f' : '#fafafa');
    }
  }, [theme]);

  // Keep relative timestamps and offline hourly blocks updated every 60 seconds
  useEffect(() => {
    const interval = window.setInterval(() => {
      setClockTick((t) => t + 1);
    }, 60_000);
    return () => window.clearInterval(interval);
  }, []);

  // Support SearchAction URL parameter ?q=...
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    if (params.get('q')) {
      setActiveTab('cities');
    }
  }, []);

  const refreshLocationForecast = useCallback(
    async (location: WeatherLocation, signal?: AbortSignal) => {
      if (!navigator.onLine) {
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setErrorMessage(null);

      try {
        const forecast = await fetchForecast(location, signal);
        saveForecastToCache(forecast);
        setCacheMap((prev) => ({
          ...prev,
          [location.id]: forecast,
        }));
      } catch (err) {
        if ((err as Error).name !== 'AbortError') {
          const fallback = getCachedForecast(location.id);
          if (!fallback) {
            setErrorMessage(
              'No se pudo obtener la previsión meteorológica en este momento. Comprueba tu conexión e inténtalo de nuevo.',
            );
          }
        }
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  // Fetch active location forecast whenever it changes or connectivity returns
  useEffect(() => {
    saveActiveLocation(activeLocation);
    const controller = new AbortController();

    if (isOnline) {
      void refreshLocationForecast(activeLocation, controller.signal);
    } else {
      setIsLoading(false);
      setErrorMessage(null);
    }

    return () => controller.abort();
  }, [activeLocation, isOnline, refreshLocationForecast]);

  // Background prefetch favorites when online so offline mode works across all saved cities
  useEffect(() => {
    if (!isOnline || prefetchedRef.current) {
      return;
    }
    prefetchedRef.current = true;

    const staleThresholdMs = 15 * 60 * 1000;
    const toPrefetch = favorites.filter((fav) => {
      if (fav.id === activeLocation.id) {
        return false;
      }
      const existing = cacheMap[fav.id];
      return !existing || Date.now() - existing.fetchedAt > staleThresholdMs;
    });

    if (toPrefetch.length === 0) {
      return;
    }

    let cancelled = false;
    const run = async () => {
      for (const fav of toPrefetch) {
        if (cancelled || !navigator.onLine) {
          break;
        }
        try {
          const forecast = await fetchForecast(fav);
          if (!cancelled) {
            saveForecastToCache(forecast);
            setCacheMap((prev) => ({...prev, [fav.id]: forecast}));
          }
        } catch {
          // Silent background prefetch
        }
      }
    };

    const timer = window.setTimeout(() => void run(), 1200);
    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [isOnline, favorites, activeLocation.id, cacheMap]);

  const activeForecast = cacheMap[activeLocation.id] || null;
  const resolvedView = useMemo(() => {
    if (!activeForecast) {
      return null;
    }
    return resolveWeatherForNow(activeForecast, !isOnline);
  }, [activeForecast, isOnline]);

  // Dynamic SEO title, description, social tags & canonical
  useEffect(() => {
    const canonicalEl = document.querySelector('link[rel="canonical"]');
    if (canonicalEl) {
      canonicalEl.setAttribute('href', 'https://xiviot.com/tiempo/');
    }

    const defaultTitle = 'Tiempo by XivIoT – El tiempo actual y previsión por horas';
    const defaultDesc =
      'Consulta el tiempo actual, evolución por horas, índice UV y previsión de 7 días al instante. App PWA rápida, sin anuncios y con modo offline.';

    if (!resolvedView) {
      document.title = defaultTitle;
      document.querySelector('meta[name="description"]')?.setAttribute('content', defaultDesc);
      document.querySelector('meta[property="og:title"]')?.setAttribute('content', defaultTitle);
      document.querySelector('meta[property="og:description"]')?.setAttribute('content', defaultDesc);
      document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', defaultTitle);
      document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', defaultDesc);
      return;
    }

    const wmo = describeWmoCode(
      resolvedView.effectiveCurrent.weatherCode,
      resolvedView.effectiveCurrent.isDay,
    );
    const temp = Math.round(resolvedView.effectiveCurrent.temperature);
    const feels = Math.round(resolvedView.effectiveCurrent.apparentTemperature);
    const maxT = Math.round(resolvedView.todayMax);
    const minT = Math.round(resolvedView.todayMin);

    const nextTitle = `${activeLocation.name} ${temp}°C · ${wmo.label} | Tiempo by XivIoT`;
    const nextDesc = `Tiempo actual en ${activeLocation.name}: ${temp}°C (${wmo.label}), sensación térmica ${feels}°C, máxima ${maxT}°C y mínima ${minT}°C en Tiempo by XivIoT.`;

    document.title = nextTitle;
    document.querySelector('meta[name="description"]')?.setAttribute('content', nextDesc);
    document.querySelector('meta[property="og:title"]')?.setAttribute('content', nextTitle);
    document.querySelector('meta[property="og:description"]')?.setAttribute('content', nextDesc);
    document.querySelector('meta[name="twitter:title"]')?.setAttribute('content', nextTitle);
    document.querySelector('meta[name="twitter:description"]')?.setAttribute('content', nextDesc);
  }, [activeLocation.name, resolvedView]);

  const isFavorite = favorites.some((fav) => fav.id === activeLocation.id);

  const handleToggleFavorite = (loc: WeatherLocation) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.id === loc.id);
      let next: WeatherLocation[];
      if (exists) {
        next = prev.filter((f) => f.id !== loc.id);
        if (next.length > 0 && !next.some((f) => f.isPrimary)) {
          next[0] = {...next[0], isPrimary: true};
        }
      } else {
        const cleanLoc: WeatherLocation = {
          ...loc,
          isPrimary: prev.length === 0,
        };
        next = [...prev, cleanLoc];
      }
      saveFavorites(next);
      return next;
    });
  };

  const handleSetPrimary = (id: string) => {
    setFavorites((prev) => {
      const target = prev.find((f) => f.id === id);
      if (!target) {
        return prev;
      }
      const rest = prev.filter((f) => f.id !== id).map((f) => ({...f, isPrimary: false}));
      const next = [{...target, isPrimary: true}, ...rest];
      saveFavorites(next);
      return next;
    });
  };

  const handleMoveFavorite = (id: string, direction: 'up' | 'down') => {
    setFavorites((prev) => {
      const idx = prev.findIndex((f) => f.id === id);
      if (idx === -1) {
        return prev;
      }
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.length) {
        return prev;
      }
      const copy = [...prev];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      saveFavorites(copy);
      return copy;
    });
  };

  const handleSelectLocation = (loc: WeatherLocation) => {
    setActiveLocation(loc);
    if (activeTab === 'cities') {
      setActiveTab('today');
    }
  };

  const handleMobileGps = () => {
    if (!navigator.geolocation || isLocatingMobile) {
      return;
    }
    setIsLocatingMobile(true);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const loc = await reverseGeocode(pos.coords.latitude, pos.coords.longitude);
          setActiveLocation(loc);
          setActiveTab('today');
        } finally {
          setIsLocatingMobile(false);
        }
      },
      () => {
        setIsLocatingMobile(false);
        setActiveTab('cities');
      },
      {enableHighAccuracy: false, timeout: 10000, maximumAge: 300000},
    );
  };

  const statusText = useMemo(() => {
    if (!activeForecast) {
      return isOnline ? 'Online' : 'Offline · Sin datos guardados';
    }
    const age = formatRelativeAge(activeForecast.fetchedAt);
    if (isOnline) {
      return age === 'ahora mismo' ? 'Online · Actualizado' : `Online · Actualizado ${age}`;
    }
    return `Offline · Última previsión (${age})`;
  }, [activeForecast, isOnline]);

  const navItems: {id: AppTab; label: string; icon: typeof SunMedium}[] = [
    {id: 'today', label: 'Hoy', icon: SunMedium},
    {id: 'week', label: '7 días', icon: CalendarDays},
    {id: 'cities', label: 'Ciudades', icon: MapPinned},
  ];

  return (
    <div className="min-h-dvh bg-[#fafafa] text-neutral-900 dark:bg-[#0f0f0f] dark:text-neutral-100 flex flex-col lg:flex-row">
      {/* Desktop Fixed Left Sidebar */}
      <aside className="hidden lg:flex lg:w-[356px] xl:w-[376px] shrink-0 lg:sticky lg:top-0 lg:h-dvh flex-col justify-between border-r border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#171717]">
        <div className="p-5 flex flex-col gap-5 overflow-y-auto no-scrollbar flex-1">
          <div className="flex items-center justify-between gap-2 min-w-0">
            <BrandMark size="sm" />
            <BackToSuiteButton />
          </div>

          <div className="flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
              aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
              className="min-h-[44px] flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-neutral-200 bg-[#fafafa] px-3 py-2 text-xs font-medium text-neutral-700 hover:bg-neutral-100 transition-colors whitespace-nowrap cursor-pointer dark:border-neutral-800 dark:bg-[#0f0f0f] dark:text-neutral-200 dark:hover:bg-neutral-800"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Modo claro</span>
                </>
              ) : (
                <>
                  <Moon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>Modo oscuro</span>
                </>
              )}
            </button>
            <PWAInstallButton />
          </div>

          {/* Desktop 3-tab navigation */}
          <nav
            aria-label="Navegación principal"
            className="grid grid-cols-3 gap-1 rounded-xl bg-neutral-100 p-1 dark:bg-[#0f0f0f]"
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`min-h-[44px] flex items-center justify-center gap-1.5 rounded-lg px-2.5 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    isActive
                      ? 'bg-white text-neutral-900 shadow-sm dark:bg-[#171717] dark:text-white'
                      : 'text-neutral-600 hover:text-neutral-900 dark:text-neutral-400 dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>

          {/* Instant search + 1-click favorites */}
          <CityManager
            mode="sidebar"
            favorites={favorites}
            activeLocation={activeLocation}
            cacheMap={cacheMap}
            isOnline={isOnline}
            onSelectLocation={handleSelectLocation}
            onToggleFavorite={handleToggleFavorite}
            onSetPrimary={handleSetPrimary}
            onMoveFavorite={handleMoveFavorite}
          />
        </div>

        {/* Desktop Permanent Sidebar Footer */}
        <footer className="border-t border-neutral-200 p-5 flex flex-col gap-3 dark:border-neutral-800">
          <div className="flex items-center justify-between gap-2 text-xs text-neutral-500 dark:text-neutral-400">
            <span className="inline-flex items-center gap-1.5 min-w-0 truncate">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5 shrink-0 text-neutral-700 dark:text-neutral-300" aria-hidden="true" />
              ) : (
                <WifiOff className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" aria-hidden="true" />
              )}
              <span className="truncate">{statusText}</span>
            </span>
          </div>

          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
              Tiempo by XivIoT
            </span>
            <KofiFooterButton />
          </div>
        </footer>
      </aside>

      {/* Mobile Compact Sticky Header */}
      <header className="sticky top-0 z-30 flex lg:hidden h-14 items-center justify-between gap-2 border-b border-neutral-200 bg-white/95 px-3.5 backdrop-blur-md dark:border-neutral-800 dark:bg-[#171717]/95">
        <BrandMark size="sm" />
        <BackToSuiteButton compact />
      </header>

      {/* Main Content Viewport */}
      <main className="flex-1 min-w-0 pb-24 lg:pb-10">
        <div className="mx-auto w-full max-w-5xl px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8 space-y-5">
          {/* Mobile quick actions + status + 1-tap favorite cities strip */}
          <div className="lg:hidden space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 min-w-0 truncate text-xs text-neutral-500 dark:text-neutral-400">
                {isOnline ? (
                  <Wifi className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <WifiOff
                    className="h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400"
                    aria-hidden="true"
                  />
                )}
                <span className="truncate">{statusText}</span>
              </span>

              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  onClick={handleMobileGps}
                  disabled={isLocatingMobile}
                  aria-label="Usar mi ubicación actual"
                  title="Mi ubicación"
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  <LocateFixed
                    className={`h-4 w-4 ${isLocatingMobile ? 'animate-pulse' : ''}`}
                    aria-hidden="true"
                  />
                </button>

                <button
                  type="button"
                  onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
                  aria-label={theme === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'}
                  className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl border border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-200 dark:hover:bg-neutral-800"
                >
                  {theme === 'dark' ? (
                    <Sun className="h-4 w-4" aria-hidden="true" />
                  ) : (
                    <Moon className="h-4 w-4" aria-hidden="true" />
                  )}
                </button>

                <PWAInstallButton compact />
              </div>
            </div>

            {favorites.length > 0 && (
              <div
                className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar"
                role="tablist"
                aria-label="Ciudades favoritas"
              >
                {favorites.map((fav) => {
                  const isActive = fav.id === activeLocation.id;
                  const cached = cacheMap[fav.id];
                  return (
                    <button
                      key={fav.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => handleSelectLocation(fav)}
                      className={`min-h-[44px] inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? 'border-neutral-900 bg-neutral-900 text-white dark:border-white dark:bg-white dark:text-neutral-950'
                          : 'border-neutral-200 bg-white text-neutral-800 hover:border-neutral-300 dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-200 dark:hover:border-neutral-700'
                      }`}
                    >
                      <span>{fav.name}</span>
                      {cached && (
                        <span
                          className={`font-mono-tabular text-xs ${
                            isActive
                              ? 'text-neutral-300 dark:text-neutral-700'
                              : 'text-neutral-500 dark:text-neutral-400'
                          }`}
                        >
                          {Math.round(cached.current.temperature)}°
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Desktop subtle top status strip */}
          <div className="hidden lg:flex items-center justify-between gap-4 text-xs text-neutral-500 dark:text-neutral-400">
            <span>
              {activeTab === 'today' && 'Tiempo actual y evolución por horas'}
              {activeTab === 'week' && 'Previsión meteorológica de los próximos 7 días'}
              {activeTab === 'cities' && 'Buscador de localidades y gestión de favoritas'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              {isOnline ? (
                <Wifi className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <WifiOff
                  className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400"
                  aria-hidden="true"
                />
              )}
              <span>{statusText}</span>
            </span>
          </div>

          {/* Cities management tab */}
          {activeTab === 'cities' && (
            <section
              aria-label="Gestión de ciudades"
              className="rounded-2xl border border-neutral-200 bg-white p-5 sm:p-7 dark:border-neutral-800 dark:bg-[#171717]"
            >
              <div className="mb-5">
                <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-neutral-900 dark:text-white">
                  Ciudades y favoritas
                </h1>
                <p className="mt-1 text-sm text-neutral-500 dark:text-neutral-400">
                  Busca cualquier localidad, fija tu ciudad principal y conserva la última previsión disponible sin conexión.
                </p>
              </div>

              <CityManager
                mode="page"
                favorites={favorites}
                activeLocation={activeLocation}
                cacheMap={cacheMap}
                isOnline={isOnline}
                onSelectLocation={handleSelectLocation}
                onToggleFavorite={handleToggleFavorite}
                onSetPrimary={handleSetPrimary}
                onMoveFavorite={handleMoveFavorite}
              />
            </section>
          )}

          {/* Weather views (Today / 7 Days) */}
          {activeTab !== 'cities' && (
            <>
              {!resolvedView && isLoading && (
                <div className="space-y-5 animate-pulse" aria-label="Cargando previsión">
                  <div className="h-64 rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#171717]" />
                  <div className="h-72 rounded-2xl border border-neutral-200 bg-white dark:border-neutral-800 dark:bg-[#171717]" />
                </div>
              )}

              {!resolvedView && !isLoading && (
                <div className="rounded-2xl border border-neutral-200 bg-white p-6 text-center dark:border-neutral-800 dark:bg-[#171717]">
                  <p className="text-base font-semibold text-neutral-900 dark:text-white">
                    {errorMessage ||
                      'No hay previsión guardada para esta localidad sin conexión.'}
                  </p>
                  <p className="mt-2 text-sm text-neutral-500 dark:text-neutral-400">
                    {isOnline
                      ? 'Pulsa reintentar o selecciona otra ciudad.'
                      : 'Selecciona una de tus ciudades favoritas guardadas anteriormente o conéctate para descargar esta previsión.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                    {isOnline && (
                      <button
                        type="button"
                        onClick={() => void refreshLocationForecast(activeLocation)}
                        className="min-h-[44px] rounded-xl bg-neutral-900 px-5 py-2.5 text-sm font-medium text-white hover:bg-neutral-800 transition-colors cursor-pointer dark:bg-white dark:text-neutral-950 dark:hover:bg-neutral-200"
                      >
                        Reintentar
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setActiveTab('cities')}
                      className="min-h-[44px] rounded-xl border border-neutral-200 bg-white px-5 py-2.5 text-sm font-medium text-neutral-800 hover:bg-neutral-50 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-[#171717] dark:text-neutral-100 dark:hover:bg-neutral-800"
                    >
                      Ver ciudades favoritas
                    </button>
                  </div>
                </div>
              )}

              {resolvedView && activeTab === 'today' && (
                <div className="space-y-5">
                  <CurrentWeatherHero
                    location={activeLocation}
                    view={resolvedView}
                    isFavorite={isFavorite}
                    isRefreshing={isLoading}
                    isOnline={isOnline}
                    onToggleFavorite={handleToggleFavorite}
                    onRefresh={() => void refreshLocationForecast(activeLocation)}
                  />

                  <HourlyChart hours={resolvedView.next24Hours} />

                  <div className="hidden lg:block">
                    <DailyForecastList days={resolvedView.remainingDays} compact />
                  </div>
                </div>
              )}

              {resolvedView && activeTab === 'week' && (
                <div className="space-y-5">
                  <div className="rounded-2xl border border-neutral-200 bg-white px-5 py-4 flex flex-wrap items-center justify-between gap-3 dark:border-neutral-800 dark:bg-[#171717]">
                    <div>
                      <h1 className="text-xl font-bold tracking-tight text-neutral-900 dark:text-white">
                        {activeLocation.name} · 7 días
                      </h1>
                      <p className="text-xs text-neutral-500 dark:text-neutral-400">
                        {[activeLocation.admin1, activeLocation.country].filter(Boolean).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => setActiveTab('today')}
                      className="min-h-[44px] rounded-xl border border-neutral-200 bg-[#fafafa] px-4 py-2 text-xs font-medium text-neutral-800 hover:bg-neutral-100 transition-colors cursor-pointer dark:border-neutral-800 dark:bg-[#0f0f0f] dark:text-neutral-200 dark:hover:bg-neutral-800"
                    >
                      Ver tiempo actual
                    </button>
                  </div>

                  <DailyForecastList days={resolvedView.remainingDays} />
                </div>
              )}
            </>
          )}

          {/* Mobile Footer (visible inside scrollable main area above fixed tab bar) */}
          <footer className="lg:hidden pt-3 pb-2 border-t border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-3">
            <div className="text-xs text-neutral-500 dark:text-neutral-400">
              <div className="font-semibold text-neutral-800 dark:text-neutral-200">
                Tiempo by XivIoT
              </div>
              <div>Datos meteorológicos en abierto</div>
            </div>
            <KofiFooterButton />
          </footer>
        </div>
      </main>

      {/* Mobile Fixed Bottom Navigation Bar (3 tabs) */}
      <nav
        aria-label="Navegación móvil"
        className="tab-bar-mobile fixed bottom-0 left-0 right-0 z-30 lg:hidden grid grid-cols-3 border-t border-neutral-200 bg-white/95 backdrop-blur-md dark:border-neutral-800 dark:bg-[#171717]/95"
        style={{paddingBottom: 'env(safe-area-inset-bottom)'}}
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[56px] flex flex-col items-center justify-center gap-1 px-2 py-1.5 transition-colors cursor-pointer ${
                isActive
                  ? 'text-neutral-900 dark:text-white font-semibold'
                  : 'text-neutral-500 hover:text-neutral-800 dark:text-neutral-400 dark:hover:text-neutral-200'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
              <span className="text-[11px] leading-none whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      {/* Native Ko-fi Floating Toast (2 min delay, 10 min reschedule) */}
      <KofiFloatingToast />
    </div>
  );
}
