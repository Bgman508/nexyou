import { useEffect, useCallback, useRef, useMemo } from 'react';
import { User } from '@/entities/User';
import { checkLocationTriggers } from '@/functions/checkLocationTriggers';
import { toast } from 'sonner';
import { throttle } from 'lodash';

export default function LocationTracker({ onLocationUpdate }) {
  const lastLocationRef = useRef(null);
  const watchIdRef = useRef(null);

  const processLocationUpdate = useCallback(async (position) => {
    const { latitude, longitude } = position.coords;
    const lastLocation = lastLocationRef.current;

    // Only trigger if location changed significantly (>50m)
    if (lastLocation) {
      const distance = calculateDistance(
        lastLocation.latitude,
        lastLocation.longitude,
        latitude,
        longitude
      );
      if (distance < 50) return;
    }

    lastLocationRef.current = { latitude, longitude };

    try {
      const response = await checkLocationTriggers({ latitude, longitude });

      if (response.data.triggered_rules?.length > 0) {
        response.data.triggered_rules.forEach(result => {
          toast.success(
            `Route switched to ${result.new_route.type} - you're near ${result.location_name}!`,
            {
              icon: "📍",
              duration: 4000,
              style: {
                background: 'linear-gradient(135deg, #1A1A1A 0%, #2A2A2A 100%)',
                color: '#00FF9C',
                border: '1px solid #00FF9C30',
              }
            }
          );
        });

        if (onLocationUpdate) {
          onLocationUpdate();
        }
      }
    } catch (error) {
      if (error.response?.data?.error === 'Rate limit exceeded') {
        console.warn('Location trigger check was rate-limited. This is expected if moving frequently.');
      } else {
        console.error('Error checking location triggers:', error);
      }
    }
  }, [onLocationUpdate]);

  const throttledProcessLocation = useMemo(
    () => throttle(processLocationUpdate, 60000, { leading: true, trailing: true }),
    [processLocationUpdate]
  );

  useEffect(() => {
    let isMounted = true;
    let fallbackInterval = null;
    let retryCount = 0;
    const maxRetries = 3;

    const startLocationTracking = async () => {
      if (!isMounted || !navigator.geolocation) {
        console.log('Geolocation is not supported.');
        return;
      }

      // Clear any existing watchers
      if (watchIdRef.current) navigator.geolocation.clearWatch(watchIdRef.current);
      if (fallbackInterval) clearInterval(fallbackInterval);

      // More lenient options to avoid timeouts
      const options = {
        enableHighAccuracy: false, // Use less accurate but faster positioning
        timeout: 45000, // Increased timeout to 45 seconds
        maximumAge: 900000, // Accept cached positions up to 15 minutes old
      };

      const onSuccess = (position) => {
        if (isMounted) {
          retryCount = 0; // Reset retry count on success
          throttledProcessLocation(position);
        }
      };

      const onError = (error) => {
        console.warn(`Geolocation error (attempt ${retryCount + 1}): ${error.code} - ${error.message}`);
        
        // Don't show error messages to users - just handle gracefully
        retryCount++;
        
        if (isMounted && retryCount < maxRetries) {
          // Retry with even more lenient settings after a delay
          setTimeout(() => {
            if (!isMounted) return;
            
            const fallbackOptions = {
              enableHighAccuracy: false,
              timeout: 60000, // 1 minute timeout for retry
              maximumAge: 1800000, // Accept positions up to 30 minutes old
            };
            
            navigator.geolocation.getCurrentPosition(
              onSuccess,
              (retryError) => {
                console.warn('Geolocation retry also failed:', retryError.message);
                // After all retries failed, start very infrequent fallback polling
                if (isMounted && !fallbackInterval) {
                  fallbackInterval = setInterval(() => {
                    if (!isMounted) return;
                    
                    navigator.geolocation.getCurrentPosition(
                      onSuccess,
                      () => {}, // Silent fail for fallback attempts
                      {
                        enableHighAccuracy: false,
                        timeout: 30000,
                        maximumAge: 3600000, // Accept positions up to 1 hour old
                      }
                    );
                  }, 300000); // Try every 5 minutes
                }
              },
              fallbackOptions
            );
          }, 5000 * retryCount); // Exponential backoff: 5s, 10s, 15s
        }
      };

      try {
        // First try to get current position
        navigator.geolocation.getCurrentPosition(onSuccess, onError, options);
        
        // Then start watching for changes
        watchIdRef.current = navigator.geolocation.watchPosition(onSuccess, onError, options);
      } catch (error) {
        console.error('Error setting up geolocation:', error);
      }
    };

    const checkUserAndStart = async () => {
      try {
        await User.me();
        startLocationTracking();
      } catch (error) {
        console.log('User not authenticated, skipping location tracking');
      }
    };

    checkUserAndStart();

    return () => {
      isMounted = false;
      if (watchIdRef.current) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
      if (fallbackInterval) {
        clearInterval(fallbackInterval);
      }
      throttledProcessLocation.cancel();
    };
  }, [throttledProcessLocation]);

  return null;
}

function calculateDistance(lat1, lon1, lat2, lon2) {
  const R = 6371e3; // Earth's radius in meters
  const φ1 = lat1 * Math.PI/180;
  const φ2 = lat2 * Math.PI/180;
  const Δφ = (lat2-lat1) * Math.PI/180;
  const Δλ = (lon2-lon1) * Math.PI/180;

  const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
            Math.cos(φ1) * Math.cos(φ2) *
            Math.sin(Δλ/2) * Math.sin(Δλ/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

  return R * c;
}