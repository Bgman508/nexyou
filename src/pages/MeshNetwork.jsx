import React, { useState, useEffect, useCallback } from 'react';
import { MeshNetwork } from '@/entities/MeshNetwork';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Radio, Users, Plus, Signal, 
  MessageCircle, AlertTriangle, Wifi
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const NetworkCard = ({ network, onJoin, onManage }) => {
  const getNetworkTypeColor = (type) => {
    switch (type) {
      case 'emergency': return 'bg-red-500/20 text-red-400';
      case 'festival': return 'bg-purple-500/20 text-purple-400';
      case 'protest': return 'bg-orange-500/20 text-orange-400';
      default: return 'bg-blue-500/20 text-blue-400';
    }
  };

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-white text-lg flex items-center gap-2">
              <Radio className="w-5 h-5 text-green-400" />
              {network.network_name}
            </CardTitle>
            <p className="text-sm text-gray-400">{network.location?.location_name}</p>
          </div>
          <Badge className={getNetworkTypeColor(network.network_type)}>
            {network.network_type}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-gray-400" />
            <span className="text-white">{network.connected_devices?.length || 0} devices</span>
          </div>
          <div className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4 text-gray-400" />
            <span className="text-white">{network.message_queue?.length || 0} messages</span>
          </div>
          <div className="flex items-center gap-2">
            <Signal className="w-4 h-4 text-gray-400" />
            <span className="text-white">Range: {network.location?.radius || 500}m</span>
          </div>
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-gray-400" />
            <span className={network.is_active ? 'text-green-400' : 'text-red-400'}>
              {network.is_active ? 'Active' : 'Inactive'}
            </span>
          </div>
        </div>
        
        <div className="flex gap-2">
          <Button onClick={() => onJoin(network)} className="flex-1 bg-[#00FF9C] text-black">
            <Wifi className="w-4 h-4 mr-2" />
            Join Network
          </Button>
          <Button onClick={() => onManage(network)} variant="outline" size="sm">
            Manage
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const CreateNetworkDialog = ({ isOpen, onClose, onCreate }) => {
  const [networkName, setNetworkName] = useState('');
  const [networkType, setNetworkType] = useState('general');
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!networkName.trim()) return;
    
    setIsCreating(true);
    try {
      const user = await User.me();
      
      // Get user location
      const position = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
      );

      await onCreate({
        network_id: `mesh-${Date.now()}`,
        network_name: networkName,
        coordinator_email: user.email,
        network_type: networkType,
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          radius: 1000,
          location_name: 'Current Location'
        }
      });

      setNetworkName('');
      setNetworkType('general');
      onClose();
    } catch (err) {
      toast.error('Failed to create mesh network. Location access required.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle>Create Mesh Network</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Network name (e.g., 'Concert Mesh', 'Emergency Comms')"
            value={networkName}
            onChange={(e) => setNetworkName(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <Select value={networkType} onValueChange={setNetworkType}>
            <SelectTrigger className="bg-white/5 border-white/20">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="general">General</SelectItem>
              <SelectItem value="emergency">Emergency</SelectItem>
              <SelectItem value="festival">Festival/Event</SelectItem>
              <SelectItem value="protest">Protest/Rally</SelectItem>
            </SelectContent>
          </Select>
          <Button 
            onClick={handleCreate} 
            disabled={isCreating || !networkName.trim()} 
            className="w-full bg-[#00FF9C] text-black"
          >
            {isCreating ? <LoadingSpinner size="sm" /> : 'Create Network'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function MeshNetworkPage() {
  const [networks, setNetworks] = useState([]);
  const [myNetworks, setMyNetworks] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [user, setUser] = useState(null);

  const fetchNetworks = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      const allNetworks = await MeshNetwork.list();
      const publicNetworks = allNetworks.filter(n => n.coordinator_email !== currentUser.email);
      const userNetworks = allNetworks.filter(n => n.coordinator_email === currentUser.email);

      setNetworks(publicNetworks);
      setMyNetworks(userNetworks);
    } catch (err) {
      toast.error('Failed to load mesh networks.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchNetworks();
  }, [fetchNetworks]);

  const handleCreateNetwork = async (networkData) => {
    try {
      await MeshNetwork.create(networkData);
      toast.success('Mesh network created successfully!');
      fetchNetworks();
    } catch (err) {
      toast.error('Failed to create mesh network.');
    }
  };

  const handleJoinNetwork = (network) => {
    toast.success(`Joining ${network.network_name}... (Demo mode - no actual connection)`);
  };

  const handleManageNetwork = (network) => {
    toast.info(`Managing ${network.network_name}... (Feature coming soon)`);
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading mesh networks..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Radio className="text-green-500" />
            Mesh Networks
          </h1>
          <p className="text-gray-400 mt-2">Decentralized communication when traditional networks fail</p>
        </motion.div>

        <CreateNetworkDialog 
          isOpen={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onCreate={handleCreateNetwork}
        />

        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Available Networks</h2>
            <p className="text-sm text-gray-400">Join mesh networks in your area</p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)} className="bg-[#00FF9C] text-black">
            <Plus className="w-4 h-4 mr-2" />
            Create Network
          </Button>
        </div>

        {myNetworks.length > 0 && (
          <section>
            <h3 className="text-lg font-bold text-white mb-4">My Networks</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {myNetworks.map(network => (
                <NetworkCard
                  key={network.id}
                  network={network}
                  onJoin={handleJoinNetwork}
                  onManage={handleManageNetwork}
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="text-lg font-bold text-white mb-4">Public Networks</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {networks.length > 0 ? networks.map(network => (
              <NetworkCard
                key={network.id}
                network={network}
                onJoin={handleJoinNetwork}
                onManage={handleManageNetwork}
              />
            )) : (
              <div className="col-span-full text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                <Radio className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white">No networks nearby</h3>
                <p className="text-gray-400">Create the first mesh network in your area!</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}