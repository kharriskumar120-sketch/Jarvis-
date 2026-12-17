import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  Map as GoogleMap,
  AdvancedMarker,
  Pin,
  InfoWindow,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import {
  Search,
  Navigation,
  MapPin,
  Route as RouteIcon,
  MessageSquare,
  Loader2,
  LocateFixed,
} from 'lucide-react';
import type { UserLocation } from '../types';
import type { Translations, UiLanguage } from '../i18n';

const MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_API_KEY || '';

interface LatLngLiteral {
  lat: number;
  lng: number;
}

type TravelModeString = 'DRIVING' | 'WALKING' | 'TRANSIT' | 'TWO_WHEELER';

interface GmpLatLng {
  lat(): number;
  lng(): number;
}

interface GmpPlace {
  id?: string;
  displayName?: string;
  formattedAddress?: string;
  location?: GmpLatLng;
  rating?: number | null;
  fetchFields(opts: { fields: string[] }): Promise<void>;
}

interface GmpAutocompleteSuggestion {
  placePrediction?: {
    placeId?: string;
    text: { text: string };
    toPlace(): GmpPlace;
  };
}

interface GmpPlacesLibrary {
  AutocompleteSessionToken: new () => unknown;
  AutocompleteSuggestion: {
    fetchAutocompleteSuggestions(req: {
      input: string;
      language?: string;
      sessionToken?: unknown;
    }): Promise<{ suggestions?: GmpAutocompleteSuggestion[] }>;
  };
  Place: {
    searchByText(req: {
      textQuery: string;
      fields: string[];
      maxResultCount?: number;
    }): Promise<{ places?: GmpPlace[] }>;
  };
}

interface GmpPolyline {
  setOptions(opts: {
    strokeColor?: string;
    strokeWeight?: number;
    strokeOpacity?: number;
  }): void;
  setMap(map: unknown | null): void;
  getMap(): unknown | null;
}

interface GmpRoute {
  distanceMeters?: number;
  durationMillis?: number;
  viewport?: unknown;
  createPolylines(): GmpPolyline[];
}

interface GmpRoutesLibrary {
  Route: {
    computeRoutes(req: {
      origin: string | LatLngLiteral;
      destination: string | LatLngLiteral;
      travelMode: TravelModeString;
      fields: string[];
    }): Promise<{ routes?: GmpRoute[] }>;
  };
}

function dispatchQuotaErrorIfNeeded(err: unknown) {
  const msg = err instanceof Error ? err.message : String(err);
  if (
    msg.includes('RESOURCE_EXHAUSTED') ||
    msg.includes('OVER_QUERY_LIMIT') ||
    msg.includes('429') ||
    msg.includes('Quota')
  ) {
    window.dispatchEvent(new CustomEvent('gmp-quota-exceeded'));
  }
}

interface PlaceSummary {
  id: string;
  name: string;
  address: string;
  location: LatLngLiteral;
  rating?: number;
}

interface RouteDetails {
  distanceMeters: number;
  durationMillis: number;
}

function serializeEndpoint(value: string | LatLngLiteral): string {
  if (typeof value === 'string') return value.trim();
  return `${value.lat},${value.lng}`;
}

