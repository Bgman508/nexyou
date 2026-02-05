import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { ConnectedDevice } from '@/entities/ConnectedDevice';
import { DropSession } from '@/entities/DropSession';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Car, Navigation, Radio, 
  MapPin, Bluetooth
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const CarStatusCard = ({ isConnected, onToggle }) => (
  <Card className={`${isConnected ? 'bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500/50' : 'bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10'}`}>
    <CardHeader>
      <CardTitle className="flex items-center gap-3">
        <Car className={isConnected ? 'text-blue-400' : 'text-gray-400'} />
        Car Connection
        <Badge className={isConnected ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}>
          {isConnected ? 'Connected' : 'Disconnected'}
        </Badge>
      </CardTitle>
    </CardHeader>
    <CardContent className="space-y-4">
      {isConnected ? (
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Vehicle</span>
            <span className="text-white">Tesla Model 3</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Battery</span>
            <span className="text-green-400">85%</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Range</span>
            <span className="text-white">245 miles</span>
          </div>
          <div className="flex justify-between items-center">
            <span className="text-gray-400">Speed</span>
            <span className="text-white">0 mph</span>
          </div>
        </div>
      ) : (
        <div className="text-center py-4">
          <p className="text-gray-400 mb-4">Connect your vehicle to enable Car Mode features</p>
          <Button onClick={onToggle} className="bg-[#00FF9C] text-black">
            <Bluetooth className="w-4 h-4 mr-2" />
            Connect Vehicle
          </Button>
        </div>
      )}
    </CardContent>
  </Card>
);

const NearbyDriverCard = ({ driver, distance, onConnect }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-10 h-10 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-full flex items-center justify-center font-bold text-black">
          <Car className="w-5 h-5" />
        </div>
        <div className="flex-1">
          <p className="font-bold text-white">@{driver.handle || 'driver'}</p>
          <p className="text-xs text-[#00FF9C]">{distance}m away</p>
        </div>
        <Badge className="bg-blue-500/20 text-blue-400">
          {driver.mood === 'car_ride' ? 'Road Trip' : 'Driving'}
        </Badge>
      </div>
      
      <p className="text-sm text-gray-400 mb-3">
        {driver.status_message || 'On the road'}
      </p>
      
      <Button onClick={() => onConnect(driver)} size="sm" className="w-full bg-[#00FF9C] text-black">
        <Radio className="w-4 h-4 mr-2" />
        Connect
      </Button>
    </CardContent>
  </Card>
);

