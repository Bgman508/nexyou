import React, { useState, useEffect, useCallback } from 'react';
import { EmergencyCheckIn } from '@/entities/EmergencyCheckIn';
import { MeshNetwork } from '@/entities/MeshNetwork';
import { User } from '@/entities/User';
import { sendNotification } from '@/functions/sendNotification';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Shield, AlertTriangle, MapPin, Users, Radio, Heart,
  CheckCircle, Phone, Wifi, Battery
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const StatusCard = ({ status, location, onUpdate }) => {
  const statusConfig = {
    safe: { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Safe' },
    injured: { icon: AlertTriangle, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'Injured' },
    missing: { icon: AlertTriangle, color: 'text-red-400', bg: 'bg-red-500/20', label: 'Missing' },
    helping: { icon: Heart, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Helping Others' },
    evacuating: { icon: AlertTriangle, color: 'text-orange-400', bg: 'bg-orange-500/20', label: 'Evacuating' }
  };

  const config = statusConfig[status] || statusConfig.safe;
  const StatusIcon = config.icon;

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-3">
          <Shield className="w-6 h-6 text-red-400" />
          Emergency Status
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`p-4 rounded-lg ${config.bg} flex items-center gap-3`}>
          <StatusIcon className={`w-6 h-6 ${config.color}`} />
          <div>
            <p className={`font-bold text-lg ${config.color}`}>{config.label}</p>
            <p className="text-xs text-gray-400">Current Status</p>
          </div>
        </div>

        {location && (
          <div className="flex items-center gap-2 text-sm text-gray-400">
            <MapPin className="w-4 h-4" />
            <span>{location.location_name || 'Current Location'}</span>
          </div>
        )}

        <Button onClick={onUpdate} className="w-full bg-red-600 hover:bg-red-700">
          Update Emergency Status
        </Button>
      </CardContent>
    </Card>
  );
};

const EmergencyNetworkCard = ({ network, onConnect }) => (
  <Card className="bg-gradient-to-br from-red-500/20 to-orange-500/20 border-red-500/50">
    <CardContent className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div className="flex items-center gap-3">
          <Radio className="w-5 h-5 text-red-400" />
          <div>
            <h4 className="font-bold text-white">{network.network_name}</h4>
            <p className="text-sm text-gray-400">{network.location?.location_name}</p>
          </div>
        </div>
        <Badge className="bg-red-500/20 text-red-400">Emergency</Badge>
      </div>
      
      <div className="grid grid-cols-2 gap-4 text-sm mb-4">
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="text-white">{network.connected_devices?.length || 0} connected</span>
        </div>
        <div className="flex items-center gap-2">
          <Wifi className="w-4 h-4 text-gray-400" />
          <span className="text-white">Range: {network.location?.radius || 500}m</span>
        </div>
      </div>
      
      <Button onClick={() => onConnect(network)} className="w-full bg-red-600 hover:bg-red-700">
        Connect to Emergency Network
      </Button>
    </CardContent>
  </Card>
);

