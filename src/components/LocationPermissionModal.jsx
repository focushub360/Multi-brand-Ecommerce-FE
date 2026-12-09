import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { MapPin, LocateFixed, X, Loader2 } from 'lucide-react';
import { getLiveLocationDetails } from '../services/addressService';
import {
  getStoredUserLocation,
  saveUserLocation,
  hasDismissedLocationPrompt,
  dismissLocationPrompt
} from '../utils/locationStorage';

export default function LocationPermissionModal() {
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const isPortalRoute =
    location.pathname.startsWith('/admin') || location.pathname.startsWith('/dealer');

  useEffect(() => {
    if (isPortalRoute) {
      setIsOpen(false);
      return;
    }
    const existing = getStoredUserLocation();
    if (!existing && !hasDismissedLocationPrompt()) {
      setIsOpen(true);
    }
  }, [isPortalRoute]);

  if (!isOpen || isPortalRoute) return null;

  const handleClose = () => {
    dismissLocationPrompt();
    setIsOpen(false);
  };

  const handleShareLocation = async () => {
    setLoading(true);
    setError('');
    try {
      const details = await getLiveLocationDetails();
      saveUserLocation(details);
      setIsOpen(false);
    } catch (err) {
      setError(err.message || 'Could not access your location. Please allow location permission.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="location-permission-title"
        className="relative bg-white w-full max-w-md rounded-2xl shadow-2xl border border-gray-100 p-6 sm:p-7 animate-fadeIn"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Close location prompt"
          className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition-colors"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="flex items-start justify-between gap-4 pr-6">
          <div>
            <h2
              id="location-permission-title"
              className="text-xl font-bold text-gray-900 leading-snug"
            >
              Share location to discover the best products near you
            </h2>
            <p className="text-xs text-gray-500 mt-1.5 leading-relaxed">
              Allow location access so GROVE can tailor product availability and delivery estimates for your area.
            </p>
          </div>

          <div className="w-14 h-14 rounded-full bg-[#E9F3ED] border border-[#c4e3cf] flex items-center justify-center flex-shrink-0">
            <MapPin className="w-7 h-7 text-[#012D1D]" />
          </div>
        </div>

        {error && (
          <div className="mt-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
            {error}
          </div>
        )}

        <div className="mt-6">
          <button
            type="button"
            onClick={handleShareLocation}
            disabled={loading}
            className="w-full py-3 px-4 rounded-xl bg-[#012D1D] hover:bg-[#1B4332] text-white text-sm font-bold flex items-center justify-center gap-2 shadow-md transition-colors disabled:opacity-60 cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Detecting your location...</span>
              </>
            ) : (
              <>
                <LocateFixed className="w-4 h-4" />
                <span>Share location</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
