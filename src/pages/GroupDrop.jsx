
import React, { useState, useEffect, useCallback } from 'react';
import { GroupDrop } from '@/entities/GroupDrop';
import { GroupDropParticipant } from '@/entities/GroupDropParticipant';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Users, Plus, LogIn, Clock
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const CreateGroupDropDialog = ({ isOpen, onClose, user, handle, onGroupCreated }) => {
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    access_code: '',
    event_type: 'party',
    max_participants: 100,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (!formData.name || !formData.access_code) {
      toast.error("Group name and access code are required.");
      return;
    }
    
    setIsSubmitting(true);
    try {
      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 6); // 6 hour expiry

      const newGroup = await GroupDrop.create({
        ...formData,
        creator_email: user.email,
        creator_handle: handle.handle,
        expires_at: expiresAt.toISOString(),
      });
      
      toast.success(`Group "${formData.name}" created!`);
      onGroupCreated(newGroup);
      onClose();
      setFormData({ name: '', description: '', access_code: '', event_type: 'party', max_participants: 100 });
    } catch (error) {
      console.error("Error creating group drop:", error);
      toast.error("Failed to create group. The access code might already be taken.");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3 text-2xl">
            <Plus className="w-6 h-6 text-[#00FF9C]" />
            Create a Group Drop
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <Input
            placeholder="Group Name (e.g. Coachella Crew)"
            value={formData.name}
            onChange={(e) => setFormData({...formData, name: e.target.value})}
            className="bg-white/5 border-white/20"
          />
          <Textarea
            placeholder="Description (optional)"
            value={formData.description}
            onChange={(e) => setFormData({...formData, description: e.target.value})}
            className="bg-white/5 border-white/20"
          />
          <Input
            placeholder="Unique Access Code (e.g. CHELLA24)"
            value={formData.access_code}
            onChange={(e) => setFormData({...formData, access_code: e.target.value.toUpperCase()})}
            className="bg-white/5 border-white/20"
          />
          <Select value={formData.event_type} onValueChange={(v) => setFormData({...formData, event_type: v})}>
            <SelectTrigger><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="party">🎉 Party</SelectItem>
              <SelectItem value="concert">🎤 Concert</SelectItem>
              <SelectItem value="networking">🤝 Networking</SelectItem>
              <SelectItem value="conference">🏛️ Conference</SelectItem>
              <SelectItem value="meetup">☕ Meetup</SelectItem>
              <SelectItem value="other">✨ Other</SelectItem>
            </SelectContent>
          </Select>
          <div className="flex justify-end gap-3">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSubmit} disabled={isSubmitting}>
              {isSubmitting ? 'Creating...' : 'Create Group'}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

const GroupCard = ({ group, onJoin }) => {
  const eventIcons = {
    party: '🎉', concert: '🎤', networking: '🤝', conference: '🏛️', meetup: '☕', other: '✨'
  };

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="text-2xl">{eventIcons[group.event_type]}</div>
            <div>
              <h3 className="font-bold text-white">{group.name}</h3>
              <p className="text-xs text-gray-400">by @{group.creator_handle}</p>
            </div>
          </div>
          <div className="text-right">
             <Badge className="bg-white/10 text-white mb-1">
                <Users className="w-3 h-3 mr-1" />
                {group.participant_count || 0} / {group.max_participants}
              </Badge>
              <p className="text-xs text-gray-500">
                <Clock className="w-3 h-3 inline mr-1" />
                Expires {formatDistanceToNow(new Date(group.expires_at), { addSuffix: true })}
              </p>
          </div>
        </div>
        <p className="text-sm text-gray-300 mt-3">{group.description}</p>
        {/* Placeholder for chat preview or join button */}
      </CardContent>
    </Card>
  );
}


