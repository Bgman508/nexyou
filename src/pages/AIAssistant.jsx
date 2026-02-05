import React, { useState, useEffect, useCallback } from 'react';
import { AIAssistantTask } from '@/entities/AIAssistantTask';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Brain, Send, Check, X, Clock, Settings } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const TaskCard = ({ task, onConfirm, onCancel }) => {
  const statusConfig = {
    pending: { color: 'bg-gray-500/20 text-gray-400', icon: <Clock className="w-3 h-3" />, label: 'Pending' },
    processing: { color: 'bg-blue-500/20 text-blue-400', icon: <motion.div animate={{ rotate: 360 }} transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}><Settings className="w-3 h-3" /></motion.div>, label: 'Processing' },
    awaiting_confirmation: { color: 'bg-yellow-500/20 text-yellow-400', icon: <Clock className="w-3 h-3" />, label: 'Needs Confirmation' },
    completed: { color: 'bg-green-500/20 text-green-400', icon: <Check className="w-3 h-3" />, label: 'Completed' },
    failed: { color: 'bg-red-500/20 text-red-400', icon: <X className="w-3 h-3" />, label: 'Failed' }
  };
  const config = statusConfig[task.status] || statusConfig.pending;

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-white text-lg">{task.task_type.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</CardTitle>
          <Badge className={config.color + " flex items-center gap-1"}>
            {config.icon}
            {config.label}
          </Badge>
        </div>
        <p className="text-sm text-gray-400 pt-2">{task.task_description}</p>
      </CardHeader>
      <CardContent>
        {task.ai_response && (
          <div className="p-3 rounded-lg bg-white/5 border border-white/10 mb-4">
            <p className="text-sm text-gray-300">{task.ai_response}</p>
          </div>
        )}
        {task.status === 'awaiting_confirmation' && (
          <div className="flex gap-2">
            <Button onClick={() => onConfirm(task.id)} size="sm" className="bg-green-600 hover:bg-green-700 flex-1">
              <Check className="w-4 h-4 mr-2" /> Confirm
            </Button>
            <Button onClick={() => onCancel(task.id)} size="sm" variant="destructive" className="flex-1">
              <X className="w-4 h-4 mr-2" /> Cancel
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default function AIAssistant() {
  const [tasks, setTasks] = useState([]);
  const [currentTask, setCurrentTask] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  const fetchTasks = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const userTasks = await AIAssistantTask.filter({ user_email: { '$eq': user.email } }, '-created_date');
      setTasks(userTasks);
    } catch (err) {
      toast.error('Failed to load AI tasks.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  const handleCreateTask = async () => {
    if (!currentTask.trim()) return;
    try {
      const user = await User.me();
      // Simple mock of NLP
      const taskType = currentTask.toLowerCase().includes('flight') ? 'book_flight' :
                       currentTask.toLowerCase().includes('reservation') ? 'make_reservation' :
                       'research_topic';

      const newTask = {
        user_email: user.email,
        task_type: taskType,
        task_description: currentTask,
        status: 'pending'
      };
      await AIAssistantTask.create(newTask);
      setCurrentTask('');
      fetchTasks();
      toast.success('AI task has been submitted.');
    } catch (err) {
      toast.error('Failed to create AI task.');
    }
  };
  
  const handleConfirm = async (taskId) => {
    try {
      await AIAssistantTask.update(taskId, { status: 'completed' });
      fetchTasks();
      toast.success('Task confirmed and completed!');
    } catch(err) {
      toast.error('Failed to confirm task.');
    }
  };

  const handleCancel = async (taskId) => {
    try {
      await AIAssistantTask.update(taskId, { status: 'failed' });
      fetchTasks();
      toast.info('Task cancelled.');
    } catch(err) {
      toast.error('Failed to cancel task.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading AI Assistant..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Brain className="text-green-400" />
            AI Assistant
          </h1>
          <p className="text-gray-400 mt-2">Your personal AI for getting things done in the real world.</p>
        </motion.div>

        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardContent className="p-6">
            <div className="flex gap-2">
              <Input
                placeholder="e.g., 'Book a flight to Tokyo next month'"
                value={currentTask}
                onChange={(e) => setCurrentTask(e.target.value)}
                onKeyPress={(e) => e.key === 'Enter' && handleCreateTask()}
                className="bg-white/5 border-white/20 h-12"
              />
              <Button onClick={handleCreateTask} size="lg" className="bg-[#00FF9C] text-black">
                <Send className="w-5 h-5" />
              </Button>
            </div>
          </CardContent>
        </Card>
        
        <div className="space-y-4">
          <h2 className="text-xl font-bold text-white">Active Tasks</h2>
          {tasks.length > 0 ? (
            tasks.map(task => (
              <TaskCard 
                key={task.id} 
                task={task}
                onConfirm={handleConfirm}
                onCancel={handleCancel}
              />
            ))
          ) : (
            <p className="text-gray-500 text-center py-8">No active tasks. Tell the assistant what to do!</p>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}