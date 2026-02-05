
import React, { createContext, useContext, useEffect, useCallback } from 'react';

// Create monitoring context
const MonitoringContext = createContext(null);

// Error tracking and performance monitoring
class MonitoringService {
  constructor() {
    this.errors = [];
    this.performance = [];
    this.userActions = [];
    // Fix: Replace process.env.NODE_ENV with import.meta.env for browser compatibility (e.g., Vite)
    this.isEnabled = import.meta.env.PROD || false;
  }

  // Track errors
  trackError(error, context = {}) {
    // Fix: Replace process.env.NODE_ENV with import.meta.env for browser compatibility
    if (!this.isEnabled && !import.meta.env.DEV) return;
    
    const errorData = {
      message: error.message,
      stack: error.stack,
      timestamp: new Date().toISOString(),
      url: window.location.href,
      userAgent: navigator.userAgent,
      context
    };

    this.errors.push(errorData);
    
    // In production, send to error tracking service
    if (this.isEnabled) {
      this.sendToErrorService(errorData);
    } else {
      console.error('Tracked Error:', errorData);
    }
  }

  // Track performance metrics
  trackPerformance(metric, value, tags = {}) {
    // Fix: Replace process.env.NODE_ENV with import.meta.env for browser compatibility
    if (!this.isEnabled && !import.meta.env.DEV) return;

    const perfData = {
      metric,
      value,
      timestamp: new Date().toISOString(),
      tags,
      url: window.location.pathname
    };

    this.performance.push(perfData);
    
    if (this.isEnabled) {
      this.sendToAnalyticsService(perfData);
    } else {
      console.log('Performance Metric:', perfData);
    }
  }

  // Track user actions
  trackUserAction(action, properties = {}) {
    // Fix: Replace process.env.NODE_ENV with import.meta.env for browser compatibility
    if (!this.isEnabled && !import.meta.env.DEV) return;

    const actionData = {
      action,
      properties,
      timestamp: new Date().toISOString(),
      url: window.location.pathname,
      sessionId: this.getSessionId()
    };

    this.userActions.push(actionData);
    
    if (this.isEnabled) {
      this.sendToAnalyticsService(actionData);
    } else {
      console.log('User Action:', actionData);
    }
  }

  // Track page views
  trackPageView(pageName) {
    this.trackUserAction('page_view', { page: pageName });
  }

  // Track API calls
  trackAPICall(endpoint, method, duration, status) {
    this.trackPerformance('api_call_duration', duration, {
      endpoint,
      method,
      status
    });
  }

  // Get session ID (simple implementation)
  getSessionId() {
    let sessionId = sessionStorage.getItem('monitoring_session_id');
    if (!sessionId) {
      sessionId = Date.now().toString(36) + Math.random().toString(36).substr(2);
      sessionStorage.setItem('monitoring_session_id', sessionId);
    }
    return sessionId;
  }

  // Send to error tracking service (placeholder)
  async sendToErrorService(errorData) {
    try {
      // In a real app, replace with actual error service API
      await fetch('/api/errors', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(errorData)
      });
    } catch (err) {
      console.error('Failed to send error to tracking service:', err);
    }
  }

  // Send to analytics service (placeholder)
  async sendToAnalyticsService(data) {
    try {
      // In a real app, replace with actual analytics service API
      await fetch('/api/analytics', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data)
      });
    } catch (err) {
      console.error('Failed to send analytics data:', err);
    }
  }

  // Get performance insights
  getPerformanceInsights() {
    const apiCalls = this.performance.filter(p => p.metric === 'api_call_duration');
    const avgApiTime = apiCalls.reduce((sum, call) => sum + call.value, 0) / apiCalls.length || 0;
    
    const slowCalls = apiCalls.filter(call => call.value > 2000); // Slower than 2 seconds
    
    return {
      averageApiResponseTime: avgApiTime,
      slowApiCalls: slowCalls.length,
      totalErrors: this.errors.length,
      totalActions: this.userActions.length
    };
  }
}

// Create singleton instance
const monitoringService = new MonitoringService();

// Performance monitoring hook
export const usePerformanceMonitor = () => {
  const trackRender = useCallback((componentName, renderTime) => {
    monitoringService.trackPerformance('component_render_time', renderTime, {
      component: componentName
    });
  }, []);

  const trackInteraction = useCallback((interaction, duration = 0) => {
    monitoringService.trackUserAction('interaction', { interaction, duration });
  }, []);

  const startTiming = useCallback(() => {
    return performance.now();
  }, []);

  const endTiming = useCallback((startTime, label) => {
    const duration = performance.now() - startTime;
    monitoringService.trackPerformance(label, duration);
    return duration;
  }, []);

  return { trackRender, trackInteraction, startTiming, endTiming };
};

// Error boundary with monitoring
export class MonitoredErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true };
  }

  componentDidCatch(error, errorInfo) {
    monitoringService.trackError(error, {
      errorInfo,
      component: this.props.componentName || 'Unknown',
      props: this.props.errorContext
    });
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6 text-center">
          <h2 className="text-lg font-semibold text-red-600 mb-2">Something went wrong</h2>
          <p className="text-gray-600">We've been notified and are working on a fix.</p>
          <button 
            onClick={() => this.setState({ hasError: false })}
            className="mt-4 px-4 py-2 bg-blue-600 text-white rounded hover:bg-blue-700"
          >
            Try Again
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}

// Provider component
export const MonitoringProvider = ({ children }) => {
  useEffect(() => {
    // Track page navigation
    const handleNavigation = () => {
      monitoringService.trackPageView(window.location.pathname);
    };

    // Track unhandled errors
    const handleError = (event) => {
      monitoringService.trackError(event.error, {
        type: 'unhandled_error'
      });
    };

    // Track unhandled promise rejections
    const handleUnhandledRejection = (event) => {
      monitoringService.trackError(new Error(event.reason), {
        type: 'unhandled_promise_rejection'
      });
    };

    // Track performance metrics
    const trackWebVitals = () => {
      // Core Web Vitals monitoring
      if ('PerformanceObserver' in window) {
        const observer = new PerformanceObserver((list) => {
          for (const entry of list.getEntries()) {
            monitoringService.trackPerformance(entry.name, entry.value, {
              entryType: entry.entryType
            });
          }
        });
        
        observer.observe({ entryTypes: ['measure', 'navigation', 'paint'] });
      }
    };

    window.addEventListener('popstate', handleNavigation);
    window.addEventListener('error', handleError);
    window.addEventListener('unhandledrejection', handleUnhandledRejection);
    
    trackWebVitals();
    handleNavigation(); // Track initial page load

    return () => {
      window.removeEventListener('popstate', handleNavigation);
      window.removeEventListener('error', handleError);
      window.removeEventListener('unhandledrejection', handleUnhandledRejection);
    };
  }, []);

  return (
    <MonitoringContext.Provider value={monitoringService}>
      {children}
    </MonitoringContext.Provider>
  );
};

// Hook to use monitoring service
export const useMonitoring = () => {
  const context = useContext(MonitoringContext);
  if (!context) {
    throw new Error('useMonitoring must be used within a MonitoringProvider');
  }
  return context;
};

export default MonitoringProvider;
