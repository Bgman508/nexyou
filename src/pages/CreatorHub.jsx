
import React, { useState, useEffect, useCallback } from 'react';
import { CreatorProfile } from '@/entities/CreatorProfile';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Star, DollarSign, Users, BarChart2, Plus, Trash2,
  Bitcoin, Wallet, Handshake, CreditCard, Banknote
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import SendPaymentModal from '../components/SendPaymentModal';

const StatCard = ({ icon, title, value }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
      <CardTitle className="text-sm font-medium text-gray-400">{title}</CardTitle>
      <div className="text-gray-500">{icon}</div>
    </CardHeader>
    <CardContent>
      <div className="text-2xl font-bold text-white">{value}</div>
    </CardContent>
  </Card>
);

const PaymentMethodIcon = ({ type }) => {
  const icons = {
    venmo: <Handshake className="w-5 h-5 text-[#3D95CE]" />,
    cashapp: <Banknote className="w-5 h-5 text-[#00D632]" />,
    paypal: <Wallet className="w-5 h-5 text-[#0070BA]" />,
    stripe: <CreditCard className="w-5 h-5 text-[#635BFF]" />,
    bitcoin: <Bitcoin className="w-5 h-5 text-[#F7931A]" />,
  };
  return icons[type] || <DollarSign className="w-5 h-5" />;
};

