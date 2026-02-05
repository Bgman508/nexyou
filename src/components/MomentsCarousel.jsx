import React, { useState, useEffect } from 'react';
import { Moment } from '@/entities/Moment';
import { Connection } from '@/entities/Connection';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card } from '@/components/ui/card';
import { Zap } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const MomentBubble = ({ moment }) => (
  <motion.div 
    className="flex-shrink-0 w-40 h-56"
    initial={{ opacity: 0, scale: 0.8 }}
    animate={{ opacity: 1, scale: 1 }}
    whileHover={{ y: -5 }}
  >
    <Card className="w-full h-full bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 rounded-2xl flex flex-col justify-between p-3">
      <div className="flex items-center gap-2">
        <div className="w-8 h-8 rounded-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] flex items-center justify-center text-xs font-bold text-black">
          {moment.user_handle.substring(0, 2).toUpperCase()}
        </div>
        <p className="text-xs font-bold text-white truncate">@{moment.user_handle}</p>
      </div>
      <p className="text-sm text-white flex-grow my-2">{moment.content}</p>
      <p className="text-xs text-gray-500 self-end">
        {formatDistanceToNow(new Date(moment.created_date), { addSuffix: true })}
      </p>
    </Card>
  </motion.div>
);

const CreateMomentBubble = ({ onMomentCreate }) => {
  const [content, setContent] = useState('');
  const [isCreating, setIsCreating] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!content.trim()) return;
    setIsCreating(true);
    await onMomentCreate(content);
    setContent('');
    setIsCreating(false);
  };

  return (
    <div className="flex-shrink-0 w-40 h-56">
      <Card className="w-full h-full bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] border-2 border-dashed border-white/20 rounded-2xl flex flex-col justify-center items-center p-3 text-center">
        <form onSubmit={handleSubmit} className="flex flex-col h-full justify-between">
          <Input 
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a moment..."
            className="bg-transparent border-0 text-white text-center placeholder:text-gray-500 h-full"
            maxLength={100}
          />
          <Button type="submit" size="sm" className="bg-[#00FF9C] text-black w-full" disabled={isCreating || !content.trim()}>
            {isCreating ? 'Sharing...' : 'Share'}
          </Button>
        </form>
      </Card>
    </div>
  );
};

export default function MomentsCarousel() {
  const [moments, setMoments] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        // 1. Get connections
        const connections = await Connection.filter({
          '$or': [
            { initiator_email: { '$eq': user.email } },
            { target_email: { '$eq': user.email } }
          ]
        });
        const connectedEmails = [...new Set(connections.map(c => c.initiator_email === user.email ? c.target_email : c.initiator_email))];
        connectedEmails.push(user.email); // Include own moments

        // 2. Fetch moments from connections
        const now = new Date();
        const twentyFourHoursAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
        
        const recentMoments = await Moment.filter({
          user_email: { '$in': connectedEmails },
          created_date: { '$gte': twentyFourHoursAgo },
          is_active: { '$eq': true }
        }, '-created_date', 20);
        
        setMoments(recentMoments);

      } catch (error) {
        console.error("Error fetching moments:", error);
      }
    };

    init();
    // Refresh every minute
    const interval = setInterval(init, 60000);
    return () => clearInterval(interval);
  }, []);

  const handleMomentCreate = async (content) => {
    try {
      const userHandle = currentUser.handle || currentUser.email.split('@')[0];
      const expiresAt = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();

      const newMoment = await Moment.create({
        user_email: currentUser.email,
        user_handle: userHandle,
        content: content,
        expires_at: expiresAt
      });
      
      setMoments(prev => [newMoment, ...prev]);
      toast.success("Moment shared!");
    } catch (error) {
      toast.error("Failed to share moment.");
    }
  };

  if (!currentUser) return null;

  return (
    <div className="space-y-4">
      <h2 className="text-xl font-bold text-white flex items-center gap-2">
        <Zap className="w-5 h-5 text-[#00FF9C]" />
        Moments
      </h2>
      <div className="flex gap-4 overflow-x-auto pb-4 -mx-6 px-6">
        <CreateMomentBubble onMomentCreate={handleMomentCreate} />
        {moments.map(moment => (
          <MomentBubble key={moment.id} moment={moment} />
        ))}
      </div>
    </div>
  );
}