// Debounced Places (New) Autocomplete Hook using AutocompleteSessionToken
function useAutocompleteSuggestions(inputString: string, language: string) {
  const placesLib = useMapsLibrary('places') as unknown as GmpPlacesLibrary | null;
  const sessionTokenRef = useRef<unknown | null>(null);
  const lastFetchedKeyRef = useRef<string | null>(null);

  const [suggestions, setSuggestions] = useState<GmpAutocompleteSuggestion[]>(
    []
  );
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = inputString.trim();

  useEffect(() => {
    if (!placesLib) return;
    if (!trimmed) {
      lastFetchedKeyRef.current = null;
      setSuggestions([]);
      setError(null);
      setIsLoading(false);
      return;
    }

    const requestKey = `${trimmed}::${language}`;
    if (lastFetchedKeyRef.current === requestKey) return;

    let cancelled = false;
    let completed = false;

    const timerId = window.setTimeout(() => {
      if (cancelled) return;
      lastFetchedKeyRef.current = requestKey;

      const { AutocompleteSessionToken, AutocompleteSuggestion } = placesLib;
      if (!sessionTokenRef.current) {
        sessionTokenRef.current = new AutocompleteSessionToken();
      }

      setIsLoading(true);
      setError(null);

      AutocompleteSuggestion.fetchAutocompleteSuggestions({
        input: trimmed,
        language,
        sessionToken: sessionTokenRef.current,
      })
        .then((res) => {
          if (cancelled) return;
          completed = true;
          setSuggestions(res.suggestions ?? []);
          setIsLoading(false);
        })
        .catch((err: unknown) => {
          if (cancelled) return;
          completed = true;
          dispatchQuotaErrorIfNeeded(err);
          setSuggestions([]);
          setIsLoading(false);
          setError(
            err instanceof Error ? err.message : 'Place search failed.'
          );
        });
    }, 300);

    return () => {
      cancelled = true;
      window.clearTimeout(timerId);
      if (!completed) {
        if (lastFetchedKeyRef.current === requestKey) {
          lastFetchedKeyRef.current = null;
        }
        setIsLoading(false);
      }
    };
  }, [placesLib, trimmed, language]);

  const resetSession = useCallback(() => {
    sessionTokenRef.current = null;
    lastFetchedKeyRef.current = null;
    setSuggestions([]);
  }, []);

  return { suggestions, isLoading, error, resetSession };
}

