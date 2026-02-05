import React, { useState, useEffect, useCallback } from 'react';
import { ConnectedDevice } from '@/entities/ConnectedDevice';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Watch, Smartphone, Glasses, Car, Plus, Trash2, BatteryFull, Wifi } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';
import { motion } from 'framer-motion';

const DeviceIcon = ({ type }) => {
  const icons = {
    smartwatch: <Watch />,
    smart_ring: <Watch />, // Placeholder
    airpods: <Watch />, // Placeholder
    car_system: <Car />,
    smart_glasses: <Glasses />,
    fitness_tracker: <Watch />, // Placeholder
  };
  return icons[type] || <Smartphone />;
};

export default function Devices() {
  const [devices, setDevices] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDevices = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const userDevices = await ConnectedDevice.filter({ user_email: { '$eq': user.email } });
      setDevices(userDevices);

      if (userDevices.length === 0) {
        // Create default devices for demonstration
        await ConnectedDevice.create({
          user_email: user.email,
          device_type: 'smartwatch',
          device_name: 'Galaxy Watch 6',
          device_id: 'DEV-SMW-123',
          battery_level: 88
        });
        await ConnectedDevice.create({
          user_email: user.email,
          device_type: 'car_system',
          device_name: 'Tesla Model Y',
          device_id: 'DEV-CAR-456',
          battery_level: 92
        });
        // Refetch after creation
        const freshDevices = await ConnectedDevice.filter({ user_email: { '$eq': user.email } });
        setDevices(freshDevices);
      }
    } catch (err) {
      toast.error("Failed to load connected devices.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchDevices();
  }, [fetchDevices]);

  const removeDevice = async (deviceId) => {
    if (!window.confirm("Are you sure you want to remove this device?")) return;
    try {
      await ConnectedDevice.delete(deviceId);
      setDevices(devices.filter(d => d.id !== deviceId));
      toast.success("Device removed successfully.");
    } catch (error) {
      toast.error("Failed to remove device.");
    }
  };

  const toggleDeviceActive = async (device, isActive) => {
    try {
      await ConnectedDevice.update(device.id, { is_active: isActive });
      setDevices(devices.map(d => d.id === device.id ? { ...d, is_active: isActive } : d));
      toast.success(`Device ${isActive ? 'enabled' : 'disabled'}.`);
    } catch (error) {
      toast.error("Failed to update device status.");
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Devices..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-2xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
          <h1 className="text-3xl font-black text-white">Connected Devices</h1>
          <Button disabled><Plus className="w-4 h-4 mr-2" />Add Device</Button>
        </div>
        <p className="text-gray-400">Manage devices that interact with your Nexyou profile, enabling features like Drop Mode and AR View.</p>
        
        {devices.length === 0 ? (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-8 text-center">
            <h3 className="text-xl font-bold text-white mb-2">No Devices Connected</h3>
            <p className="text-gray-400 mb-4">Connect a device to unlock powerful integrations.</p>
            <Button disabled><Plus className="w-4 h-4 mr-2" />Connect Your First Device</Button>
          </Card>
        ) : (
          <div className="space-y-4">
            {devices.map(device => (
              <motion.div key={device.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                  <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="text-3xl text-[#00FF9C]"><DeviceIcon type={device.device_type} /></div>
                      <div>
                        <h3 className="font-bold text-white">{device.device_name}</h3>
                        <p className="text-sm text-gray-400 capitalize">{device.device_type}</p>
                        <div className="flex items-center gap-2 text-xs text-gray-500 mt-1">
                          <Wifi className="w-3 h-3" /> Last sync: just now
                          <BatteryFull className="w-3 h-3" /> {device.battery_level}%
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-3">
                       <Switch checked={device.is_active} onCheckedChange={(val) => toggleDeviceActive(device, val)} />
                       <Button variant="ghost" size="icon" onClick={() => removeDevice(device.id)}>
                        <Trash2 className="w-4 h-4 text-red-500" />
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}