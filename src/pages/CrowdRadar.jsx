import React, { useState, useEffect, useCallback } from 'react';
import { CrowdPulse } from '@/entities/CrowdPulse';
import { SwarmDecision } from '@/entities/SwarmDecision';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { 
  Radar, Activity, Smile, Users, Music, Shield, 
  Plus, TrendingUp, MapPin
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const PulseCard = ({ pulse }) => {
  const { location, pulse_data, trending } = pulse;
  const activityColor = pulse_data.activity_level > 75 ? 'text-red-400' : pulse_data.activity_level > 50 ? 'text-yellow-400' : 'text-green-400';

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-white text-lg flex items-center gap-2">
            <MapPin className="w-5 h-5 text-purple-400" />
            {location.location_name}
          </CardTitle>
          {trending && (
            <Badge className="bg-orange-500/20 text-orange-400 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> Trending
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="grid grid-cols-2 gap-4 text-sm">
        <div className="flex items-center gap-2">
          <Smile className="w-4 h-4 text-gray-400" />
          <span className="text-white capitalize">{pulse_data.dominant_mood}</span>
        </div>
        <div className="flex items-center gap-2">
          <Activity className={`${activityColor} w-4 h-4`} />
          <span className="text-white">{pulse_data.activity_level}% Activity</span>
        </div>
        <div className="flex items-center gap-2">
          <Users className="w-4 h-4 text-gray-400" />
          <span className="text-white capitalize">{pulse_data.crowd_size}</span>
        </div>
        <div className="flex items-center gap-2">
          <Shield className="w-4 h-4 text-gray-400" />
          <span className="text-white">{pulse_data.safety_score}/100 Safety</span>
        </div>
        <div className="col-span-2 flex items-center gap-2">
          <Music className="w-4 h-4 text-gray-400" />
          <span className="text-white capitalize">Vibe: {pulse_data.music_vibe}</span>
        </div>
        <div className="col-span-2 flex flex-wrap gap-2">
          {pulse_data.popular_topics.map(topic => (
            <Badge key={topic} variant="outline" className="text-xs">{topic}</Badge>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

const DecisionCard = ({ decision, onVote }) => {
  const totalVotes = decision.options.reduce((sum, opt) => sum + opt.vote_count, 0);

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-white text-lg">{decision.title}</CardTitle>
          <Badge className="bg-blue-500/20 text-blue-400">Active</Badge>
        </div>
        <p className="text-xs text-gray-500">{decision.description}</p>
      </CardHeader>
      <CardContent>
        <div className="space-y-3 mb-4">
          {decision.options.map(option => {
            const percentage = totalVotes > 0 ? (option.vote_count / totalVotes) * 100 : 0;
            return (
              <div key={option.id}>
                <div className="flex justify-between items-center text-sm mb-1">
                  <span className="text-white">{option.text}</span>
                  <span className="text-gray-400">{option.vote_count} votes</span>
                </div>
                <div className="flex items-center gap-2">
                  <Progress value={percentage} className="w-full h-2 [&>*]:bg-blue-500" />
                  <span className="text-sm font-mono w-10 text-right">{percentage.toFixed(0)}%</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="flex gap-2">
          {decision.options.map(option => (
            <Button key={option.id} onClick={() => onVote(decision.id, option.id)} size="sm" variant="outline">
              Vote "{option.text}"
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default function CrowdRadar() {
  const [pulses, setPulses] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const [pulseData, decisionData] = await Promise.all([
        CrowdPulse.list(),
        SwarmDecision.filter({ status: { '$eq': 'active' } })
      ]);
      setPulses(pulseData);
      setDecisions(decisionData);
    } catch (err) {
      toast.error('Failed to load live social data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleVote = async (decisionId, optionId) => {
    try {
      // This is a mock of the vote logic. A real implementation would be more complex.
      const decision = decisions.find(d => d.id === decisionId);
      const updatedOptions = decision.options.map(opt => 
        opt.id === optionId ? { ...opt, vote_count: opt.vote_count + 1 } : opt
      );
      await SwarmDecision.update(decisionId, { options: updatedOptions });
      toast.success('Your vote has been cast!');
      fetchData();
    } catch (err) {
      toast.error('Failed to cast vote.');
    }
  };

  const handleCreateDecision = async (newDecision) => {
     try {
      const user = await User.me();
      await SwarmDecision.create({
        ...newDecision,
        creator_email: user.email,
        options: newDecision.options.map((opt, i) => ({ id: `opt${i+1}`, text: opt, vote_count: 0 }))
      });
      toast.success('New swarm decision is now active!');
      fetchData();
    } catch (err) {
      toast.error('Failed to create new decision.');
    }
  }

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Crowd Radar..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Radar className="text-blue-500" />
            Crowd Radar
          </h1>
          <p className="text-gray-400 mt-2">Real-time social pulse of your environment</p>
        </motion.div>

        <section>
          <h2 className="text-xl font-bold text-white mb-4">Live Area Pulses</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {pulses.map(pulse => (
              <PulseCard key={pulse.id} pulse={pulse} />
            ))}
          </div>
        </section>

        <section>
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-xl font-bold text-white">Active Swarm Decisions</h2>
            <CreateDecisionDialog onSubmit={handleCreateDecision} />
          </div>
          <div className="space-y-6">
            {decisions.map(decision => (
              <DecisionCard key={decision.id} decision={decision} onVote={handleVote} />
            ))}
            {decisions.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white">No active decisions</h3>
                <p className="text-gray-400">Be the first to start a swarm decision for your area!</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}

const CreateDecisionDialog = ({ onSubmit }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);

  const handleOptionChange = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const addOption = () => {
    if(options.length < 5) setOptions([...options, '']);
  };

  const handleSubmit = () => {
    const validOptions = options.filter(opt => opt.trim() !== '');
    if (!title.trim() || validOptions.length < 2) {
      toast.error('Title and at least two options are required.');
      return;
    }
    onSubmit({ title, description, options: validOptions });
    setIsOpen(false);
    setTitle('');
    setDescription('');
    setOptions(['', '']);
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button className="bg-[#00FF9C] text-black">
          <Plus className="w-4 h-4 mr-2" />
          New Decision
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle>Create a New Swarm Decision</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="What's the decision? (e.g., 'Best coffee shop?')"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <Input
            placeholder="Description (optional)"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <div className="space-y-2">
            <label className="text-sm font-medium text-gray-400">Options</label>
            {options.map((option, index) => (
              <Input
                key={index}
                placeholder={`Option ${index + 1}`}
                value={option}
                onChange={(e) => handleOptionChange(index, e.target.value)}
                className="bg-white/5 border-white/20"
              />
            ))}
             <Button onClick={addOption} size="sm" variant="outline" className="w-full">
              <Plus className="w-4 h-4 mr-2" /> Add Option
            </Button>
          </div>
          <Button onClick={handleSubmit} className="w-full bg-[#00FF9C] text-black">
            Start Swarm Decision
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};