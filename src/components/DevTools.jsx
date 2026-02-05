
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { 
  Bug, Activity, Trash2, Download 
} from 'lucide-react';
import { useMonitoring } from './MonitoringProvider';

const DevTools = () => {
  const [isVisible, setIsVisible] = useState(false);
  const [activeTab, setActiveTab] = useState('errors');
  const monitoring = useMonitoring();

  // Show dev tools only in development
  useEffect(() => {
    // Fix: Using import.meta.env.DEV for better browser compatibility in modern bundlers like Vite
    const isDev = import.meta.env.DEV; 
    const showDevTools = localStorage.getItem('show_dev_tools') === 'true';
    setIsVisible(isDev || showDevTools);

    // Keyboard shortcut to toggle dev tools
    const handleKeyDown = (e) => {
      if (e.ctrlKey && e.shiftKey && e.key === 'D') {
        setIsVisible(prev => {
          const newValue = !prev;
          localStorage.setItem('show_dev_tools', newValue.toString());
          return newValue;
        });
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  const clearAllData = () => {
    if (window.confirm('Clear all local data? This will reset the app state.')) {
      localStorage.clear();
      sessionStorage.clear();
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.getRegistrations().then(registrations => {
          registrations.forEach(registration => registration.unregister());
        });
      }
      window.location.reload();
    }
  };

  const exportLogs = () => {
    const insights = monitoring.getPerformanceInsights();
    const data = {
      timestamp: new Date().toISOString(),
      insights,
      errors: monitoring.errors,
      performance: monitoring.performance,
      userActions: monitoring.userActions
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `nexyou-logs-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const simulateError = () => {
    throw new Error('Simulated error for testing');
  };

  const testNotification = () => {
    if ('Notification' in window) {
      Notification.requestPermission().then(permission => {
        if (permission === 'granted') {
          new Notification('Test Notification', {
            body: 'This is a test notification from Nexyou dev tools',
            icon: '/favicon.ico'
          });
        }
      });
    }
  };

  const insights = monitoring.getPerformanceInsights();

  if (!isVisible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-50">
      <Card className="w-80 max-h-96 overflow-hidden shadow-2xl border-2 border-yellow-300">
        <CardHeader className="pb-2 bg-yellow-50">
          <CardTitle className="text-sm flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Bug className="w-4 h-4" />
              Dev Tools
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setIsVisible(false)}
              className="h-6 w-6 p-0"
            >
              ×
            </Button>
          </CardTitle>
          
          <div className="flex gap-1">
            {['errors', 'performance', 'tools'].map(tab => (
              <Button
                key={tab}
                variant={activeTab === tab ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setActiveTab(tab)}
                className="text-xs h-6 px-2"
              >
                {tab}
              </Button>
            ))}
          </div>
        </CardHeader>

        <CardContent className="p-3 overflow-y-auto max-h-64">
          {activeTab === 'errors' && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span>Total Errors:</span>
                <Badge variant="destructive">{insights.totalErrors}</Badge>
              </div>
              
              {monitoring.errors.slice(-5).map((error, index) => (
                <div key={index} className="text-xs bg-red-50 p-2 rounded border-l-2 border-red-300">
                  <div className="font-mono text-red-700 truncate">
                    {error.message}
                  </div>
                  <div className="text-gray-500 text-xs">
                    {new Date(error.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              ))}
              
              {monitoring.errors.length === 0 && (
                <div className="text-xs text-gray-500 text-center py-4">
                  No errors logged
                </div>
              )}
            </div>
          )}

          {activeTab === 'performance' && (
            <div className="space-y-2">
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="bg-blue-50 p-2 rounded">
                  <div className="font-semibold">Avg API Time</div>
                  <div className="text-blue-600">
                    {insights.averageApiResponseTime.toFixed(0)}ms
                  </div>
                </div>
                <div className="bg-yellow-50 p-2 rounded">
                  <div className="font-semibold">Slow Calls</div>
                  <div className="text-yellow-600">{insights.slowApiCalls}</div>
                </div>
                <div className="bg-green-50 p-2 rounded">
                  <div className="font-semibold">User Actions</div>
                  <div className="text-green-600">{insights.totalActions}</div>
                </div>
                <div className="bg-purple-50 p-2 rounded">
                  <div className="font-semibold">Memory</div>
                  <div className="text-purple-600">
                    {performance.memory ? 
                      `${(performance.memory.usedJSHeapSize / 1024 / 1024).toFixed(1)}MB` : 
                      'N/A'
                    }
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'tools' && (
            <div className="space-y-2">
              <Button
                size="sm"
                variant="outline"
                onClick={clearAllData}
                className="w-full justify-start text-xs h-7"
              >
                <Trash2 className="w-3 h-3 mr-2" />
                Clear All Data
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                onClick={exportLogs}
                className="w-full justify-start text-xs h-7"
              >
                <Download className="w-3 h-3 mr-2" />
                Export Logs
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                onClick={simulateError}
                className="w-full justify-start text-xs h-7"
              >
                <Bug className="w-3 h-3 mr-2" />
                Simulate Error
              </Button>
              
              <Button
                size="sm"
                variant="outline"
                onClick={testNotification}
                className="w-full justify-start text-xs h-7"
              >
                <Activity className="w-3 h-3 mr-2" />
                Test Notification
              </Button>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

export default DevTools;
