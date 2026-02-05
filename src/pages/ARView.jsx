import React, { useState, useEffect, useCallback } from 'react';
import { DropSession } from '@/entities/DropSession';
import { ARGraffiti } from '@/entities/ARGraffiti';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Camera, Users, MapPin, Plus, Eye, Layers, 
  Compass, Wifi, Circle
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const ARPersonCard = ({ person, distance, onConnect }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    className="absolute bg-black/80 backdrop-blur-sm rounded-xl p-3 min-w-48 border border-[#00FF9C]/50"
    style={{
      left: `${Math.random() * 70 + 10}%`,
      top: `${Math.random() * 60 + 20}%`
    }}
  >
    <div className="flex items-center gap-3">
      <div className="w-10 h-10 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-full flex items-center justify-center font-bold text-black">
        {person.handle && person.handle.length > 0 ? person.handle.charAt(0).toUpperCase() : 'U'}
      </div>
      <div>
        <p className="text-white font-bold text-sm">@{person.handle || 'user'}</p>
        <p className="text-[#00FF9C] text-xs">{distance}m away</p>
        <p className="text-gray-400 text-xs">{person.status_message || 'Available to connect'}</p>
      </div>
    </div>
    <Button 
      onClick={() => onConnect(person)}
      size="sm" 
      className="w-full mt-2 bg-[#00FF9C] text-black text-xs h-6"
    >
      Connect
    </Button>
  </motion.div>
);

const GraffitiMarker = ({ graffiti, onView }) => (
  <motion.div
    initial={{ opacity: 0, scale: 0 }}
    animate={{ opacity: 1, scale: 1 }}
    className="absolute w-8 h-8 cursor-pointer"
    style={{
      left: `${Math.random() * 80 + 10}%`,
      top: `${Math.random() * 70 + 15}%`
    }}
    onClick={() => onView(graffiti)}
  >
    <div className="w-full h-full bg-purple-500/30 border-2 border-purple-400 rounded-full flex items-center justify-center animate-pulse">
      <Layers className="w-4 h-4 text-purple-300" />
    </div>
  </motion.div>
);

