import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Clock, CheckCircle2, XCircle,
  Navigation, ArrowLeft, Star, AlertTriangle, Search,
  Locate, Route, ExternalLink, Loader2, Hospital
} from 'lucide-react';
import { useGoogleMaps, type NearbyHospital } from '../../hooks/useGoogleMaps';

interface HospitalFinderProps {
  triageLevel: string;
  onBack: () => void;
}

export default function HospitalFinder({ triageLevel, onBack }: HospitalFinderProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const [autoSearched, setAutoSearched] = useState(false);

  const {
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
  } = useGoogleMaps();

  const isCritical = triageLevel === 'CRITICAL';
  const isHighRisk = triageLevel === 'HIGH' || isCritical;

  // Initialize map when container + API are ready (Google mode only)
  useEffect(() => {
    if (isLoaded && userLocation && mapRef.current && mapMode === 'google') {
      initMap(mapRef.current);
    }
  }, [isLoaded, userLocation, initMap, mapMode]);

  // Auto-search for CRITICAL/HIGH risk
  useEffect(() => {
    if (isLoaded && userLocation && !autoSearched && isHighRisk) {
      const timer = setTimeout(() => {
        searchNearbyHospitals();
        setAutoSearched(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, [isLoaded, userLocation, autoSearched, isHighRisk, searchNearbyHospitals]);

  // Auto-show route to nearest hospital for CRITICAL
  useEffect(() => {
    if (isCritical && hospitals.length > 0 && !selectedHospital) {
      selectHospital(hospitals[0]);
      showRoute(hospitals[0]);
    }
  }, [isCritical, hospitals, selectedHospital, selectHospital, showRoute]);

  const handleSelectHospital = (hospital: NearbyHospital) => {
    selectHospital(hospital);
    showRoute(hospital);
  };

  const handleNavigate = (hospital: NearbyHospital) => {
    window.open(
      `https://www.google.com/maps/dir/?api=1&destination=${hospital.lat},${hospital.lng}&travelmode=driving`,
      '_blank'
    );
  };

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.4 }}
      className="min-h-screen px-4 pt-24 pb-16"
    >
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center gap-4">
            <button onClick={onBack} className="p-2 rounded-lg hover:bg-dark-800 transition-colors cursor-pointer">
              <ArrowLeft className="w-5 h-5 text-dark-400" />
            </button>
            <div>
              <h1 className="text-3xl font-display font-bold text-white">
                Nearest <span className="gradient-text">Hospitals</span>
              </h1>
              <p className="text-dark-400 text-sm mt-1">
                {userLocation
                  ? `📍 Location detected • Showing hospitals within 5 km`
                  : 'Detecting your location...'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={centerOnUser}
              className="p-2.5 rounded-lg bg-dark-800/50 hover:bg-dark-800 text-dark-300 hover:text-white transition-all cursor-pointer"
              title="Center on my location"
            >
              <Locate className="w-4 h-4" />
            </button>
            <button
              onClick={searchNearbyHospitals}
              disabled={isSearching || !isLoaded}
              className="btn-primary flex items-center gap-2 px-5 py-2.5 text-sm cursor-pointer disabled:opacity-50"
            >
              {isSearching ? (
                <><Loader2 className="w-4 h-4 animate-spin" /> Searching...</>
              ) : (
                <><Hospital className="w-4 h-4" /> Find Nearest Hospital</>
              )}
            </button>
          </div>
        </div>

        {/* Critical Alert Banner */}
        {isCritical && (
          <motion.div
            initial={{ opacity: 0, y: -10 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-6 p-4 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-red-500/20 flex items-center justify-center flex-shrink-0">
              <AlertTriangle className="w-5 h-5 text-red-400" />
            </div>
            <div>
              <p className="text-red-300 font-semibold text-sm">Critical Condition Detected</p>
              <p className="text-red-400/70 text-xs mt-0.5">
                Auto-routing to nearest hospital. Seek immediate emergency care.
              </p>
            </div>
          </motion.div>
        )}

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-sm">
            ⚠️ {error}
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Interactive Map */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="lg:col-span-2 glass-card overflow-hidden relative"
          >
            {/* Google Maps div (hidden in fallback mode) */}
            {mapMode === 'google' && (
              <div
                ref={mapRef}
                className="w-full h-[450px] lg:h-[550px]"
                style={{ minHeight: '400px' }}
              />
            )}

            {/* OpenStreetMap fallback */}
            {mapMode === 'fallback' && isLoaded && userLocation && (
              <iframe
                src={getEmbedUrl()}
                className="w-full h-[450px] lg:h-[550px] border-0"
                style={{ minHeight: '400px', filter: 'invert(0.9) hue-rotate(180deg) brightness(0.9) contrast(1.1)' }}
                title="Hospital Map"
                loading="lazy"
              />
            )}

            {/* Map loading overlay */}
            {(!isLoaded || !userLocation) && (
              <div className="absolute inset-0 flex items-center justify-center bg-dark-900/80 backdrop-blur-sm h-[450px] lg:h-[550px]">
                <div className="text-center">
                  <Loader2 className="w-10 h-10 text-primary-400 animate-spin mx-auto mb-3" />
                  <p className="text-dark-300 text-sm font-medium">
                    {!userLocation ? 'Detecting location...' : 'Loading map...'}
                  </p>
                </div>
              </div>
            )}

            {/* Route info overlay */}
            {routeInfo && selectedHospital && (
              <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className="absolute bottom-4 left-4 right-4 glass-card p-4"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-primary-500/20 flex items-center justify-center">
                      <Route className="w-5 h-5 text-primary-400" />
                    </div>
                    <div>
                      <p className="text-white font-semibold text-sm">{selectedHospital.name}</p>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-primary-400 text-sm font-mono font-semibold">{routeInfo.distance}</span>
                        <span className="text-dark-500">•</span>
                        <span className="text-dark-300 text-sm">{routeInfo.duration} drive</span>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => handleNavigate(selectedHospital)}
                    className="btn-primary flex items-center gap-2 px-4 py-2.5 text-sm cursor-pointer"
                  >
                    <Navigation className="w-4 h-4" />
                    Navigate
                  </button>
                </div>
              </motion.div>
            )}
          </motion.div>

          {/* Hospital List */}
          <div className="space-y-3 max-h-[550px] overflow-y-auto scrollbar-hidden">
            {hospitals.length === 0 && !isSearching && (
              <div className="glass-card p-8 text-center">
                <Search className="w-10 h-10 text-dark-500 mx-auto mb-3" />
                <p className="text-dark-400 text-sm font-medium mb-1">No hospitals loaded</p>
                <p className="text-dark-500 text-xs">
                  {isHighRisk ? 'Searching nearby hospitals...' : 'Click "Find Nearest Hospital" to search'}
                </p>
              </div>
            )}

            {isSearching && (
              <div className="glass-card p-8 text-center">
                <Loader2 className="w-8 h-8 text-primary-400 animate-spin mx-auto mb-3" />
                <p className="text-dark-300 text-sm">Searching nearby hospitals...</p>
              </div>
            )}

            <AnimatePresence>
              {hospitals.map((hospital, i) => (
                <motion.div
                  key={hospital.place_id}
                  initial={{ opacity: 0, x: 20 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: i * 0.08 }}
                  onClick={() => handleSelectHospital(hospital)}
                  className={`glass-card-light p-4 cursor-pointer transition-all hover:border-primary-400/30 ${
                    selectedHospital?.place_id === hospital.place_id
                      ? 'border-primary-400/40 bg-primary-500/5 ring-1 ring-primary-400/20'
                      : ''
                  } ${i === 0 && isCritical ? 'border-red-400/30 ring-1 ring-red-400/20' : ''}`}
                >
                  {/* Rank badge */}
                  <div className="flex items-start gap-3">
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 text-xs font-bold ${
                      i === 0
                        ? 'bg-gradient-to-br from-primary-500 to-accent-500 text-white'
                        : 'bg-dark-800 text-dark-300'
                    }`}>
                      #{i + 1}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="text-sm font-semibold text-white truncate">{hospital.name}</h3>
                        {hospital.rating > 0 && (
                          <div className="flex items-center gap-1 flex-shrink-0">
                            <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                            <span className="text-xs text-dark-300">{hospital.rating}</span>
                          </div>
                        )}
                      </div>
                      <p className="text-xs text-dark-500 mt-0.5 truncate">{hospital.address}</p>
                    </div>
                  </div>

                  {/* Stats row */}
                  <div className="flex items-center gap-3 mt-3 text-xs">
                    <div className="flex items-center gap-1.5 px-2 py-1 rounded-md bg-primary-500/10 text-primary-400 font-semibold">
                      <Navigation className="w-3 h-3" />
                      {hospital.distanceText}
                    </div>
                    <div className="flex items-center gap-1.5 text-dark-400">
                      <Clock className="w-3 h-3" />
                      {hospital.duration}
                    </div>
                    <div className={`flex items-center gap-1.5 ml-auto ${
                      hospital.emergency_available ? 'text-emerald-400' : 'text-dark-500'
                    }`}>
                      {hospital.emergency_available ? (
                        <><CheckCircle2 className="w-3 h-3" /> ER Open</>
                      ) : (
                        <><XCircle className="w-3 h-3" /> No ER</>
                      )}
                    </div>
                  </div>

                  {/* Expanded content when selected */}
                  {selectedHospital?.place_id === hospital.place_id && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      className="mt-3 pt-3 border-t border-dark-700/50 space-y-2"
                    >
                      {routeInfo && (
                        <div className="flex items-center gap-2 text-xs">
                          <Route className="w-3 h-3 text-primary-400" />
                          <span className="text-dark-300">
                            Driving: <span className="text-white font-semibold">{routeInfo.distance}</span> •{' '}
                            <span className="text-white font-semibold">{routeInfo.duration}</span>
                          </span>
                        </div>
                      )}
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          handleNavigate(hospital);
                        }}
                        className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg bg-primary-500/15 hover:bg-primary-500/25 text-primary-400 text-xs font-semibold transition-colors cursor-pointer"
                      >
                        <ExternalLink className="w-3 h-3" />
                        Open in Google Maps
                      </button>
                    </motion.div>
                  )}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
        </div>
      </div>
    </motion.div>
  );
}
