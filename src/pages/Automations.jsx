import React, { useState, useEffect, useCallback } from 'react';
import { AutomationRule } from '@/entities/AutomationRule';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { 
  GitBranch, Plus, Trash2, Clock, MapPin, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const RuleCard = ({ rule, onToggle, onDelete }) => (
  <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, x: -50 }} layout>
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center text-[#00FF9C]">
            {rule.trigger_type === 'schedule' ? <Clock /> : <MapPin />}
          </div>
          <div>
            <h4 className="font-bold text-white">{rule.name}</h4>
            <p className="text-sm text-gray-400">
              {rule.trigger_type === 'schedule' 
                ? `Activates between ${rule.trigger_config.schedule?.start_time || ''} - ${rule.trigger_config.schedule?.end_time || ''}` 
                : `Activates at ${rule.trigger_config.location?.name || 'unknown location'}`}
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <Switch
            checked={rule.is_active}
            onCheckedChange={(checked) => onToggle(rule.id, checked)}
          />
          <Button variant="ghost" size="icon" onClick={() => onDelete(rule.id)} className="text-red-500 hover:bg-red-500/10">
            <Trash2 className="w-4 h-4" />
          </Button>
        </div>
      </CardContent>
    </Card>
  </motion.div>
);

export default function Automations() {
  const [rules, setRules] = useState([]);
  const [handle, setHandle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchAutomations = useCallback(async (handleId) => {
    try {
      if (!handleId) return;
      const fetchedRules = await AutomationRule.filter({ handle_id: { '$eq': handleId } });
      setRules(fetchedRules);
    } catch (error) {
      toast.error('Failed to load automation rules.');
      console.error(error);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      try {
        const user = await User.me();
        const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
        if (handles.length > 0) {
          const mainHandle = handles[0];
          setHandle(mainHandle);
          await fetchAutomations(mainHandle.id);
        } else {
          toast.error('You need a handle to set up automations.');
        }
      } catch (error) {
        toast.error('You must be logged in to manage automations.');
      }
      setIsLoading(false);
    };
    init();
  }, [fetchAutomations]);

  const toggleRule = async (ruleId, isActive) => {
    try {
      await AutomationRule.update(ruleId, { is_active: isActive });
      setRules(rules.map(r => r.id === ruleId ? { ...r, is_active: isActive } : r));
      toast.success(`Rule ${isActive ? 'activated' : 'deactivated'}.`);
    } catch (error) {
      toast.error('Failed to update rule.');
    }
  };

  const deleteRule = async (ruleId) => {
    if (!window.confirm('Are you sure you want to delete this rule?')) return;
    try {
      await AutomationRule.delete(ruleId);
      setRules(rules.filter(r => r.id !== ruleId));
      toast.success('Rule deleted.');
    } catch (error) {
      toast.error('Failed to delete rule.');
    }
  };
  
  if (isLoading) {
    return <LoadingSpinner centered size="lg" text="Loading Automations..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-2xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center justify-between mb-8">
            <div>
              <h1 className="text-3xl font-black text-white flex items-center gap-3"><GitBranch /> Automations</h1>
              <p className="text-gray-400">Set your profile to change automatically based on context.</p>
            </div>
            <Button disabled> {/* onClick={() => navigate(...)} - for new rule page */}
              <Plus className="w-4 h-4 mr-2" />
              New Rule
            </Button>
          </div>
        </motion.div>

        <AnimatePresence>
          {rules.length > 0 ? (
            <div className="space-y-4">
              {rules.map(rule => (
                <RuleCard key={rule.id} rule={rule} onToggle={toggleRule} onDelete={deleteRule} />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="text-center py-20 border-2 border-dashed border-white/10 rounded-2xl"
            >
              <Zap className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white">No Automations Yet</h3>
              <p className="text-gray-500">Create rules to switch profiles based on time or location.</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </ErrorBoundary>
  );
}