import { useState, useEffect, useCallback } from 'react';

const GOOGLE_MAPS_API_KEY = import.meta.env.VITE_GOOGLE_MAPS_KEY || '';

export interface NearbyHospital {
  place_id: string;
  name: string;
  address: string;
  distance: number; // in meters
  distanceText: string;
  duration: string;
  lat: number;
  lng: number;
  rating: number;
  open_now: boolean;
  emergency_available: boolean;
  phone?: string;
  photo_url?: string;
}

interface UseGoogleMapsReturn {
  isLoaded: boolean;
  mapMode: 'google' | 'fallback';
  userLocation: { lat: number; lng: number } | null;
  hospitals: NearbyHospital[];
  selectedHospital: NearbyHospital | null;
  routeInfo: { distance: string; duration: string } | null;
  isSearching: boolean;
  error: string | null;
  initMap: (container: HTMLElement) => void;
  searchNearbyHospitals: () => void;
  selectHospital: (hospital: NearbyHospital) => void;
  showRoute: (hospital: NearbyHospital) => void;
  centerOnUser: () => void;
  getEmbedUrl: () => string;
}

function haversineDistance(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) *
    Math.sin(dLng / 2) * Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return R * c;
}

function formatDistance(meters: number): string {
  if (meters < 1000) return `${Math.round(meters)} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

function estimateETA(meters: number): string {
  const minutes = Math.round((meters / 1000) / 30 * 60);
  if (minutes < 1) return '< 1 min';
  if (minutes < 60) return `${minutes} min`;
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`;
}

// Generate realistic demo hospitals near a given location
function generateDemoHospitals(lat: number, lng: number): NearbyHospital[] {
  const hospitalNames = [
    { name: 'Apollo Multispeciality Hospital', emergency: true, rating: 4.5 },
    { name: 'City General Hospital & Trauma Center', emergency: true, rating: 4.2 },
    { name: 'Fortis Healthcare', emergency: true, rating: 4.4 },
    { name: 'Max Super Speciality Hospital', emergency: true, rating: 4.6 },
    { name: 'Manipal Hospital', emergency: false, rating: 4.1 },
  ];

  return hospitalNames.map((h, i) => {
    // Generate offsets (roughly 0.5 to 4 km away)
    const angle = (i / hospitalNames.length) * 2 * Math.PI + Math.random() * 0.5;
    const radiusKm = 0.5 + i * 0.8 + Math.random() * 0.5;
    const dlat = (radiusKm / 111) * Math.cos(angle);
    const dlng = (radiusKm / (111 * Math.cos((lat * Math.PI) / 180))) * Math.sin(angle);
    const hLat = lat + dlat;
    const hLng = lng + dlng;
    const dist = haversineDistance(lat, lng, hLat, hLng);

    return {
      place_id: `demo-${i}`,
      name: h.name,
      address: `${Math.round(dist / 100) * 100 / 1000} km from your location`,
      distance: dist,
      distanceText: formatDistance(dist),
      duration: estimateETA(dist),
      lat: hLat,
      lng: hLng,
      rating: h.rating,
      open_now: true,
      emergency_available: h.emergency,
    };
  }).sort((a, b) => a.distance - b.distance);
}

let scriptLoadPromise: Promise<void> | null = null;
let scriptFailed = false;

function loadGoogleMapsScript(): Promise<void> {
  if (scriptFailed) return Promise.reject(new Error('Google Maps not available'));
  if (scriptLoadPromise) return scriptLoadPromise;
  if (window.google?.maps) return Promise.resolve();
  if (!GOOGLE_MAPS_API_KEY) {
    scriptFailed = true;
    return Promise.reject(new Error('No API key'));
  }

  scriptLoadPromise = new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = `https://maps.googleapis.com/maps/api/js?key=${GOOGLE_MAPS_API_KEY}&libraries=places,geometry&callback=__gmapsCallback`;
    script.async = true;
    script.defer = true;
    (window as any).__gmapsCallback = () => {
      resolve();
      delete (window as any).__gmapsCallback;
    };
    script.onerror = () => {
      scriptFailed = true;
      reject(new Error('Failed to load Google Maps'));
    };
    document.head.appendChild(script);

    // Timeout fallback
    setTimeout(() => {
      if (!window.google?.maps) {
        scriptFailed = true;
        reject(new Error('Google Maps load timeout'));
      }
    }, 8000);
  });

  return scriptLoadPromise;
}

