import React, { useState, useEffect, useCallback } from 'react';
import { SwarmDecision } from '@/entities/SwarmDecision';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Users, Vote, Plus, Clock, CheckCircle, BarChart, MapPin
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const DecisionCard = ({ decision, onVote, hasVoted }) => {
  const totalVotes = decision.total_participants || 0;
  const timeLeft = new Date(decision.expires_at) - new Date();
  const minutesLeft = Math.max(0, Math.floor(timeLeft / (1000 * 60)));

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <div>
            <CardTitle className="text-white text-lg">{decision.title}</CardTitle>
            <p className="text-sm text-gray-400 mt-1">{decision.description}</p>
          </div>
          <div className="flex flex-col items-end gap-2">
            <Badge className={decision.status === 'active' ? 'bg-green-500/20 text-green-400' : 'bg-gray-500/20 text-gray-400'}>
              {decision.status}
            </Badge>
            {decision.location?.venue_name && (
              <div className="flex items-center gap-1 text-xs text-gray-500">
                <MapPin className="w-3 h-3" />
                {decision.location.venue_name}
              </div>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex items-center justify-between text-sm text-gray-400">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            <span>{totalVotes} participants</span>
          </div>
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4" />
            <span>{minutesLeft}m left</span>
          </div>
        </div>

        <div className="space-y-3">
          {decision.options.map((option) => {
            const percentage = totalVotes > 0 ? (option.vote_count / totalVotes) * 100 : 0;
            return (
              <div key={option.id} className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-white text-sm">{option.text}</span>
                  <span className="text-xs text-gray-400">{option.vote_count} votes</span>
                </div>
                <div className="relative">
                  <Progress value={percentage} className="h-2" />
                  <span className="absolute right-2 top-0 text-xs text-gray-400">
                    {Math.round(percentage)}%
                  </span>
                </div>
              </div>
            );
          })}
        </div>

        {!hasVoted && decision.status === 'active' && (
          <div className="grid grid-cols-1 gap-2">
            {decision.options.map((option) => (
              <Button
                key={option.id}
                onClick={() => onVote(decision.id, option.id)}
                variant="outline"
                size="sm"
                className="justify-start text-white border-white/20 hover:bg-[#00FF9C] hover:text-black"
              >
                <Vote className="w-4 h-4 mr-2" />
                Vote for {option.text}
              </Button>
            ))}
          </div>
        )}

        {hasVoted && (
          <div className="flex items-center gap-2 text-green-400 text-sm">
            <CheckCircle className="w-4 h-4" />
            <span>You've voted on this decision</span>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

const CreateDecisionDialog = ({ isOpen, onClose, onCreate }) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [options, setOptions] = useState(['', '']);
  const [isCreating, setIsCreating] = useState(false);

  const addOption = () => {
    if (options.length < 6) {
      setOptions([...options, '']);
    }
  };

  const updateOption = (index, value) => {
    const newOptions = [...options];
    newOptions[index] = value;
    setOptions(newOptions);
  };

  const removeOption = (index) => {
    if (options.length > 2) {
      setOptions(options.filter((_, i) => i !== index));
    }
  };

  const handleCreate = async () => {
    if (!title.trim() || !description.trim()) return;
    
    const validOptions = options.filter(opt => opt.trim());
    if (validOptions.length < 2) {
      toast.error('Please provide at least 2 options.');
      return;
    }

    setIsCreating(true);
    try {
      const user = await User.me();
      
      // Get user location
      const position = await new Promise((resolve, reject) =>
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 })
      );

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 2); // 2 hour expiry

      await onCreate({
        title,
        description,
        creator_email: user.email,
        location: {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          radius: 200,
          venue_name: 'Current Location'
        },
        options: validOptions.map((text, index) => ({
          id: `opt${index + 1}`,
          text,
          vote_count: 0,
          percentage: 0
        })),
        expires_at: expiresAt.toISOString(),
        decision_type: 'other'
      });

      // Reset form
      setTitle('');
      setDescription('');
      setOptions(['', '']);
      onClose();
    } catch (err) {
      toast.error('Failed to create decision. Location access required.');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle>Create Swarm Decision</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 max-h-96 overflow-y-auto">
          <Input
            placeholder="What needs to be decided?"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <Textarea
            placeholder="Provide more context..."
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="bg-white/5 border-white/20 h-20 resize-none"
          />
          
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Options</label>
            {options.map((option, index) => (
              <div key={index} className="flex gap-2 mb-2">
                <Input
                  placeholder={`Option ${index + 1}`}
                  value={option}
                  onChange={(e) => updateOption(index, e.target.value)}
                  className="bg-white/5 border-white/20"
                />
                {options.length > 2 && (
                  <Button
                    onClick={() => removeOption(index)}
                    variant="outline"
                    size="icon"
                    className="border-red-400/50 text-red-400 hover:bg-red-500/20"
                  >
                    ×
                  </Button>
                )}
              </div>
            ))}
            {options.length < 6 && (
              <Button onClick={addOption} variant="outline" size="sm" className="w-full border-white/20">
                <Plus className="w-4 h-4 mr-2" />
                Add Option
              </Button>
            )}
          </div>
          
          <Button 
            onClick={handleCreate} 
            disabled={isCreating || !title.trim() || !description.trim()} 
            className="w-full bg-[#00FF9C] text-black"
          >
            {isCreating ? <LoadingSpinner size="sm" /> : 'Create Decision'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function SwarmDecisionPage() {
  const [decisions, setDecisions] = useState([]);
  const [myDecisions, setMyDecisions] = useState([]);
  const [votedDecisions, setVotedDecisions] = useState(new Set());
  const [isLoading, setIsLoading] = useState(true);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [user, setUser] = useState(null);

  const fetchDecisions = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      const allDecisions = await SwarmDecision.list();
      const publicDecisions = allDecisions.filter(d => d.creator_email !== currentUser.email);
      const userDecisions = allDecisions.filter(d => d.creator_email === currentUser.email);

      setDecisions(publicDecisions);
      setMyDecisions(userDecisions);

      // Mock voted decisions (in real app, this would be tracked properly)
      setVotedDecisions(new Set(['demo-voted-1', 'demo-voted-2']));
    } catch (err) {
      toast.error('Failed to load swarm decisions.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDecisions();
  }, [fetchDecisions]);

  const handleCreateDecision = async (decisionData) => {
    try {
      await SwarmDecision.create(decisionData);
      toast.success('Swarm decision created successfully!');
      fetchDecisions();
    } catch (err) {
      toast.error('Failed to create swarm decision.');
    }
  };

  const handleVote = async (decisionId, optionId) => {
    try {
      // Get the current decision
      const decision = [...decisions, ...myDecisions].find(d => d.id === decisionId);
      if (!decision) return;

      // Update the vote count for the selected option
      const updatedOptions = decision.options.map(opt => 
        opt.id === optionId 
          ? { ...opt, vote_count: opt.vote_count + 1 }
          : opt
      );

      // Update total participants
      const updatedDecision = {
        ...decision,
        options: updatedOptions,
        total_participants: (decision.total_participants || 0) + 1
      };

      await SwarmDecision.update(decisionId, updatedDecision);
      
      // Mark as voted locally
      setVotedDecisions(prev => new Set([...prev, decisionId]));
      
      toast.success('Your vote has been recorded!');
      fetchDecisions();
    } catch (err) {
      toast.error('Failed to record your vote.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading swarm decisions..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <BarChart className="text-blue-500" />
            Swarm Intelligence
          </h1>
          <p className="text-gray-400 mt-2">Collective decision-making powered by the crowd</p>
        </motion.div>

        <CreateDecisionDialog 
          isOpen={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onCreate={handleCreateDecision}
        />

        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-xl font-bold text-white">Active Decisions</h2>
            <p className="text-sm text-gray-400">Make your voice heard in collective decisions</p>
          </div>
          <Button onClick={() => setShowCreateDialog(true)} className="bg-[#00FF9C] text-black">
            <Plus className="w-4 h-4 mr-2" />
            Create Decision
          </Button>
        </div>

        {myDecisions.length > 0 && (
          <section>
            <h3 className="text-lg font-bold text-white mb-4">My Decisions</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {myDecisions.map(decision => (
                <DecisionCard
                  key={decision.id}
                  decision={decision}
                  onVote={handleVote}
                  hasVoted={votedDecisions.has(decision.id)}
                />
              ))}
            </div>
          </section>
        )}

        <section>
          <h3 className="text-lg font-bold text-white mb-4">Public Decisions</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {decisions.length > 0 ? decisions.map(decision => (
              <DecisionCard
                key={decision.id}
                decision={decision}
                onVote={handleVote}
                hasVoted={votedDecisions.has(decision.id)}
              />
            )) : (
              <div className="col-span-full text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                <BarChart className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white">No active decisions</h3>
                <p className="text-gray-400">Start the first collective decision in your area!</p>
              </div>
            )}
          </div>
        </section>
      </div>
    </ErrorBoundary>
  );
}