export default function CarMode() {
  const [user, setUser] = useState(null);
  const [carConnected, setCarConnected] = useState(false);
  const [carModeActive, setCarModeActive] = useState(false);
  const [connectedDevices, setConnectedDevices] = useState([]);
  const [nearbyDrivers, setNearbyDrivers] = useState([]);
  const [carSettings, setCarSettings] = useState({
    autoConnect: true,
    voiceCommands: true,
    musicSync: true,
    navigationSharing: false,
    emergencyMode: true
  });
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Get connected car devices
      const devices = await ConnectedDevice.filter({ 
        user_email: { '$eq': currentUser.email },
        device_type: { '$eq': 'car_system' }
      });
      setConnectedDevices(devices);
      setCarConnected(devices.length > 0);
      
      // Get nearby drivers
      const driverSessions = await DropSession.filter({ 
        mood: { '$eq': 'car_ride' },
        is_active: { '$eq': true }
      });
      setNearbyDrivers(driverSessions.slice(0, 6));
      
    } catch (err) {
      console.error('Failed to load car mode data:', err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const toggleCarConnection = async () => {
    if (!carConnected) {
      try {
        await ConnectedDevice.create({
          user_email: user.email,
          device_type: 'car_system',
          device_name: 'Tesla Model 3',
          device_id: 'tesla_' + Date.now(),
          sync_settings: {
            car_mode_enabled: true,
            sync_drop_mode: true,
            sync_notifications: true
          }
        });
        
        setCarConnected(true);
        toast.success('Car connected successfully!');
      } catch (err) {
        toast.error('Failed to connect car.');
      }
    } else {
      setCarConnected(false);
      toast.success('Car disconnected.');
    }
  };

  const activateCarMode = async () => {
    setCarModeActive(true);
    
    // Activate drop mode with car_ride mood
    try {
      if ('geolocation' in navigator) {
        navigator.geolocation.getCurrentPosition(async (position) => {
          await DropSession.create({
            user_email: user.email,
            handle: user.email.split('@')[0],
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            status_message: 'On a road trip - looking for travel buddies!',
            mood: 'car_ride',
            visibility_radius: 2000, // Larger radius for driving
            expires_at: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString() // 4 hours
          });
        });
      }
    } catch (err) {
      console.error('Failed to activate car mode:', err);
    }
    
    toast.success('Car Mode activated! Other drivers can now see you on the road.');
  };

  const deactivateCarMode = () => {
    setCarModeActive(false);
    toast.success('Car Mode deactivated.');
  };

  const connectWithDriver = (driver) => {
    toast.success(`Connected with @${driver.handle}! Safe travels together.`);
  };

  const updateSetting = (setting, value) => {
    setCarSettings(prev => ({ ...prev, [setting]: value }));
    toast.success(`${setting.replace(/([A-Z])/g, ' $1').toLowerCase()} ${value ? 'enabled' : 'disabled'}`);
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Car Mode..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Car className="text-blue-500" />
            Car Mode
          </h1>
          <p className="text-gray-400 mt-2">Connect your vehicle and network with fellow drivers</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <CarStatusCard isConnected={carConnected} onToggle={toggleCarConnection} />
          
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="flex items-center gap-3 text-white">
                <Navigation className="text-green-500" />
                Car Mode Status
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {carModeActive ? (
                <div className="space-y-3">
                  <Badge className="bg-green-500/20 text-green-400 w-full justify-center py-2">
                    Car Mode Active
                  </Badge>
                  <p className="text-sm text-gray-400">
                    You're visible to other drivers within 2km radius
                  </p>
                  <Button onClick={deactivateCarMode} variant="outline" className="w-full">
                    Deactivate Car Mode
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm text-gray-400">
                    Activate Car Mode to connect with nearby drivers and share your journey
                  </p>
                  <Button 
                    onClick={activateCarMode} 
                    disabled={!carConnected}
                    className="w-full bg-[#00FF9C] text-black"
                  >
                    <Radio className="w-4 h-4 mr-2" />
                    Activate Car Mode
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="drivers" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/5">
            <TabsTrigger value="drivers">Nearby Drivers</TabsTrigger>
            <TabsTrigger value="navigation">Navigation</TabsTrigger>
            <TabsTrigger value="settings">Car Settings</TabsTrigger>
          </TabsList>

          <TabsContent value="drivers">
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <h2 className="text-xl font-bold text-white">Fellow Road Travelers</h2>
                <Badge className="bg-blue-500/20 text-blue-400">
                  {nearbyDrivers.length} drivers nearby
                </Badge>
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {nearbyDrivers.map((driver, idx) => (
                  <NearbyDriverCard
                    key={driver.id || idx}
                    driver={driver}
                    distance={Math.floor(Math.random() * 2000) + 500}
                    onConnect={connectWithDriver}
                  />
                ))}
              </div>

              {nearbyDrivers.length === 0 && (
                <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                  <Car className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-white">No drivers nearby</h3>
                  <p className="text-gray-400">Activate Car Mode to see and connect with fellow travelers!</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="navigation">
            <div className="space-y-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardContent className="p-6">
                  <div className="flex items-center justify-center py-12">
                    <div className="text-center">
                      <Navigation className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                      <h3 className="text-xl font-bold text-white">Navigation Integration</h3>
                      <p className="text-gray-400">Connect with your car's navigation system for route sharing</p>
                      <Button className="mt-4 bg-[#00FF9C] text-black">
                        <MapPin className="w-4 h-4 mr-2" />
                        Enable Navigation
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="settings">
            <div className="space-y-4">
              <h2 className="text-xl font-bold text-white">Car Mode Settings</h2>
              
              <div className="space-y-4">
                {Object.entries(carSettings).map(([key, value]) => (
                  <Card key={key} className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="text-white font-medium">
                            {key.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                          </p>
                          <p className="text-sm text-gray-400">
                            {key === 'autoConnect' && 'Automatically connect when entering vehicle'}
                            {key === 'voiceCommands' && 'Enable voice control for car functions'}
                            {key === 'musicSync' && 'Sync music preferences with car stereo'}
                            {key === 'navigationSharing' && 'Share navigation routes with connections'}
                            {key === 'emergencyMode' && 'Enable emergency location sharing'}
                          </p>
                        </div>
                        <Switch 
                          checked={value} 
                          onCheckedChange={(checked) => updateSetting(key, checked)}
                        />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}