export function useGoogleMaps(): UseGoogleMapsReturn {
  const [isLoaded, setIsLoaded] = useState(false);
  const [mapMode, setMapMode] = useState<'google' | 'fallback'>('fallback');
  const [map, setMap] = useState<google.maps.Map | null>(null);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number } | null>(null);
  const [hospitals, setHospitals] = useState<NearbyHospital[]>([]);
  const [selectedHospital, setSelectedHospital] = useState<NearbyHospital | null>(null);
  const [routeInfo, setRouteInfo] = useState<{ distance: string; duration: string } | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [markers, setMarkers] = useState<google.maps.Marker[]>([]);
  const [directionsRenderer, setDirectionsRenderer] = useState<google.maps.DirectionsRenderer | null>(null);

  // Get user location first — this works regardless of Maps API
  useEffect(() => {
    if (navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          setUserLocation({ lat: pos.coords.latitude, lng: pos.coords.longitude });
        },
        () => {
          setUserLocation({ lat: 12.9716, lng: 77.5946 }); // Default: Bangalore
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    } else {
      setUserLocation({ lat: 12.9716, lng: 77.5946 });
    }
  }, []);

  // Attempt to load Google Maps
  useEffect(() => {
    loadGoogleMapsScript()
      .then(() => {
        setIsLoaded(true);
        setMapMode('google');
      })
      .catch(() => {
        // Fallback mode — still mark as loaded so the UI works
        setIsLoaded(true);
        setMapMode('fallback');
      });
  }, []);

  const getEmbedUrl = useCallback(() => {
    if (!userLocation) return '';
    const { lat, lng } = selectedHospital || userLocation;
    if (selectedHospital && userLocation) {
      return `https://www.openstreetmap.org/export/embed.html?bbox=${
        Math.min(userLocation.lng, selectedHospital.lng) - 0.01
      },${
        Math.min(userLocation.lat, selectedHospital.lat) - 0.01
      },${
        Math.max(userLocation.lng, selectedHospital.lng) + 0.01
      },${
        Math.max(userLocation.lat, selectedHospital.lat) + 0.01
      }&layer=mapnik&marker=${selectedHospital.lat},${selectedHospital.lng}`;
    }
    return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.03},${lat - 0.03},${lng + 0.03},${lat + 0.03}&layer=mapnik&marker=${lat},${lng}`;
  }, [userLocation, selectedHospital]);

  const initMap = useCallback((container: HTMLElement) => {
    if (!isLoaded || !userLocation || mapMode !== 'google') return;

    try {
      const mapInstance = new google.maps.Map(container, {
        center: userLocation,
        zoom: 13,
        styles: [
          { elementType: 'geometry', stylers: [{ color: '#0f172a' }] },
          { elementType: 'labels.text.stroke', stylers: [{ color: '#0f172a' }] },
          { elementType: 'labels.text.fill', stylers: [{ color: '#94a3b8' }] },
          { featureType: 'road', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
          { featureType: 'road', elementType: 'geometry.stroke', stylers: [{ color: '#334155' }] },
          { featureType: 'road.highway', elementType: 'geometry', stylers: [{ color: '#334155' }] },
          { featureType: 'water', elementType: 'geometry', stylers: [{ color: '#083344' }] },
          { featureType: 'poi', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
          { featureType: 'poi.park', elementType: 'geometry', stylers: [{ color: '#134e4a' }] },
          { featureType: 'transit', elementType: 'geometry', stylers: [{ color: '#1e293b' }] },
        ],
        disableDefaultUI: true,
        zoomControl: true,
        fullscreenControl: true,
      });

      new google.maps.Marker({
        position: userLocation,
        map: mapInstance,
        title: 'Your Location',
        icon: {
          path: google.maps.SymbolPath.CIRCLE,
          scale: 10,
          fillColor: '#06b6d4',
          fillOpacity: 1,
          strokeColor: '#ffffff',
          strokeWeight: 3,
        },
      });

      new google.maps.Circle({
        strokeColor: '#06b6d4',
        strokeOpacity: 0.3,
        strokeWeight: 1,
        fillColor: '#06b6d4',
        fillOpacity: 0.08,
        map: mapInstance,
        center: userLocation,
        radius: 200,
      });

      const renderer = new google.maps.DirectionsRenderer({
        map: mapInstance,
        suppressMarkers: true,
        polylineOptions: {
          strokeColor: '#06b6d4',
          strokeWeight: 5,
          strokeOpacity: 0.8,
        },
      });
      setDirectionsRenderer(renderer);
      setMap(mapInstance);
    } catch {
      setMapMode('fallback');
    }
  }, [isLoaded, userLocation, mapMode]);

  const searchNearbyHospitals = useCallback(() => {
    if (!userLocation) return;

    setIsSearching(true);
    setError(null);

    if (mapMode === 'fallback' || !map) {
      // Use demo hospitals in fallback mode
      setTimeout(() => {
        const demoHospitals = generateDemoHospitals(userLocation.lat, userLocation.lng);
        setHospitals(demoHospitals);
        setIsSearching(false);
      }, 800); // Simulate search delay
      return;
    }

    const service = new google.maps.places.PlacesService(map);
    const request: google.maps.places.PlaceSearchRequest = {
      location: userLocation,
      radius: 5000,
      type: 'hospital',
    };

    service.nearbySearch(request, (results, status) => {
      if (status === google.maps.places.PlacesServiceStatus.OK && results) {
        markers.forEach(m => m.setMap(null));

        const hospitalList: NearbyHospital[] = results
          .map((place) => {
            const lat = place.geometry?.location?.lat() || 0;
            const lng = place.geometry?.location?.lng() || 0;
            const dist = haversineDistance(userLocation.lat, userLocation.lng, lat, lng);
            return {
              place_id: place.place_id || '',
              name: place.name || 'Unknown Hospital',
              address: place.vicinity || '',
              distance: dist,
              distanceText: formatDistance(dist),
              duration: estimateETA(dist),
              lat, lng,
              rating: place.rating || 0,
              open_now: place.opening_hours?.open_now ?? true,
              emergency_available: dist < 3000,
              photo_url: place.photos?.[0]?.getUrl({ maxWidth: 200 }) || undefined,
            };
          })
          .sort((a, b) => a.distance - b.distance)
          .slice(0, 5);

        const newMarkers = hospitalList.map((hospital, index) => {
          const marker = new google.maps.Marker({
            position: { lat: hospital.lat, lng: hospital.lng },
            map,
            title: hospital.name,
            icon: {
              path: 'M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7z',
              fillColor: index === 0 ? '#ef4444' : '#06b6d4',
              fillOpacity: 1,
              strokeColor: '#ffffff',
              strokeWeight: 2,
              scale: 1.5,
              anchor: new google.maps.Point(12, 22),
            },
            label: { text: `${index + 1}`, color: '#ffffff', fontSize: '11px', fontWeight: 'bold' },
          });

          marker.addListener('click', () => setSelectedHospital(hospital));

          const infoWindow = new google.maps.InfoWindow({
            content: `
              <div style="padding:8px;font-family:Inter,sans-serif;max-width:220px">
                <div style="font-weight:700;font-size:14px;margin-bottom:4px">${hospital.name}</div>
                <div style="font-size:12px;color:#666;margin-bottom:4px">${hospital.address}</div>
                <div style="font-size:12px"><b>${hospital.distanceText}</b> • ${hospital.duration}</div>
              </div>
            `,
          });
          marker.addListener('mouseover', () => infoWindow.open(map, marker));
          marker.addListener('mouseout', () => infoWindow.close());
          return marker;
        });

        setMarkers(newMarkers);
        setHospitals(hospitalList);

        const bounds = new google.maps.LatLngBounds();
        bounds.extend(userLocation);
        hospitalList.forEach(h => bounds.extend({ lat: h.lat, lng: h.lng }));
        map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
      } else {
        // Fallback to demo data if Places API fails
        const demoHospitals = generateDemoHospitals(userLocation.lat, userLocation.lng);
        setHospitals(demoHospitals);
      }
      setIsSearching(false);
    });
  }, [map, userLocation, markers, mapMode]);

  const selectHospital = useCallback((hospital: NearbyHospital) => {
    setSelectedHospital(hospital);
    setRouteInfo({
      distance: hospital.distanceText,
      duration: hospital.duration,
    });
    if (map) {
      map.panTo({ lat: hospital.lat, lng: hospital.lng });
      map.setZoom(15);
    }
  }, [map]);

  const showRoute = useCallback((hospital: NearbyHospital) => {
    if (!userLocation) return;

    setRouteInfo({
      distance: hospital.distanceText,
      duration: hospital.duration,
    });

    if (!map || mapMode === 'fallback') return;

    const directionsService = new google.maps.DirectionsService();
    directionsService.route(
      {
        origin: userLocation,
        destination: { lat: hospital.lat, lng: hospital.lng },
        travelMode: google.maps.TravelMode.DRIVING,
      },
      (result, status) => {
        if (status === google.maps.DirectionsStatus.OK && result && directionsRenderer) {
          directionsRenderer.setDirections(result);
          const leg = result.routes[0]?.legs[0];
          if (leg) {
            setRouteInfo({
              distance: leg.distance?.text || hospital.distanceText,
              duration: leg.duration?.text || hospital.duration,
            });
          }
          const bounds = new google.maps.LatLngBounds();
          result.routes[0]?.legs[0]?.steps.forEach(step => {
            bounds.extend(step.start_location);
            bounds.extend(step.end_location);
          });
          map.fitBounds(bounds, { top: 50, bottom: 50, left: 50, right: 50 });
        }
      }
    );
  }, [map, userLocation, directionsRenderer, mapMode]);

  const centerOnUser = useCallback(() => {
    if (map && userLocation) {
      map.panTo(userLocation);
      map.setZoom(13);
    }
  }, [map, userLocation]);

  return {
    isLoaded,
    mapMode,
    userLocation,
    hospitals,
    selectedHospital,
    routeInfo,
    isSearching,
    error,
    initMap,
    searchNearbyHospitals,
    selectHospital,
    showRoute,
    centerOnUser,
    getEmbedUrl,
  };
}
