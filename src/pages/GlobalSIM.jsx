import React, { useState, useEffect, useCallback } from 'react';
import { GlobalDataPlan } from '@/entities/GlobalDataPlan';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Switch } from '@/components/ui/switch';
import { 
  Globe, Signal
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const CarrierCard = ({ carrier, isCurrent }) => (
  <Card className={`transition-all duration-300 ${isCurrent ? 'bg-green-500/20 border-green-500/50' : 'bg-white/5 border-white/10'}`}>
    <CardContent className="p-4">
      <div className="flex justify-between items-center">
        <div>
          <p className="font-bold text-white">{carrier.carrier_name}</p>
          <p className="text-xs text-gray-400">{carrier.country}</p>
        </div>
        <div className="flex items-center gap-2 text-xs">
          <Signal className="w-4 h-4" />
          <span>{carrier.signal_strength}%</span>
          <Badge variant="secondary" className="bg-white/10 text-white">{carrier.data_speed}</Badge>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function GlobalSIM() {
  const [plan, setPlan] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPlan = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      let userPlan = await GlobalDataPlan.filter({ user_email: { '$eq': user.email } });
      if (userPlan.length > 0) {
        setPlan(userPlan[0]);
      } else {
        // Create a default plan if one doesn't exist
        const newPlan = await GlobalDataPlan.create({ user_email: user.email, plan_type: 'pay_as_you_go' });
        setPlan(newPlan);
      }
    } catch (err) {
      toast.error('Failed to load your Global SIM data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchPlan();
  }, [fetchPlan]);

  const handleSettingChange = async (key, value) => {
    if (!plan) return;
    try {
      await GlobalDataPlan.update(plan.id, { [key]: value });
      setPlan(prev => ({ ...prev, [key]: value }));
      toast.success('Settings updated!');
    } catch (err) {
      toast.error('Failed to update settings.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Global SIM..." />;
  }
  
  if (!plan) {
    return <p className="text-center text-red-500 p-8">Could not load Global SIM data.</p>
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Globe className="text-purple-400" />
            Global SIM
          </h1>
          <p className="text-gray-400 mt-2">Your passport to global connectivity. Stay online, anywhere.</p>
        </motion.div>

        <div className="grid md:grid-cols-2 gap-6">
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Current Status</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm text-gray-400 mb-2">Data Usage (Current Cycle)</p>
                <Progress value={(plan.usage_stats.data_used_mb / 5000) * 100} className="h-3" />
                <p className="text-xs text-right mt-1 text-gray-400">{plan.usage_stats.data_used_mb}MB / 5GB</p>
              </div>
              <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Current Carrier:</span>
                <span className="font-bold text-white">{plan.current_carrier}</span>
              </div>
               <div className="flex justify-between items-center text-sm">
                <span className="text-gray-400">Plan Type:</span>
                <Badge className="capitalize">{plan.plan_type.replace('_', ' ')}</Badge>
              </div>
            </CardContent>
          </Card>

          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Settings</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white">Auto-Switch Carrier</label>
                <Switch checked={plan.auto_switch} onCheckedChange={(val) => handleSettingChange('auto_switch', val)} />
              </div>
              <div className="flex items-center justify-between">
                <label className="text-sm font-medium text-white">Emergency Mode</label>
                <Switch checked={plan.emergency_mode} onCheckedChange={(val) => handleSettingChange('emergency_mode', val)} />
              </div>
            </CardContent>
          </Card>
        </div>
        
        <div>
          <h2 className="text-xl font-bold text-white mb-4">Available Carriers Nearby</h2>
          <div className="space-y-3">
            {plan.available_carriers.map((carrier, i) => (
              <CarrierCard key={i} carrier={carrier} isCurrent={carrier.carrier_name === plan.current_carrier} />
            ))}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}