// Modern Routes API renderer via useMapsLibrary('routes')
function RouteOverlay({
  origin,
  destination,
  travelMode,
  onSummary,
}: {
  origin: string | LatLngLiteral;
  destination: string | LatLngLiteral;
  travelMode: TravelModeString;
  onSummary: (details: RouteDetails | null, err: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as GmpRoutesLibrary | null;
  const polylinesRef = useRef<GmpPolyline[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const inFlightRef = useRef<{
    key: string;
    promise: Promise<{ routes?: GmpRoute[] }>;
  } | null>(null);
  const originRef = useRef(origin);
  const destRef = useRef(destination);
  const onSummaryRef = useRef(onSummary);

  useEffect(() => {
    originRef.current = origin;
    destRef.current = destination;
    onSummaryRef.current = onSummary;
  });

  const originKey = serializeEndpoint(origin);
  const destKey = serializeEndpoint(destination);

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      inFlightRef.current = null;
      onSummaryRef.current(null, null);
      return;
    }

    if (!routesLib || !map) return;

    const requestKey = `${originKey}->${destKey}:${travelMode}`;
    if (lastFetchedKeyRef.current === requestKey) {
      polylinesRef.current.forEach((p) => {
        if (p.getMap() !== map) p.setMap(map);
      });
      return;
    }

    let cancelled = false;
    let activePromise: Promise<{ routes?: GmpRoute[] }>;

    if (inFlightRef.current?.key === requestKey) {
      activePromise = inFlightRef.current.promise;
    } else {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;

      activePromise = routesLib.Route.computeRoutes({
        origin: originRef.current,
        destination: destRef.current,
        travelMode,
        fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
      });
      inFlightRef.current = { key: requestKey, promise: activePromise };
    }

    activePromise
      .then(({ routes }) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        if (!routes || routes.length === 0) {
          onSummaryRef.current(null, 'No route found between these points.');
          return;
        }
        const primary = routes[0];
        const lines = primary.createPolylines();
        lines.forEach((poly) => {
          poly.setOptions({
            strokeColor: '#1d4ed8',
            strokeWeight: 5,
            strokeOpacity: 0.9,
          });
          poly.setMap(map);
        });
        polylinesRef.current = lines;
        if (primary.viewport) {
          (
            map as unknown as { fitBounds: (b: unknown) => void }
          ).fitBounds(primary.viewport);
        }
        onSummaryRef.current(
          {
            distanceMeters: primary.distanceMeters ?? 0,
            durationMillis: primary.durationMillis ?? 0,
          },
          null
        );
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        if (inFlightRef.current?.key === requestKey) {
          inFlightRef.current = null;
        }
        lastFetchedKeyRef.current = requestKey;
        dispatchQuotaErrorIfNeeded(err);
        onSummaryRef.current(
          null,
          err instanceof Error ? err.message : 'Unable to compute route.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey, travelMode]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function MapViewportController({
  target,
}: {
  target: LatLngLiteral | null;
}) {
  const map = useMap();
  useEffect(() => {
    if (map && target) {
      map.panTo(target);
      map.setZoom(14);
    }
  }, [map, target]);
  return null;
}

function PlaceTextSearcher({
  initialQuery,
  onPlacesFound,
}: {
  initialQuery: string;
  onPlacesFound: (places: PlaceSummary[]) => void;
}) {
  const placesLib = useMapsLibrary('places') as unknown as GmpPlacesLibrary | null;
  const lastQueryRef = useRef('');

  useEffect(() => {
    if (!placesLib || !initialQuery.trim()) return;
    if (lastQueryRef.current === initialQuery) return;
    lastQueryRef.current = initialQuery;

    placesLib.Place.searchByText({
      textQuery: initialQuery,
      fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating'],
      maxResultCount: 6,
    })
      .then(({ places }) => {
        const mapped: PlaceSummary[] = (places ?? [])
          .filter((p) => p.location)
          .map((p) => ({
            id: p.id || Math.random().toString(36).slice(2),
            name: p.displayName || initialQuery,
            address: p.formattedAddress || '',
            location: {
              lat: p.location!.lat(),
              lng: p.location!.lng(),
            },
            rating: p.rating ?? undefined,
          }));
        if (mapped.length > 0) {
          onPlacesFound(mapped);
        }
      })
      .catch((err: unknown) => {
        dispatchQuotaErrorIfNeeded(err);
      });
  }, [placesLib, initialQuery, onPlacesFound]);

  return null;
}

function MapsInner({
  t,
  initialQuery,
  userLocation,
  onRequestLocation,
  mapLanguage,
  onAskAssistant,
}: {
  t: Translations['maps'];
  initialQuery: string;
  userLocation: UserLocation | null;
  onRequestLocation: () => void;
  mapLanguage: 'en' | 'ta';
  onAskAssistant: (prompt: string) => void;
}) {
  const placesLib = useMapsLibrary('places') as unknown as GmpPlacesLibrary | null;
  const [searchText, setSearchText] = useState(initialQuery);
  const [places, setPlaces] = useState<PlaceSummary[]>([]);
  const [selectedPlace, setSelectedPlace] = useState<PlaceSummary | null>(null);
  const [infoMarker, setInfoMarker] = useState<unknown | null>(null);
  const [mapCenterTarget, setMapCenterTarget] = useState<LatLngLiteral | null>(
    userLocation || { lat: 13.0827, lng: 80.2707 }
  );

  // Route planner state
  const [routeOrigin, setRouteOrigin] = useState('');
  const [routeDestination, setRouteDestination] = useState('');
  const [submittedRoute, setSubmittedRoute] = useState<{
    origin: string | LatLngLiteral;
    destination: string | LatLngLiteral;
  } | null>(null);
  const [travelMode, setTravelMode] = useState<TravelModeString>('DRIVING');
  const [routeDetails, setRouteDetails] = useState<RouteDetails | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [searchingText, setSearchingText] = useState(false);

  const { suggestions, isLoading: acLoading, resetSession } =
    useAutocompleteSuggestions(searchText, mapLanguage);

  const handlePlacesFound = useCallback((found: PlaceSummary[]) => {
    setPlaces(found);
    if (found[0]) {
      setSelectedPlace(found[0]);
      setMapCenterTarget(found[0].location);
    }
  }, []);

  const handleSelectSuggestion = async (
    suggestion: GmpAutocompleteSuggestion
  ) => {
    if (!placesLib || !suggestion.placePrediction) return;
    const place = suggestion.placePrediction.toPlace();
    try {
      await place.fetchFields({
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating'],
      });
      if (place.location) {
        const item: PlaceSummary = {
          id: place.id || Date.now().toString(),
          name: place.displayName || suggestion.placePrediction.text.text,
          address: place.formattedAddress || '',
          location: {
            lat: place.location.lat(),
            lng: place.location.lng(),
          },
          rating: place.rating ?? undefined,
        };
        setPlaces([item]);
        setSelectedPlace(item);
        setMapCenterTarget(item.location);
        setRouteDestination(item.address || item.name);
      }
      setSearchText('');
      resetSession();
    } catch (err) {
      dispatchQuotaErrorIfNeeded(err);
    }
  };

  const handleTextSearchSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!placesLib || !searchText.trim()) return;
    setSearchingText(true);
    try {
      const { places: results } = await placesLib.Place.searchByText({
        textQuery: searchText.trim(),
        fields: ['id', 'displayName', 'formattedAddress', 'location', 'rating'],
        maxResultCount: 8,
      });
      const mapped: PlaceSummary[] = (results ?? [])
        .filter((p) => p.location)
        .map((p) => ({
          id: p.id || Math.random().toString(36).slice(2),
          name: p.displayName || 'Place',
          address: p.formattedAddress || '',
          location: {
            lat: p.location!.lat(),
            lng: p.location!.lng(),
          },
          rating: p.rating ?? undefined,
        }));
      setPlaces(mapped);
      if (mapped[0]) {
        setSelectedPlace(mapped[0]);
        setMapCenterTarget(mapped[0].location);
      }
      resetSession();
    } catch (err) {
      dispatchQuotaErrorIfNeeded(err);
    } finally {
      setSearchingText(false);
    }
  };

  const handleRouteSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!routeDestination.trim()) return;
    const orig =
      routeOrigin.trim() ||
      (userLocation
        ? { lat: userLocation.lat, lng: userLocation.lng }
        : 'Chennai Central');
    setSubmittedRoute({
      origin: orig,
      destination: routeDestination.trim(),
    });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      {/* Left Control Panel */}
      <div className="w-full lg:w-[380px] border-b lg:border-b-0 lg:border-r border-[var(--border-subtle)] bg-[var(--bg-sidebar)] flex flex-col overflow-y-auto shrink-0">
        <div className="p-4 border-b border-[var(--border-subtle)] space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[var(--text-primary)]">
              {t.placesAndDirections}
            </h2>
            <button
              type="button"
              onClick={onRequestLocation}
              className="inline-flex items-center gap-1 text-xs font-medium text-[var(--accent)] hover:underline cursor-pointer"
            >
              <LocateFixed className="w-3.5 h-3.5" />
              <span>{t.useMyGps}</span>
            </button>
          </div>

          <form onSubmit={handleTextSearchSubmit} className="relative">
            <div className="flex items-center border border-[var(--border-subtle)] rounded-full px-3.5 py-2 bg-[var(--bg-surface)] focus-within:border-[var(--accent)]">
              <Search className="w-4 h-4 text-[var(--text-secondary)] mr-2 shrink-0" />
              <input
                type="text"
                value={searchText}
                onChange={(e) => setSearchText(e.target.value)}
                placeholder={t.searchPlaceholder}
                className="flex-1 text-sm bg-transparent text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none"
              />
              {searchingText || acLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-[var(--text-secondary)]" />
              ) : null}
            </div>

            {suggestions.length > 0 && (
              <ul className="absolute z-20 left-0 right-0 mt-1 bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl shadow-lg max-h-56 overflow-y-auto divide-y divide-[var(--border-subtle)]">
                {suggestions.map((s) => {
                  const pred = s.placePrediction;
                  if (!pred) return null;
                  return (
                    <li key={pred.placeId || pred.text.text}>
                      <button
                        type="button"
                        onClick={() => void handleSelectSuggestion(s)}
                        className="w-full text-left px-3.5 py-2 text-xs text-[var(--text-primary)] hover:bg-[var(--bg-surface-2)] cursor-pointer"
                      >
                        {pred.text.text}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </form>
        </div>

        {/* Route Planner */}
        <form
          onSubmit={handleRouteSubmit}
          className="p-4 border-b border-[var(--border-subtle)] space-y-2.5 bg-[var(--bg-app)]"
        >
          <div className="text-xs font-semibold text-[var(--text-secondary)] flex items-center gap-1.5">
            <RouteIcon className="w-3.5 h-3.5 text-[var(--accent)]" />
            <span>{t.routeCalculator}</span>
          </div>
          <input
            type="text"
            value={routeOrigin}
            onChange={(e) => setRouteOrigin(e.target.value)}
            placeholder={
              userLocation ? t.originPlaceholderGps : t.originPlaceholderDefault
            }
            className="w-full px-3.5 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent)]"
          />
          <input
            type="text"
            value={routeDestination}
            onChange={(e) => setRouteDestination(e.target.value)}
            placeholder={t.destPlaceholder}
            className="w-full px-3.5 py-2 text-xs border border-[var(--border-subtle)] rounded-xl bg-[var(--bg-surface)] text-[var(--text-primary)] placeholder:text-[var(--text-secondary)]/70 focus:outline-none focus:border-[var(--accent)]"
          />

          <div className="flex items-center justify-between gap-2 pt-1">
            <select
              value={travelMode}
              onChange={(e) =>
                setTravelMode(e.target.value as TravelModeString)
              }
              className="text-xs border border-[var(--border-subtle)] rounded-full px-3 py-1.5 bg-[var(--bg-surface)] text-[var(--text-primary)] focus:outline-none"
            >
              <option value="DRIVING">{t.driving}</option>
              <option value="TWO_WHEELER">{t.twoWheeler}</option>
              <option value="TRANSIT">{t.transit}</option>
              <option value="WALKING">{t.walking}</option>
            </select>

            <button
              type="submit"
              disabled={!routeDestination.trim()}
              className="px-4 py-1.5 bg-[var(--accent)] text-[var(--accent-fg)] disabled:opacity-40 text-xs font-medium rounded-full whitespace-nowrap shrink-0 cursor-pointer"
            >
              {t.getDirections}
            </button>
          </div>

          {routeDetails && (
            <div className="mt-2 p-3 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] flex items-center justify-between text-xs">
              <div>
                <span className="text-[var(--text-secondary)]">{t.distance}: </span>
                <span className="font-semibold font-mono-tabular text-[var(--text-primary)]">
                  {(routeDetails.distanceMeters / 1000).toFixed(1)} km
                </span>
              </div>
              <div>
                <span className="text-[var(--text-secondary)]">{t.eta}: </span>
                <span className="font-semibold font-mono-tabular text-[var(--text-primary)]">
                  {Math.round(routeDetails.durationMillis / 60000)} mins
                </span>
              </div>
            </div>
          )}

          {routeError && (
            <div className="text-xs text-rose-400">{routeError}</div>
          )}
        </form>

        {/* Results List */}
        <div className="flex-1 divide-y divide-[var(--border-subtle)]">
          {places.length === 0 ? (
            <div className="p-6 text-xs text-[var(--text-secondary)] leading-relaxed">
              {t.emptyResults}
            </div>
          ) : (
            places.map((p) => (
              <div
                key={p.id}
                onClick={() => {
                  setSelectedPlace(p);
                  setMapCenterTarget(p.location);
                }}
                className={`p-4 cursor-pointer transition-colors ${
                  selectedPlace?.id === p.id
                    ? 'bg-[var(--accent-soft)]'
                    : 'hover:bg-[var(--bg-surface)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-[var(--text-primary)]">
                    {p.name}
                  </div>
                  {p.rating && (
                    <span className="text-xs font-mono-tabular text-[var(--text-secondary)] shrink-0">
                      {p.rating.toFixed(1)} ★
                    </span>
                  )}
                </div>
                {p.address && (
                  <p className="mt-1 text-xs text-[var(--text-secondary)]">{p.address}</p>
                )}
                <div className="mt-2.5 flex items-center gap-3 text-xs">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setRouteDestination(p.address || p.name);
                    }}
                    className="text-[var(--accent)] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Navigation className="w-3 h-3" />
                    <span>{t.setDestination}</span>
                  </button>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onAskAssistant(
                        `Tell me about ${p.name} (${p.address}) — timings, reviews, and nearby highlights.`
                      );
                    }}
                    className="text-[var(--text-secondary)] hover:text-[var(--accent)] hover:underline font-medium inline-flex items-center gap-1 cursor-pointer"
                  >
                    <MessageSquare className="w-3 h-3" />
                    <span>{t.askAssistant}</span>
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Right Interactive Map Viewport (explicit height for CF2) */}
      <div className="flex-1 min-h-[380px] h-full relative">
        <GoogleMap
          defaultCenter={mapCenterTarget || { lat: 13.0827, lng: 80.2707 }}
          defaultZoom={12}
          mapId="DEMO_MAP_ID"
          gestureHandling="greedy"
          internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
          style={{ width: '100%', height: '100%' }}
        >
          <MapViewportController target={mapCenterTarget} />
          <PlaceTextSearcher
            initialQuery={initialQuery}
            onPlacesFound={handlePlacesFound}
          />

          {submittedRoute && (
            <RouteOverlay
              origin={submittedRoute.origin}
              destination={submittedRoute.destination}
              travelMode={travelMode}
              onSummary={(details, err) => {
                setRouteDetails(details);
                setRouteError(err);
              }}
            />
          )}

          {userLocation && (
            <AdvancedMarker position={userLocation} title="Your Location">
              <Pin
                background="#0f172a"
                borderColor="#ffffff"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
          )}

          {places.map((p) => (
            <AdvancedMarker
              key={p.id}
              position={p.location}
              title={p.name}
              ref={(marker) => {
                if (selectedPlace?.id === p.id && marker) {
                  setInfoMarker(marker);
                }
              }}
              onClick={() => setSelectedPlace(p)}
            >
              <Pin
                background={selectedPlace?.id === p.id ? '#1d4ed8' : '#dc2626'}
                borderColor="#ffffff"
                glyphColor="#ffffff"
              />
            </AdvancedMarker>
          ))}

          {selectedPlace && infoMarker ? (
            <InfoWindow
              anchor={infoMarker as never}
              onCloseClick={() => setSelectedPlace(null)}
            >
              <div className="p-1 max-w-[220px]">
                <div className="text-xs font-semibold text-slate-900">
                  {selectedPlace.name}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">
                  {selectedPlace.address}
                </div>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                    `${selectedPlace.name} ${selectedPlace.address}`
                  )}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-1.5 inline-block text-xs font-medium text-blue-700 underline"
                >
                  {t.openInGoogleMaps}
                </a>
              </div>
            </InfoWindow>
          ) : null}
        </GoogleMap>
      </div>
    </div>
  );
}

export const MapsExplorer: React.FC<{
  t: Translations['maps'];
  uiLanguage: UiLanguage;
  initialQuery: string;
  userLocation: UserLocation | null;
  onRequestLocation: () => void;
  onAskAssistant: (prompt: string) => void;
}> = ({
  t,
  uiLanguage,
  initialQuery,
  userLocation,
  onRequestLocation,
  onAskAssistant,
}) => {
  const [mapLanguage, setMapLanguage] = useState<'en' | 'ta'>(
    uiLanguage === 'ta' ? 'ta' : 'en'
  );

  useEffect(() => {
    setMapLanguage(uiLanguage === 'ta' ? 'ta' : 'en');
  }, [uiLanguage]);

  if (!MAPS_API_KEY) {
    return (
      <div className="p-8 max-w-xl mx-auto text-center text-[var(--text-primary)]">
        <MapPin className="w-8 h-8 text-[var(--text-secondary)] mx-auto mb-3" />
        <h2 className="text-base font-semibold text-[var(--text-primary)]">
          {t.noKeyTitle}
        </h2>
        <p className="mt-1 text-sm text-[var(--text-secondary)]">{t.noKeyDesc}</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-full bg-[var(--bg-app)] text-[var(--text-primary)]">
      <div className="border-b border-[var(--border-subtle)] px-4 sm:px-6 py-2.5 bg-[var(--bg-sidebar)] flex items-center justify-between">
        <div className="text-xs text-[var(--text-secondary)]">{t.headerTitle}</div>
        <div className="flex items-center gap-1 p-0.5 bg-[var(--bg-surface-2)] border border-[var(--border-subtle)] rounded-full">
          <button
            type="button"
            onClick={() => setMapLanguage('en')}
            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer whitespace-nowrap transition-colors ${
              mapLanguage === 'en'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.englishLabels}
          </button>
          <button
            type="button"
            onClick={() => setMapLanguage('ta')}
            className={`px-3 py-1 text-xs font-medium rounded-full cursor-pointer whitespace-nowrap transition-colors ${
              mapLanguage === 'ta'
                ? 'bg-[var(--accent)] text-[var(--accent-fg)]'
                : 'text-[var(--text-secondary)] hover:text-[var(--text-primary)]'
            }`}
          >
            {t.tamilLabels}
          </button>
        </div>
      </div>

      <div className="flex-1 min-h-0">
        <APIProvider
          key={mapLanguage}
          apiKey={MAPS_API_KEY}
          language={mapLanguage}
          region="IN"
        >
          <MapsInner
            t={t}
            initialQuery={initialQuery}
            userLocation={userLocation}
            onRequestLocation={onRequestLocation}
            mapLanguage={mapLanguage}
            onAskAssistant={onAskAssistant}
          />
        </APIProvider>
      </div>
    </div>
  );
};
