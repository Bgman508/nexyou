
import React, { useState, useEffect, useCallback } from 'react';
import { DropSession } from '@/entities/DropSession';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Zap, MapPin, Users, Radio, Eye, EyeOff, 
  Navigation, Compass, Activity, Coffee, Gamepad, Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import LocationTracker from '../components/LocationTracker';

const MoodIcon = ({ mood, className = "w-5 h-5" }) => {
  const icons = {
    open: <Users className={className} />,
    focused: <Eye className={className} />,
    networking: <Radio className={className} />,
    party: <Music className={className} />,
    study: <Coffee className={className} />,
    chill: <Activity className={className} />,
    fitness: <Activity className={className} />,
    car_ride: <Navigation className={className} />,
    studio_session: <Gamepad className={className} />
  };
  return icons[mood] || <Users className={className} />;
};

const NearbyUserCard = ({ user, distance }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-[#00FF9C]/50 transition-all">
    <CardContent className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-12 h-12 bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-full flex items-center justify-center font-bold text-lg">
          {user.handle.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-bold text-white">@{user.handle}</p>
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <MoodIcon mood={user.mood} className="w-4 h-4" />
            <span>{user.mood.replace('_', ' ')}</span>
            <span>•</span>
            <MapPin className="w-3 h-3" />
            <span>{distance}m away</span>
          </div>
          {user.status_message && (
            <p className="text-sm text-gray-300 italic">"{user.status_message}"</p>
          )}
        </div>
      </div>
      <Button size="sm" className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
        Connect
      </Button>
    </CardContent>
  </Card>
);

export default function DropMode() {
  const [isActive, setIsActive] = useState(false);
  const [nearbyUsers, setNearbyUsers] = useState([]);
  const [currentSession, setCurrentSession] = useState(null);
  const [location, setLocation] = useState(null);
  const [handle, setHandle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  // Session settings
  const [mood, setMood] = useState('open');
  const [statusMessage, setStatusMessage] = useState('');
  const [visibilityRadius, setVisibilityRadius] = useState(100);

  const fetchUserData = useCallback(async () => {
    try {
      const user = await User.me();
      const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
      if (handles.length > 0) {
        setHandle(handles[0]);
        
        // Check if user has an active session
        const activeSessions = await DropSession.filter({
          user_email: { '$eq': user.email },
          is_active: { '$eq': true }
        });
        
        if (activeSessions.length > 0) {
          setCurrentSession(activeSessions[0]);
          setIsActive(true);
          setMood(activeSessions[0].mood);
          setStatusMessage(activeSessions[0].status_message || '');
          setVisibilityRadius(activeSessions[0].visibility_radius);
        }
      } else {
        toast.error('You need a handle to use Drop Mode');
      }
    } catch (error) {
      toast.error('You must be logged in to use Drop Mode');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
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
  };

  const fetchNearbyUsers = useCallback(async () => {
    if (!location) return;
    
    try {
      // Get all active drop sessions
      const allSessions = await DropSession.filter({
        is_active: { '$eq': true },
        expires_at: { '$gt': new Date().toISOString() }
      });
      
      // Filter by proximity (simplified - in production would use geo queries)
      const nearby = allSessions.filter(session => {
        if (session.user_email === handle?.owner_email) return false;
        
        const distance = calculateDistance(
          location.latitude, location.longitude,
          session.latitude, session.longitude
        );
        
        return distance <= Math.max(visibilityRadius, session.visibility_radius);
      }).map(session => ({
        ...session,
        distance: Math.round(calculateDistance(
          location.latitude, location.longitude,
          session.latitude, session.longitude
        ))
      }));
      
      setNearbyUsers(nearby);
    } catch (error) {
      console.error('Failed to fetch nearby users:', error);
    }
  }, [location, handle?.owner_email, visibilityRadius]);

  // Fetch nearby users when location changes
  useEffect(() => {
    if (isActive && location) {
      fetchNearbyUsers();
      // Set up polling for nearby users
      const interval = setInterval(fetchNearbyUsers, 10000); // Every 10 seconds
      return () => clearInterval(interval);
    }
  }, [isActive, location, fetchNearbyUsers]);

  const startDropMode = async () => {
    if (!location || !handle) {
      toast.error('Location access required for Drop Mode');
      return;
    }

    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 4); // 4 hour sessions

      const session = await DropSession.create({
        user_email: handle.owner_email,
        handle: handle.handle,
        latitude: location.latitude,
        longitude: location.longitude,
        status_message: statusMessage,
        mood: mood,
        visibility_radius: visibilityRadius,
        expires_at: expiresAt.toISOString(),
        location_name: location.name || 'Current Location'
      });

      setCurrentSession(session);
      setIsActive(true);
      toast.success('Drop Mode activated! You\'re now visible to nearby users.');
    } catch (error) {
      toast.error('Failed to start Drop Mode');
      console.error(error);
    }
  };

  const stopDropMode = async () => {
    if (!currentSession) return;

    try {
      await DropSession.update(currentSession.id, { is_active: false });
      setCurrentSession(null);
      setIsActive(false);
      setNearbyUsers([]);
      toast.success('Drop Mode deactivated');
    } catch (error) {
      toast.error('Failed to stop Drop Mode');
    }
  };

  const updateSession = async () => {
    if (!currentSession) return;

    try {
      await DropSession.update(currentSession.id, {
        status_message: statusMessage,
        mood: mood,
        visibility_radius: visibilityRadius
      });
      
      setCurrentSession({
        ...currentSession,
        status_message: statusMessage,
        mood: mood,
        visibility_radius: visibilityRadius
      });
      
      toast.success('Drop session updated!');
    } catch (error) {
      toast.error('Failed to update session');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered size="lg" text="Loading Drop Mode..." />;
  }

  if (!handle) {
    return (
      <div className="p-6 text-center">
        <Zap className="w-16 h-16 text-gray-500 mx-auto mb-4" />
        <h2 className="text-xl font-bold text-white mb-2">Handle Required</h2>
        <p className="text-gray-400">You need to claim a handle first to use Drop Mode.</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <LocationTracker onLocationUpdate={setLocation} />
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <div className="text-center">
          <motion.div 
            className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-2xl flex items-center justify-center"
            animate={{ 
              scale: isActive ? [1, 1.1, 1] : 1,
              rotate: isActive ? [0, 5, -5, 0] : 0 
            }}
            transition={{ 
              duration: 2, 
              repeat: isActive ? Infinity : 0 
            }}
          >
            <Zap className="w-10 h-10 text-black" />
          </motion.div>
          <h1 className="text-3xl font-black text-white mb-2">Drop Mode</h1>
          <p className="text-gray-400">Connect with people around you in real-time</p>
        </div>

        {/* Status Card */}
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <Radio className={isActive ? 'text-green-500' : 'text-gray-500'} />
              {isActive ? 'You are in Drop Mode' : 'Drop Mode Inactive'}
              {isActive && <Badge className="bg-green-500/20 text-green-400">Live</Badge>}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {location && (
              <div className="flex items-center gap-2 text-sm text-gray-400">
                <MapPin className="w-4 h-4" />
                <span>{location.name || `${location.latitude.toFixed(4)}, ${location.longitude.toFixed(4)}`}</span>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Your Mood</label>
                <Select value={mood} onValueChange={setMood}>
                  <SelectTrigger className="bg-white/5 border-white/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="open">🙂 Open to Chat</SelectItem>
                    <SelectItem value="focused">🎯 Focused</SelectItem>
                    <SelectItem value="networking">🤝 Networking</SelectItem>
                    <SelectItem value="party">🎉 Party Mode</SelectItem>
                    <SelectItem value="study">📚 Study Session</SelectItem>
                    <SelectItem value="chill">😎 Just Chilling</SelectItem>
                    <SelectItem value="fitness">💪 Working Out</SelectItem>
                    <SelectItem value="car_ride">🚗 Car Ride</SelectItem>
                    <SelectItem value="studio_session">🎵 Studio Time</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Visibility Range</label>
                <Select value={visibilityRadius.toString()} onValueChange={(value) => setVisibilityRadius(parseInt(value))}>
                  <SelectTrigger className="bg-white/5 border-white/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="50">50m - Very Close</SelectItem>
                    <SelectItem value="100">100m - Close</SelectItem>
                    <SelectItem value="200">200m - Nearby</SelectItem>
                    <SelectItem value="500">500m - Wide Area</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <Input
              placeholder="What's happening? (optional)"
              value={statusMessage}
              onChange={(e) => setStatusMessage(e.target.value)}
              className="bg-white/5 border-white/20"
            />

            <div className="flex gap-3">
              {!isActive ? (
                <Button 
                  onClick={startDropMode}
                  disabled={!location}
                  className="flex-1 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold"
                >
                  <Zap className="w-4 h-4 mr-2" />
                  Start Drop Mode
                </Button>
              ) : (
                <>
                  <Button onClick={updateSession} variant="outline" className="border-white/20 text-white">
                    Update Status
                  </Button>
                  <Button onClick={stopDropMode} className="bg-red-600 hover:bg-red-700">
                    <EyeOff className="w-4 h-4 mr-2" />
                    Stop Drop Mode
                  </Button>
                </>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Nearby Users */}
        {isActive && (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="text-white flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Compass /> 
                  Nearby Users ({nearbyUsers.length})
                </span>
                {nearbyUsers.length > 0 && (
                  <motion.div
                    animate={{ scale: [1, 1.2, 1] }}
                    transition={{ duration: 2, repeat: Infinity }}
                    className="w-3 h-3 bg-green-500 rounded-full"
                  />
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {nearbyUsers.length === 0 ? (
                <div className="text-center py-8">
                  <Users className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-400">No one nearby yet...</p>
                  <p className="text-sm text-gray-500 mt-2">Keep Drop Mode active to discover people around you!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  <AnimatePresence>
                    {nearbyUsers.map((user) => (
                      <motion.div
                        key={user.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, x: -50 }}
                      >
                        <NearbyUserCard user={user} distance={user.distance} />
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </div>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </ErrorBoundary>
  );
}
