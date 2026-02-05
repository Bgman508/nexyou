
import React, { useState, useEffect, useCallback } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { CheckCircle, AlertCircle, Clock, RefreshCw } from 'lucide-react';

const DeploymentChecker = () => {
  const [checks, setChecks] = useState([]);
  const [isRunning, setIsRunning] = useState(false);

  const deploymentChecks = [
    {
      name: 'Environment Variables',
      check: () => {
        const required = ['VITE_STRIPE_PUBLISHABLE_KEY'];
        const missing = required.filter(key => !import.meta.env[key]);
        return {
          passed: missing.length === 0,
          message: missing.length > 0 ? `Missing: ${missing.join(', ')}` : 'All environment variables present'
        };
      }
    },
    {
      name: 'API Connectivity',
      check: async () => {
        try {
          // A custom timeout property for fetch is not standard.
          // Implement a AbortController for cross-browser compatibility.
          const controller = new AbortController();
          const timeoutId = setTimeout(() => controller.abort(), 5000); // 5 seconds timeout

          const response = await fetch('/api/health', { 
            method: 'GET',
            signal: controller.signal // Associate the signal with the fetch request
          });
          clearTimeout(timeoutId); // Clear the timeout if fetch completes in time

          return {
            passed: response.ok,
            message: response.ok ? 'API is responding' : `API returned ${response.status}`
          };
        } catch (error) {
          if (error.name === 'AbortError') {
            return {
              passed: false,
              message: 'API connection timed out after 5 seconds'
            };
          }
          return {
            passed: false,
            message: `API connection failed: ${error.message}`
          };
        }
      }
    },
    {
      name: 'Database Connection',
      check: async () => {
        try {
          // Test with a simple entity query
          // Ensure that the entity import is handled gracefully if the path or entity doesn't exist
          const { User } = await import('@/entities/User').catch(() => ({ User: null }));
          if (!User || typeof User.me !== 'function') {
            return {
              passed: false,
              message: 'User entity or its "me" method not found, cannot test DB connection.'
            };
          }
          await User.me();
          return {
            passed: true,
            message: 'Database connection successful'
          };
        } catch (error) {
          return {
            passed: false,
            message: `Database connection failed: ${error.message}`
          };
        }
      }
    },
    {
      name: 'Stripe Configuration',
      check: () => {
        const publishableKey = import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY;
        const isTestKey = publishableKey && typeof publishableKey === 'string' && publishableKey.startsWith('pk_test_');
        const isLiveKey = publishableKey && typeof publishableKey === 'string' && publishableKey.startsWith('pk_live_');
        
        return {
          passed: isTestKey || isLiveKey,
          message: isTestKey ? 'Stripe test mode configured' : 
                   isLiveKey ? 'Stripe live mode configured' : 
                   'Stripe not configured or key is invalid'
        };
      }
    },
    {
      name: 'Local Storage',
      check: () => {
        try {
          // Test for localStorage availability and write/read access
          const testKey = '__test_local_storage__';
          localStorage.setItem(testKey, testKey);
          const retrievedValue = localStorage.getItem(testKey);
          localStorage.removeItem(testKey);
          return {
            passed: retrievedValue === testKey,
            message: retrievedValue === testKey ? 'Local storage available' : 'Local storage test failed'
          };
        } catch (error) {
          return {
            passed: false,
            message: `Local storage not available or access denied: ${error.message}`
          };
        }
      }
    },
    {
      name: 'Geolocation API',
      check: async () => {
        // Check for navigator.geolocation availability
        if (!navigator.geolocation) {
          return {
            passed: false,
            message: 'Geolocation API not available in this browser'
          };
        }
        
        try {
          // Use a Promise to handle the async nature of getCurrentPosition
          await new Promise((resolve, reject) => {
            navigator.geolocation.getCurrentPosition(
              resolve,
              (error) => {
                // Specific error messages for geolocation failures
                switch (error.code) {
                  case error.PERMISSION_DENIED:
                    reject(new Error('Geolocation permission denied'));
                    break;
                  case error.POSITION_UNAVAILABLE:
                    reject(new Error('Geolocation position unavailable'));
                    break;
                  case error.TIMEOUT:
                    reject(new Error('Geolocation request timed out'));
                    break;
                  default:
                    reject(new Error(`Geolocation unknown error: ${error.message}`));
                }
              },
              { 
                timeout: 10000, // 10 seconds timeout for getting position
                maximumAge: 0, // No cached position
                enableHighAccuracy: false // Can reduce battery drain and speed up
              }
            );
          });
          return {
            passed: true,
            message: 'Geolocation API working'
          };
        } catch (error) {
          return {
            passed: false,
            message: `Geolocation failed: ${error.message}`
          };
        }
      }
    },
    {
      name: 'Camera/Media API',
      check: async () => {
        // Check for navigator.mediaDevices availability
        if (!navigator.mediaDevices) {
          return {
            passed: false,
            message: 'MediaDevices API not available in this browser'
          };
        }
        
        try {
          // Enumerate devices to check for video input (camera)
          const devices = await navigator.mediaDevices.enumerateDevices();
          const hasCamera = devices.some(device => device.kind === 'videoinput');
          return {
            passed: hasCamera,
            message: hasCamera ? 'Camera available' : 'No camera detected'
          };
        } catch (error) {
          // Handle potential security errors (e.g., camera access denied)
          return {
            passed: false,
            message: `Media API failed: ${error.message}`
          };
        }
      }
    },
    {
      name: 'Service Worker',
      check: () => {
        // Check for serviceWorker in navigator
        const swSupported = 'serviceWorker' in navigator;
        return {
          passed: swSupported,
          message: swSupported ? 'Service Worker supported' : 'Service Worker not supported in this browser'
        };
      }
    }
  ];

  const runChecks = useCallback(async () => {
    setIsRunning(true);
    const results = [];

    for (const check of deploymentChecks) {
      try {
        const result = await check.check();
        results.push({
          name: check.name,
          status: result.passed ? 'passed' : 'failed',
          message: result.message
        });
      } catch (error) {
        results.push({
          name: check.name,
          status: 'error',
          message: error.message
        });
      }
    }

    setChecks(results);
    setIsRunning(false);
  }, [deploymentChecks]); // Added deploymentChecks as dependency if it ever changes, though it's constant here.

  useEffect(() => {
    runChecks();
  }, [runChecks]);

  const getStatusIcon = (status) => {
    switch (status) {
      case 'passed':
        return <CheckCircle className="w-5 h-5 text-green-500" />;
      case 'failed':
        return <AlertCircle className="w-5 h-5 text-red-500" />;
      case 'error':
        return <AlertCircle className="w-5 h-5 text-yellow-500" />;
      default:
        return <Clock className="w-5 h-5 text-gray-500" />;
    }
  };

  const passedCount = checks.filter(check => check.status === 'passed').length;
  const totalCount = checks.length;
  const allPassed = passedCount === totalCount;

  return (
    <Card className="w-full max-w-2xl mx-auto">
      <CardHeader>
        <CardTitle className="flex items-center justify-between">
          <span>Deployment Readiness</span>
          <Button
            onClick={runChecks}
            disabled={isRunning}
            variant="outline"
            size="sm"
          >
            {isRunning ? (
              <RefreshCw className="w-4 h-4 animate-spin" />
            ) : (
              <RefreshCw className="w-4 h-4" />
            )}
            Recheck
          </Button>
        </CardTitle>
        <div className="text-sm text-gray-600">
          {passedCount}/{totalCount} checks passed
        </div>
      </CardHeader>
      <CardContent>
        <div className="space-y-3">
          {checks.map((check, index) => (
            <div key={index} className="flex items-center justify-between p-3 rounded-lg border">
              <div className="flex items-center gap-3">
                {getStatusIcon(check.status)}
                <span className="font-medium">{check.name}</span>
              </div>
              <span className="text-sm text-gray-600">{check.message}</span>
            </div>
          ))}
        </div>
        
        {checks.length > 0 && (
          <div className="mt-6 p-4 rounded-lg bg-gray-50">
            <div className="text-sm font-medium mb-2">
              {allPassed ? '🎉 Ready for Deployment!' : '⚠️ Issues Found'}
            </div>
            <div className="text-xs text-gray-600">
              {allPassed 
                ? 'All deployment checks passed. The application is ready for production.'
                : 'Please resolve the failed checks before deploying to production.'
              }
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default DeploymentChecker;