export default function ARView() {
  const [nearbyPeople, setNearbyPeople] = useState([]);
  const [arGraffiti, setArGraffiti] = useState([]);
  const [userLocation, setUserLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [cameraActive, setCameraActive] = useState(false);
  const [newGraffiti, setNewGraffiti] = useState('');
  const [showGraffitiDialog, setShowGraffitiDialog] = useState(false);

  const fetchNearbyData = useCallback(async () => {
    if (!userLocation) return;
    
    try {
      // Get nearby drop sessions (mock data for demo)
      const sessions = await DropSession.filter({ is_active: { '$eq': true } });
      setNearbyPeople(sessions.slice(0, 5)); // Limit for demo
      
      // Get AR graffiti in the area
      const graffiti = await ARGraffiti.list(null, 20);
      setArGraffiti(graffiti.slice(0, 8)); // Limit markers
      
    } catch (err) {
      console.error('Failed to fetch AR data:', err);
    }
  }, [userLocation]);

  useEffect(() => {
    const getUserLocation = () => {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(
          (position) => {
            setUserLocation({
              latitude: position.coords.latitude,
              longitude: position.coords.longitude
            });
            setIsLoading(false);
          },
          (error) => {
            toast.error('Location access required for AR features');
            setIsLoading(false);
          }
        );
      } else {
        toast.error('Geolocation not supported');
        setIsLoading(false);
      }
    };

    getUserLocation();
  }, []);

  useEffect(() => {
    if (userLocation) {
      fetchNearbyData();
    }
  }, [userLocation, fetchNearbyData]);

  const startCamera = () => {
    setCameraActive(true);
    toast.success('AR View activated! Point your camera around to see nearby people and content.');
  };

  const stopCamera = () => {
    setCameraActive(false);
  };

  const handleConnect = (person) => {
    toast.success(`Connecting with @${person.handle || 'user'}...`);
  };

  const handleViewGraffiti = (graffiti) => {
    toast.info(`AR Graffiti: "${graffiti.content}" by @${graffiti.creator_handle || 'anonymous'}`);
  };

  const createGraffiti = async () => {
    if (!newGraffiti.trim() || !userLocation) return;
    
    try {
      const user = await User.me();
      await ARGraffiti.create({
        creator_email: user.email,
        creator_handle: 'user',
        content: newGraffiti,
        latitude: userLocation.latitude,
        longitude: userLocation.longitude,
        location_name: 'Current Location'
      });
      
      setNewGraffiti('');
      setShowGraffitiDialog(false);
      toast.success('AR Graffiti created!');
      fetchNearbyData();
    } catch (err) {
      toast.error('Failed to create AR graffiti.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Initializing AR View..." />;
  }

  return (
    <ErrorBoundary>
      <div className="h-screen bg-black relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-gray-900 via-black to-gray-900">
          {cameraActive ? (
            <div className="relative w-full h-full bg-gray-900 flex items-center justify-center">
              <div className="absolute inset-0 bg-gradient-to-b from-blue-900/20 to-purple-900/20">
                <div className="absolute inset-0 bg-pattern opacity-50" />
              </div>

              <AnimatePresence>
                {nearbyPeople.map((person, idx) => (
                  <ARPersonCard
                    key={person.id || idx}
                    person={person}
                    distance={Math.floor(Math.random() * 200 + 50)}
                    onConnect={handleConnect}
                  />
                ))}
              </AnimatePresence>

              <AnimatePresence>
                {arGraffiti.map((graffiti, idx) => (
                  <GraffitiMarker
                    key={graffiti.id || idx}
                    graffiti={graffiti}
                    onView={handleViewGraffiti}
                  />
                ))}
              </AnimatePresence>

              <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2">
                <Circle className="w-8 h-8 text-[#00FF9C] opacity-50" />
              </div>
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-white">
              <Camera className="w-20 h-20 text-[#00FF9C] mb-6" />
              <h2 className="text-2xl font-bold mb-4">AR Network View</h2>
              <p className="text-gray-400 text-center mb-8 max-w-md">
                See nearby Nexyou users and AR content in real-time through your camera
              </p>
              <Button onClick={startCamera} className="bg-[#00FF9C] text-black text-lg px-8 py-4">
                <Eye className="w-5 h-5 mr-2" />
                Start AR View
              </Button>
            </div>
          )}
        </div>

        {cameraActive && (
          <div className="absolute top-0 left-0 right-0 z-10">
            <div className="flex justify-between items-center p-4">
              <div className="flex gap-2">
                <Badge className="bg-green-500/20 text-green-400 flex items-center gap-2">
                  <Wifi className="w-3 h-3" />
                  {nearbyPeople.length} nearby
                </Badge>
                <Badge className="bg-purple-500/20 text-purple-400 flex items-center gap-2">
                  <Layers className="w-3 h-3" />
                  {arGraffiti.length} AR items
                </Badge>
              </div>
              
              <div className="flex gap-2">
                <Dialog open={showGraffitiDialog} onOpenChange={setShowGraffitiDialog}>
                  <DialogTrigger asChild>
                    <Button size="sm" variant="outline" className="bg-black/50 border-white/20 text-white">
                      <Plus className="w-4 h-4" />
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="bg-black/90 text-white border-white/20">
                    <DialogHeader>
                      <DialogTitle>Create AR Graffiti</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <Input
                        placeholder="Leave a message in AR space..."
                        value={newGraffiti}
                        onChange={(e) => setNewGraffiti(e.target.value)}
                        className="bg-white/10 border-white/20"
                      />
                      <Button onClick={createGraffiti} className="w-full bg-[#00FF9C] text-black">
                        Create Graffiti
                      </Button>
                    </div>
                  </DialogContent>
                </Dialog>
                
                <Button onClick={stopCamera} size="sm" variant="outline" className="bg-black/50 border-white/20 text-white">
                  Exit AR
                </Button>
              </div>
            </div>
          </div>
        )}

        {cameraActive && (
          <div className="absolute bottom-4 left-4 right-4">
            <div className="grid grid-cols-3 gap-2">
              <Card className="bg-black/50 border-white/20">
                <CardContent className="p-2 text-center">
                  <Users className="w-4 h-4 mx-auto mb-1 text-[#00FF9C]" />
                  <p className="text-xs text-white font-bold">{nearbyPeople.length}</p>
                  <p className="text-xs text-gray-400">People</p>
                </CardContent>
              </Card>
              
              <Card className="bg-black/50 border-white/20">
                <CardContent className="p-2 text-center">
                  <MapPin className="w-4 h-4 mx-auto mb-1 text-purple-400" />
                  <p className="text-xs text-white font-bold">{arGraffiti.length}</p>
                  <p className="text-xs text-gray-400">AR Items</p>
                </CardContent>
              </Card>
              
              <Card className="bg-black/50 border-white/20">
                <CardContent className="p-2 text-center">
                  <Compass className="w-4 h-4 mx-auto mb-1 text-blue-400" />
                  <p className="text-xs text-white font-bold">200m</p>
                  <p className="text-xs text-gray-400">Range</p>
                </CardContent>
              </Card>
            </div>
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}