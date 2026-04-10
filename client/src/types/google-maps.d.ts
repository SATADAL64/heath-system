// Google Maps API type declarations
declare namespace google {
  namespace maps {
    class Map {
      constructor(element: HTMLElement, options: MapOptions);
      panTo(latLng: LatLngLiteral): void;
      setZoom(zoom: number): void;
      fitBounds(bounds: LatLngBounds, padding?: number | { top?: number; bottom?: number; left?: number; right?: number }): void;
    }
    class Marker {
      constructor(options: MarkerOptions);
      setMap(map: Map | null): void;
      addListener(event: string, handler: Function): void;
    }
    class Circle {
      constructor(options: CircleOptions);
    }
    class InfoWindow {
      constructor(options?: { content: string });
      open(map: Map, marker: Marker): void;
      close(): void;
    }
    class LatLngBounds {
      extend(point: LatLngLiteral): void;
    }
    class DirectionsService {
      route(request: DirectionsRequest, callback: (result: DirectionsResult | null, status: string) => void): void;
    }
    class DirectionsRenderer {
      constructor(options: DirectionsRendererOptions);
      setDirections(result: DirectionsResult): void;
    }
    class Point {
      constructor(x: number, y: number);
    }

    const SymbolPath: { CIRCLE: any };
    const TravelMode: { DRIVING: any; WALKING: any; TRANSIT: any };
    const DirectionsStatus: { OK: string };

    interface LatLngLiteral { lat: number; lng: number; }
    interface MapOptions {
      center: LatLngLiteral;
      zoom: number;
      mapId?: string;
      styles?: any[];
      disableDefaultUI?: boolean;
      zoomControl?: boolean;
      fullscreenControl?: boolean;
    }
    interface MarkerOptions {
      position: LatLngLiteral;
      map: Map;
      title?: string;
      icon?: any;
      label?: any;
    }
    interface CircleOptions {
      strokeColor?: string;
      strokeOpacity?: number;
      strokeWeight?: number;
      fillColor?: string;
      fillOpacity?: number;
      map?: Map;
      center?: LatLngLiteral;
      radius?: number;
    }
    interface DirectionsRequest {
      origin: LatLngLiteral;
      destination: LatLngLiteral;
      travelMode: any;
    }
    interface DirectionsResult {
      routes: Array<{
        legs: Array<{
          distance?: { text: string };
          duration?: { text: string };
          steps: Array<{ start_location: LatLngLiteral; end_location: LatLngLiteral }>;
        }>;
      }>;
    }
    interface DirectionsRendererOptions {
      map: Map;
      suppressMarkers?: boolean;
      polylineOptions?: { strokeColor?: string; strokeWeight?: number; strokeOpacity?: number };
    }

    namespace places {
      class PlacesService {
        constructor(map: Map);
        nearbySearch(request: PlaceSearchRequest, callback: (results: PlaceResult[] | null, status: string) => void): void;
      }
      const PlacesServiceStatus: { OK: string };
      interface PlaceSearchRequest {
        location: LatLngLiteral;
        radius: number;
        type: string;
      }
      interface PlaceResult {
        place_id?: string;
        name?: string;
        vicinity?: string;
        geometry?: { location?: { lat(): number; lng(): number } };
        rating?: number;
        opening_hours?: { open_now?: boolean };
        photos?: Array<{ getUrl(opts: { maxWidth: number }): string }>;
      }
    }
  }
}
