import React, { memo, useCallback, useRef, useEffect } from 'react';

// Higher-order component for performance optimization
export const withPerformanceOptimization = (Component) => {
  return memo(Component, (prevProps, nextProps) => {
    // Custom comparison logic to prevent unnecessary re-renders
    const keysToCheck = Object.keys(nextProps);
    
    for (const key of keysToCheck) {
      if (prevProps[key] !== nextProps[key]) {
        // For objects and arrays, do shallow comparison
        if (typeof nextProps[key] === 'object' && nextProps[key] !== null) {
          if (Array.isArray(nextProps[key])) {
            if (prevProps[key]?.length !== nextProps[key].length) return false;
            for (let i = 0; i < nextProps[key].length; i++) {
              if (prevProps[key][i] !== nextProps[key][i]) return false;
            }
          } else {
            const prevKeys = Object.keys(prevProps[key] || {});
            const nextKeys = Object.keys(nextProps[key]);
            if (prevKeys.length !== nextKeys.length) return false;
            for (const objKey of nextKeys) {
              if (prevProps[key][objKey] !== nextProps[key][objKey]) return false;
            }
          }
        } else {
          return false;
        }
      }
    }
    return true;
  });
};

// Hook for debounced values to prevent excessive API calls
export const useDebounce = (value, delay) => {
  const [debouncedValue, setDebouncedValue] = React.useState(value);

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedValue(value);
    }, delay);

    return () => {
      clearTimeout(handler);
    };
  }, [value, delay]);

  return debouncedValue;
};

// Hook for request deduplication
export const useRequestDeduplication = () => {
  const activeRequests = useRef(new Map());

  const dedupedRequest = useCallback(async (key, requestFn) => {
    if (activeRequests.current.has(key)) {
      return activeRequests.current.get(key);
    }

    const promise = requestFn().finally(() => {
      activeRequests.current.delete(key);
    });

    activeRequests.current.set(key, promise);
    return promise;
  }, []);

  useEffect(() => {
    // Capture the current ref value to avoid the warning
    const currentRequests = activeRequests.current;
    
    return () => {
      // Use the captured value in cleanup
      currentRequests.clear();
    };
  }, []);

  return dedupedRequest;
};

// Hook for safe async operations with cleanup
export const useSafeAsync = () => {
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const safeAsync = useCallback(async (asyncFn) => {
    try {
      const result = await asyncFn();
      if (mountedRef.current) {
        return { data: result, error: null };
      }
      return { data: null, error: null };
    } catch (error) {
      if (mountedRef.current) {
        return { data: null, error };
      }
      return { data: null, error: null };
    }
  }, []);

  return safeAsync;
};

export default {
  withPerformanceOptimization,
  useDebounce,
  useRequestDeduplication,
  useSafeAsync
};