const AddPaymentMethodDialog = ({ isOpen, onClose, onAdd }) => {
  const [type, setType] = useState('venmo');
  const [address, setAddress] = useState('');
  const [displayName, setDisplayName] = useState('');

  const handleSubmit = () => {
    if (!address.trim() || !displayName.trim()) {
      toast.error('All fields are required.');
      return;
    }
    onAdd({ type, address, displayName, is_active: true });
    setType('venmo');
    setAddress('');
    setDisplayName('');
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle>Add Payment Method</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Select value={type} onValueChange={setType}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="venmo">Venmo</SelectItem>
              <SelectItem value="cashapp">Cash App</SelectItem>
              <SelectItem value="paypal">PayPal</SelectItem>
              <SelectItem value="stripe">Stripe</SelectItem>
              <SelectItem value="bitcoin">Bitcoin</SelectItem>
            </SelectContent>
          </Select>
          <Input placeholder="Username or Address" value={address} onChange={e => setAddress(e.target.value)} />
          <Input placeholder="Display Name (e.g. 'My Venmo')" value={displayName} onChange={e => setDisplayName(e.target.value)} />
          <Button onClick={handleSubmit} className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black">Add Method</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function CreatorHub() {
  const [profile, setProfile] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAddPaymentOpen, setIsAddPaymentOpen] = useState(false);
  const [isTipModalOpen, setIsTipModalOpen] = useState(false);
  const [handle, setHandle] = useState(null);

  const fetchCreatorData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const handles = await Handle.filter({ owner_email: { '$eq': user.email } });

      if (handles.length === 0) {
        toast.error("You need a handle to access the Creator Hub.");
        setIsLoading(false);
        return;
      }
      setHandle(handles[0]);

      let creatorProfiles = await CreatorProfile.filter({ handle_id: { '$eq': handles[0].id } });
      if (creatorProfiles.length === 0) {
        const newProfile = await CreatorProfile.create({
          handle_id: handles[0].id,
          user_email: user.email,
          creator_type: 'entrepreneur',
          fan_stats: { total_fans: 0, irl_connections: 0, revenue_total: 0 },
        });
        setProfile(newProfile);
      } else {
        setProfile(creatorProfiles[0]);
      }
    } catch (err) {
      toast.error("Failed to load creator data.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchCreatorData();
  }, [fetchCreatorData]);
  
  const addPaymentMethod = async (newMethod) => {
    const updatedMethods = [...(profile.payment_methods || []), newMethod];
    try {
      const updatedProfile = await CreatorProfile.update(profile.id, { payment_methods: updatedMethods });
      setProfile(updatedProfile);
      toast.success("Payment method added!");
    } catch (error) {
      toast.error("Failed to add payment method.");
    }
  };
  
  const removePaymentMethod = async (address) => {
    const updatedMethods = profile.payment_methods.filter(m => m.address !== address);
     try {
      const updatedProfile = await CreatorProfile.update(profile.id, { payment_methods: updatedMethods });
      setProfile(updatedProfile);
      toast.success("Payment method removed!");
    } catch (error) {
      toast.error("Failed to remove payment method.");
    }
  };

  const handleWithdraw = () => {
    toast.info("Withdrawal Feature", {
        description: "In a real app, this would initiate a transfer to your connected bank account or crypto wallet."
    });
  };

  if (isLoading) return <LoadingSpinner centered text="Loading Creator Hub..." />;
  
  if (!handle || !profile) {
    return (
      <div className="p-6 text-center">
        <h2 className="text-xl font-bold text-white">Handle Required</h2>
        <p className="text-gray-400">Please claim a handle to unlock creator features.</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <SendPaymentModal
        isOpen={isTipModalOpen}
        onClose={() => setIsTipModalOpen(false)}
        recipientEmail={profile.user_email}
        recipientHandle={handle.handle}
      />
      <AddPaymentMethodDialog 
        isOpen={isAddPaymentOpen}
        onClose={() => setIsAddPaymentOpen(false)}
        onAdd={addPaymentMethod}
      />
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Star className="text-yellow-400" /> Creator Hub
            </h1>
            <p className="text-gray-400">Monetize your profile and manage your creator tools.</p>
          </div>
          <Button onClick={() => setIsTipModalOpen(true)} className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
            <DollarSign className="w-4 h-4 mr-2"/>
            Tip @{handle.handle}
          </Button>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <StatCard icon={<Users />} title="Total Fans" value={profile?.fan_stats?.total_fans || 0} />
          <StatCard icon={<DollarSign />} title="Total Revenue" value={`$${(profile?.fan_stats?.revenue_total || 0) / 100}`} />
          <StatCard icon={<BarChart2 />} title="IRL Connections" value={profile?.fan_stats?.irl_connections || 0} />
        </div>

        {/* Balance and Payouts */}
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle className="text-white">Earnings</CardTitle>
            </CardHeader>
            <CardContent className="flex items-center justify-between">
                <div className="text-4xl font-black text-white">$1,234.56</div> {/* Placeholder for balance */}
                <Button onClick={handleWithdraw} className="bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90">
                    <DollarSign className="w-4 h-4 mr-2" />
                    Withdraw Balance
                </Button>
            </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">Payment Methods</CardTitle>
            <Button onClick={() => setIsAddPaymentOpen(true)} size="sm"><Plus className="w-4 h-4 mr-2" /> Add</Button>
          </CardHeader>
          <CardContent className="space-y-3">
            <AnimatePresence>
              {profile?.payment_methods?.map(method => (
                <motion.div key={method.address} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 50 }}>
                  <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center gap-3">
                      <PaymentMethodIcon type={method.type} />
                      <div>
                        <p className="font-medium text-white">{method.displayName}</p>
                        <p className="text-xs text-gray-400">{method.address}</p>
                      </div>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => removePaymentMethod(method.address)}>
                      <Trash2 className="w-4 h-4 text-red-500" />
                    </Button>
                  </div>
                </motion.div>
              ))}
            </AnimatePresence>
            {(!profile?.payment_methods || profile.payment_methods.length === 0) && (
              <p className="text-gray-500 text-center py-4">No payment methods added yet.</p>
            )}
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle className="text-white">Exclusive Content</CardTitle>
            <Button size="sm" disabled><Plus className="w-4 h-4 mr-2" /> Add Content</Button>
          </CardHeader>
          <CardContent>
             <p className="text-gray-500 text-center py-4">Feature coming soon.</p>
          </CardContent>
        </Card>

      </div>
    </ErrorBoundary>
  );
}