const CheckInDialog = ({ isOpen, onClose, onSubmit }) => {
  const [status, setStatus] = useState('safe');
  const [emergencyType, setEmergencyType] = useState('other');
  const [message, setMessage] = useState('');
  const [needsHelp, setNeedsHelp] = useState(false);
  const [canHelp, setCanHelp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    setIsSubmitting(true);
    try {
      // Get current location
      const position = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
      );

      await onSubmit({
        status,
        emergency_type: emergencyType,
        message,
        needs_help: needsHelp,
        can_help_others: canHelp,
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy,
          location_name: 'Current Location'
        },
        verification_method: 'location'
      });

      onClose();
      // Reset form
      setStatus('safe');
      setEmergencyType('other');
      setMessage('');
      setNeedsHelp(false);
      setCanHelp(false);
    } catch (err) {
      toast.error('Failed to submit check-in. Location access required.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle>Emergency Check-In</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Your Status</label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger className="bg-white/5 border-white/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="safe">Safe</SelectItem>
                <SelectItem value="injured">Injured</SelectItem>
                <SelectItem value="helping">Helping Others</SelectItem>
                <SelectItem value="evacuating">Evacuating</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Emergency Type</label>
            <Select value={emergencyType} onValueChange={setEmergencyType}>
              <SelectTrigger className="bg-white/5 border-white/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="fire">Fire</SelectItem>
                <SelectItem value="natural_disaster">Natural Disaster</SelectItem>
                <SelectItem value="accident">Accident</SelectItem>
                <SelectItem value="medical">Medical Emergency</SelectItem>
                <SelectItem value="security">Security Incident</SelectItem>
                <SelectItem value="other">Other</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <Textarea
            placeholder="Additional details... (optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="bg-white/5 border-white/20 h-20 resize-none"
          />

          <div className="space-y-2">
            <label className="flex items-center gap-2">
              <input 
                type="checkbox" 
                checked={needsHelp} 
                onChange={(e) => setNeedsHelp(e.target.checked)}
                className="rounded border-white/20"
              />
              <span className="text-sm text-white">I need help</span>
            </label>
            <label className="flex items-center gap-2">
              <input 
                type="checkbox" 
                checked={canHelp} 
                onChange={(e) => setCanHelp(e.target.checked)}
                className="rounded border-white/20"
              />
              <span className="text-sm text-white">I can help others</span>
            </label>
          </div>

          <Button 
            onClick={handleSubmit} 
            disabled={isSubmitting} 
            className="w-full bg-red-600 hover:bg-red-700"
          >
            {isSubmitting ? <LoadingSpinner size="sm" /> : 'Submit Check-In'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function DisasterMode() {
  const [checkIn, setCheckIn] = useState(null);
  const [emergencyNetworks, setEmergencyNetworks] = useState([]);
  const [showCheckInDialog, setShowCheckInDialog] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      
      // Get user's latest check-in
      const checkIns = await EmergencyCheckIn.filter(
        { user_email: { '$eq': user.email } },
        '-created_date',
        1
      );
      if (checkIns.length > 0) {
        setCheckIn(checkIns[0]);
      }

      // Get emergency mesh networks
      const networks = await MeshNetwork.filter({ network_type: { '$eq': 'emergency' } });
      setEmergencyNetworks(networks);
    } catch (err) {
      toast.error('Failed to load disaster mode data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleCheckIn = async (checkInData) => {
    try {
      const user = await User.me();
      const newCheckIn = await EmergencyCheckIn.create({
        user_email: user.email,
        user_handle: user.full_name || 'User',
        ...checkInData,
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() // 24 hours
      });
      
      setCheckIn(newCheckIn);
      
      // Send notification to emergency contacts (simulated)
      try {
        await sendNotification({
          user_email: user.email,
          type: 'safety_alert',
          title: 'Emergency Check-In Received',
          message: `${user.full_name} has checked in as "${checkInData.status}" during the ${checkInData.emergency_type} emergency.`,
          channels: ['in_app', 'push', 'email']
        });
      } catch (err) {
        console.warn('Could not send emergency notification:', err);
      }

      toast.success('Emergency check-in submitted successfully!');
    } catch (err) {
      toast.error('Failed to submit check-in.');
    }
  };

  const handleConnectToNetwork = (network) => {
    toast.success(`Connecting to ${network.network_name}... (Demo mode)`);
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading disaster mode..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Shield className="text-red-500" />
            Disaster Mode
          </h1>
          <p className="text-gray-400 mt-2">Emergency check-ins and resilient communication</p>
        </motion.div>

        <CheckInDialog 
          isOpen={showCheckInDialog}
          onClose={() => setShowCheckInDialog(false)}
          onSubmit={handleCheckIn}
        />

        {/* Emergency Actions */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Card className="bg-gradient-to-br from-red-500/20 to-orange-500/20 border-red-500/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-3">
                <AlertTriangle className="w-6 h-6 text-red-400" />
                Quick Actions
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button 
                onClick={() => setShowCheckInDialog(true)} 
                className="w-full bg-red-600 hover:bg-red-700"
              >
                Emergency Check-In
              </Button>
              <Button 
                onClick={() => toast.info('Calling emergency services... (Demo mode)')} 
                className="w-full bg-yellow-600 hover:bg-yellow-700"
              >
                <Phone className="w-4 h-4 mr-2" />
                Call 911
              </Button>
              <Button 
                onClick={() => toast.info('Activating emergency mode... (Demo)')} 
                variant="outline" 
                className="w-full border-white/20"
              >
                <Battery className="w-4 h-4 mr-2" />
                Activate Battery Save Mode
              </Button>
            </CardContent>
          </Card>

          {checkIn && (
            <StatusCard 
              status={checkIn.status}
              location={checkIn.location}
              onUpdate={() => setShowCheckInDialog(true)}
            />
          )}
        </div>

        {/* Emergency Networks */}
        <section>
          <h3 className="text-xl font-bold text-white mb-4">Emergency Networks</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {emergencyNetworks.length > 0 ? (
              emergencyNetworks.map(network => (
                <EmergencyNetworkCard
                  key={network.id}
                  network={network}
                  onConnect={handleConnectToNetwork}
                />
              ))
            ) : (
              <Card className="col-span-full bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardContent className="p-8 text-center">
                  <Radio className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                  <h3 className="text-lg font-bold text-white mb-2">No Emergency Networks Available</h3>
                  <p className="text-gray-400">Emergency mesh networks will appear here when activated in your area.</p>
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* Safety Information */}
        <Card className="bg-gradient-to-br from-blue-500/20 to-purple-500/20 border-blue-500/50">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3">
              <Heart className="w-6 h-6 text-blue-400" />
              Safety Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <h4 className="font-bold text-white mb-2">During Emergencies</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Stay calm and assess your situation</li>
                  <li>• Check in regularly with loved ones</li>
                  <li>• Follow official emergency instructions</li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-white mb-2">Mesh Networks</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Work without internet or cell service</li>
                  <li>• Connect to nearby devices directly</li>
                  <li>• Share critical information locally</li>
                </ul>
              </div>
              <div>
                <h4 className="font-bold text-white mb-2">Battery Conservation</h4>
                <ul className="text-gray-300 space-y-1">
                  <li>• Lower screen brightness</li>
                  <li>• Close unused apps</li>
                  <li>• Use airplane mode when possible</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </ErrorBoundary>
  );
}