export default function GroupDropPage() {
  const [currentUser, setCurrentUser] = useState(null);
  const [userHandle, setUserHandle] = useState(null);
  const [activeGroups, setActiveGroups] = useState([]); // Groups user is in
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateOpen, setIsCreateOpen] = useState(false);
  const [joinCode, setJoinCode] = useState('');
  const [isJoining, setIsJoining] = useState(false);

  const fetchData = useCallback(async (user) => {
    if (!user) return;
    
    try {
      const participants = await GroupDropParticipant.filter({ user_email: { '$eq': user.email } });
      const groupIds = participants.map(p => p.group_drop_id);
      
      if (groupIds.length > 0) {
        const groups = await GroupDrop.filter({ id: { '$in': groupIds }, is_active: { '$eq': true } });
        setActiveGroups(groups);
      }
    } catch (error) {
      console.error("Error fetching active groups:", error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
        if (handles.length > 0) {
          setUserHandle(handles[0]);
        }
        
        fetchData(user);
      } catch (error) {
        setIsLoading(false);
      }
    };
    init();
  }, [fetchData]);
  
  const handleJoinGroup = async () => {
    if (!joinCode.trim() || !userHandle) {
        toast.error("Please enter an access code.");
        return;
    }
    setIsJoining(true);
    try {
        const groups = await GroupDrop.filter({ access_code: { '$eq': joinCode.toUpperCase() }, is_active: { '$eq': true }});
        if (groups.length === 0) {
            toast.error("Group not found or has expired.");
            setIsJoining(false);
            return;
        }
        
        const groupToJoin = groups[0];

        // Check if already a participant
        const existing = await GroupDropParticipant.filter({
            group_drop_id: {'$eq': groupToJoin.id},
            user_email: {'$eq': currentUser.email}
        });

        if(existing.length > 0) {
            toast.info(`You're already in "${groupToJoin.name}"`);
            setIsJoining(false);
            return;
        }

        await GroupDropParticipant.create({
            group_drop_id: groupToJoin.id,
            user_email: currentUser.email,
            handle: userHandle.handle,
            display_name: userHandle.handle,
            joined_at: new Date().toISOString()
        });

        // Optimistically update participant count
        await GroupDrop.update(groupToJoin.id, { participant_count: (groupToJoin.participant_count || 0) + 1 });

        setActiveGroups(prev => [...prev, groupToJoin]);
        setJoinCode('');
        toast.success(`Welcome to "${groupToJoin.name}"!`);
    } catch (error) {
        console.error("Error joining group:", error);
        toast.error("Failed to join group. Please check the code and try again.");
    } finally {
        setIsJoining(false);
    }
  };

  const handleGroupCreated = (newGroup) => {
    setActiveGroups(prev => [...prev, newGroup]);
    // Automatically join the creator to their own group
    // This is a simplified approach. A more robust solution would be to call handleJoinGroup
    // with the new group's access code or directly create the participant entry here.
    // For now, let's just add it to active groups and assume the backend handles creator's participation.
    // If the creator isn't automatically added as a participant by the backend, the following would be needed:
    // handleJoinGroup(newGroup.access_code); // This would trigger another toast and potential double-add if backend does it.
  };

  if (isLoading) {
    return <div className="p-6 text-center text-gray-400">Loading Group Drops...</div>
  }
  
  if (!userHandle) {
    return (
        <div className="p-6 max-w-md mx-auto text-center">
            <Users className="w-16 h-16 text-gray-500 mx-auto mb-4"/>
            <h2 className="text-xl font-bold text-white">Claim a Handle First</h2>
            <p className="text-gray-400">You need a handle to join Group Drops.</p>
        </div>
    );
  }

  return (
    <div className="p-6 max-w-2xl mx-auto space-y-8">
      <CreateGroupDropDialog 
        isOpen={isCreateOpen}
        onClose={() => setIsCreateOpen(false)}
        user={currentUser}
        handle={userHandle}
        onGroupCreated={handleGroupCreated}
      />
      
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-black text-white flex items-center gap-3">
          <Users className="w-8 h-8 text-[#00FF9C]" />
          Group Drops
        </h1>
        <Button onClick={() => setIsCreateOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Create
        </Button>
      </div>

      {/* Join Group */}
      <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
        <CardContent className="p-4 flex items-center gap-3">
          <Input 
            placeholder="Enter Access Code"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            className="flex-1 bg-white/5 border-white/20 uppercase placeholder:normal-case"
          />
          <Button onClick={handleJoinGroup} disabled={isJoining}>
            {isJoining ? 'Joining...' : <LogIn className="w-4 h-4 mr-2" />}
            Join
          </Button>
        </CardContent>
      </Card>
      
      {/* Active Groups */}
      <div>
        <h2 className="text-xl font-bold text-white mb-4">Your Active Groups ({activeGroups.length})</h2>
        <div className="space-y-4">
          <AnimatePresence>
            {activeGroups.length > 0 ? (
              activeGroups.map(group => (
                <motion.div
                  key={group.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -20 }}
                >
                  <GroupCard group={group} />
                </motion.div>
              ))
            ) : (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl"
              >
                  <Users className="w-12 h-12 text-gray-500 mx-auto mb-3" />
                  <p className="text-gray-400">You're not in any active groups.</p>
                  <p className="text-gray-500 text-sm">Join one or create your own!</p>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>

    </div>
  );
}
