
import React, { useState, useEffect, useCallback } from 'react';
import { Team } from '@/entities/Team';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Users, Plus, Crown, Trash2, UserPlus,
  Building
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const MemberCard = ({ member, canManageMembers, onRoleChange, onRemove, team, currentUserEmail }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-full flex items-center justify-center font-bold">
          {member.email.charAt(0).toUpperCase()}
        </div>
        <div>
          <p className="font-medium text-white">{member.email}</p>
          <div className="flex items-center gap-2">
            <Badge variant={member.role === 'admin' ? 'default' : 'secondary'}>
              {member.role === 'admin' && <Crown className="w-3 h-3 mr-1" />}
              {member.role}
            </Badge>
            {member.email === team.owner_email && (
                <Badge variant="outline" className="border-yellow-500 text-yellow-500">Owner</Badge>
            )}
          </div>
        </div>
      </div>
      <div className="flex items-center gap-2">
        {/* Role change: Only if current user can manage, the member is not the current user, and the member is not the team owner */}
        {canManageMembers && member.email !== currentUserEmail && member.email !== team.owner_email && (
          <Select value={member.role} onValueChange={(value) => onRoleChange(team, member.email, value)}>
            <SelectTrigger className="w-24">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="viewer">Viewer</SelectItem>
              <SelectItem value="editor">Editor</SelectItem>
              {/* Only the actual team owner can promote to admin */}
              {team.owner_email === currentUserEmail && <SelectItem value="admin">Admin</SelectItem>}
            </SelectContent>
          </Select>
        )}
        {/* Remove member: Only if current user can manage and the member is not the team owner */}
        {canManageMembers && member.email !== team.owner_email && (
          <Button variant="ghost" size="icon" onClick={() => onRemove(team, member.email)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        )}
      </div>
    </CardContent>
  </Card>
);

const CreateTeamDialog = ({ isOpen, onClose, onSubmit }) => {
  const [teamData, setTeamData] = useState({
    name: '',
    description: '',
    logo_url: ''
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!teamData.name.trim()) {
      toast.error('Team name is required');
      return;
    }
    onSubmit(teamData);
    setTeamData({ name: '', description: '', logo_url: '' });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle>Create New Team</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <Input
            placeholder="Team Name"
            value={teamData.name}
            onChange={(e) => setTeamData({...teamData, name: e.target.value})}
            className="bg-white/5 border-white/20"
          />
          <Textarea
            placeholder="Team Description"
            value={teamData.description}
            onChange={(e) => setTeamData({...teamData, description: e.target.value})}
            className="bg-white/5 border-white/20"
          />
          <Input
            placeholder="Logo URL (optional)"
            value={teamData.logo_url}
            onChange={(e) => setTeamData({...teamData, logo_url: e.target.value})}
            className="bg-white/5 border-white/20"
          />
          <div className="flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
              Create Team
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
};

const TeamInviteForm = ({ team, onInvite }) => {
    const [email, setEmail] = useState('');

    const handleInvite = () => {
      if (email.trim()) {
        onInvite(team, email);
        setEmail('');
      } else {
        toast.error("Please enter an email address to invite.");
      }
    };

    return (
      <div className="mt-4 flex gap-2">
        <Input
          placeholder="member@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="bg-white/5 border-white/20"
          onKeyPress={(e) => e.key === 'Enter' && handleInvite()}
        />
        <Button onClick={handleInvite} disabled={!email.trim()}>
          <UserPlus className="w-4 h-4 mr-2" /> Invite
        </Button>
      </div>
    );
  };


export default function Teams() {
  const [teams, setTeams] = useState([]);
  // selectedTeam state removed as per new UI structure, now all teams are displayed with management options
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  // inviteEmail state removed as it's now local to the TeamInviteForm component
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);

  const fetchTeams = useCallback(async () => {
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Get teams where user is owner or member
      const ownedTeams = await Team.filter({ owner_email: { '$eq': currentUser.email } });
      const memberTeams = await Team.filter({ 'members.email': { '$in': [currentUser.email] } });
      
      // Combine and deduplicate teams, prioritizing owned teams for consistency
      const allTeams = [...ownedTeams, ...memberTeams.filter(t => !ownedTeams.find(o => o.id === t.id))];
      setTeams(allTeams);
      
      // No longer setting a selectedTeam initially as the UI displays all teams
    } catch (error) {
      toast.error('Failed to load teams');
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  }, []); 

  useEffect(() => {
    fetchTeams();
  }, [fetchTeams]);

  const createTeam = useCallback(async (teamData) => {
    if (!user) {
      toast.error('User not loaded, please try again.');
      return;
    }
    try {
      const newTeam = await Team.create({
        ...teamData,
        owner_email: user.email,
        members: [{ email: user.email, role: 'admin', permissions: ['all'] }]
      });
      setTeams(prevTeams => [...prevTeams, newTeam]);
      // No longer setting selectedTeam after creation
      setIsCreateDialogOpen(false);
      toast.success('Team created successfully!');
    } catch (error) {
      toast.error('Failed to create team');
      console.error('Create Team Error:', error);
    }
  }, [user, setTeams, setIsCreateDialogOpen]); 

  const inviteMember = useCallback(async (teamToUpdate, emailToInvite) => { // Refactored to accept team object and email
    if (!emailToInvite.trim() || !teamToUpdate) {
        toast.error('Please enter a valid email and select a team.');
        return;
    }

    // Prevent inviting already existing members
    if (teamToUpdate.members.some(m => m.email === emailToInvite.trim())) {
      toast.info(`Member ${emailToInvite} is already part of team ${teamToUpdate.name}.`);
      return;
    }

    try {
      const updatedMembers = [
        ...teamToUpdate.members,
        { email: emailToInvite.trim(), role: 'viewer', permissions: ['read'] }
      ];
      
      await Team.update(teamToUpdate.id, { members: updatedMembers });
      
      // Update the teams state to reflect changes in the specific team
      setTeams(prevTeams => prevTeams.map(t => t.id === teamToUpdate.id ? { ...t, members: updatedMembers } : t));
      toast.success(`Invited ${emailToInvite} to team ${teamToUpdate.name}!`);
    } catch (error) {
      toast.error('Failed to invite member');
      console.error('Invite Member Error:', error);
    }
  }, [setTeams]);

  const changeRole = useCallback(async (teamToUpdate, memberEmail, newRole) => { // Refactored to accept team object, member email, and new role
    if (!teamToUpdate) return;
    
    try {
      const updatedMembers = teamToUpdate.members.map(m => 
        m.email === memberEmail ? { ...m, role: newRole } : m
      );
      
      await Team.update(teamToUpdate.id, { members: updatedMembers });
      
      // Update the teams state to reflect changes in the specific team
      setTeams(prevTeams => prevTeams.map(t => t.id === teamToUpdate.id ? { ...t, members: updatedMembers } : t));
      toast.success(`Member role updated for ${memberEmail} in ${teamToUpdate.name}!`);
    } catch (error) {
      toast.error('Failed to update member role');
      console.error('Change Role Error:', error);
    }
  }, [setTeams]); 

  const removeMember = useCallback(async (teamToUpdate, memberEmail) => { // Refactored to accept team object and member email
    if (!teamToUpdate) return;
    if (!window.confirm(`Remove ${memberEmail} from team ${teamToUpdate.name}?`)) return;

    // Prevent team owner from removing themselves
    if (memberEmail === teamToUpdate.owner_email) {
      toast.error('The team owner cannot be removed from the team.');
      return;
    }
    
    try {
      const updatedMembers = teamToUpdate.members.filter(m => m.email !== memberEmail);
      await Team.update(teamToUpdate.id, { members: updatedMembers });
      
      // Update the teams state to reflect changes in the specific team
      setTeams(prevTeams => prevTeams.map(t => t.id === teamToUpdate.id ? { ...t, members: updatedMembers } : t));
      toast.success(`Member ${memberEmail} removed from team ${teamToUpdate.name}`);
    } catch (error) {
      toast.error('Failed to remove member');
      console.error('Remove Member Error:', error);
    }
  }, [setTeams]); 

  if (isLoading) {
    return <LoadingSpinner centered size="lg" text="Loading Teams..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-8"> {/* Adjusted max-width from 6xl to 4xl */}
        <CreateTeamDialog 
          isOpen={isCreateDialogOpen}
          onClose={() => setIsCreateDialogOpen(false)}
          onSubmit={createTeam}
        />

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Users /> Teams
            </h1>
            <p className="text-gray-400">Collaborate with your team and manage shared profiles.</p>
          </div>
          <Button onClick={() => setIsCreateDialogOpen(true)} className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
            <Plus className="w-4 h-4 mr-2" />
            Create Team
          </Button>
        </div>

        {teams.length === 0 ? (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-12 text-center">
            <Building className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">No Teams Yet</h3>
            <p className="text-gray-400 mb-6">Create your first team to start collaborating.</p>
            <Button onClick={() => setIsCreateDialogOpen(true)}>
              <Plus className="w-4 h-4 mr-2" />
              Create Your First Team
            </Button>
          </Card>
        ) : (
          <div className="space-y-6"> {/* Removed grid layout as sidebar is no longer present */}
            {teams.map((team) => {
              const isCurrentUserOwner = user?.email === team.owner_email;
              const currentUserMember = team.members.find(m => m.email === user?.email);
              const canManageMembers = isCurrentUserOwner || (currentUserMember && currentUserMember.role === 'admin');

              return (
                <Card key={team.id} className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                    <CardHeader>
                      <div className="flex items-center justify-between">
                        <div>
                          <CardTitle className="text-white flex items-center gap-3">
                            <Building />
                            {team.name}
                          </CardTitle>
                          <p className="text-gray-400 mt-1">{team.description}</p>
                        </div>
                        <Badge className="bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-black">
                          {team.subscription_tier || 'Free'}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                        <h4 className="font-semibold mb-2 text-white">Members ({team.members.length})</h4>
                        <div className="space-y-3">
                            <AnimatePresence>
                                {team.members.map((member) => (
                                    <motion.div
                                        key={member.email}
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        exit={{ opacity: 0, x: -50 }}
                                    >
                                        <MemberCard
                                            member={member}
                                            canManageMembers={canManageMembers} // Use canManageMembers prop for role/remove visibility
                                            onRoleChange={changeRole}
                                            onRemove={removeMember}
                                            team={team} // Pass the entire team object
                                            currentUserEmail={user?.email}
                                        />
                                    </motion.div>
                                ))}
                            </AnimatePresence>
                        </div>

                        {canManageMembers && ( // Only show invite form if current user has management permissions
                          <TeamInviteForm team={team} onInvite={inviteMember} />
                        )}
                    </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
