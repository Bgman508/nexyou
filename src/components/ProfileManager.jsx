import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  User, Briefcase, Code, MoreHorizontal, Plus, Trash2, Edit3, Link as LinkIcon,
  MessageCircle, Mail, Send, Instagram, Film, Linkedin, Twitter, Youtube, Phone, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Handle } from '@/entities/Handle';
import { toast } from 'sonner';

const profileIcons = { User, Briefcase, Code, MoreHorizontal };
const routeIcons = { sms: MessageCircle, email: Mail, url: LinkIcon, whatsapp: Send, instagram: Instagram, tiktok: Film, linkedin: Linkedin, twitter: Twitter, youtube: Youtube, phone: Phone, calendar: Calendar };

export default function ProfileManager({ handle, onUpdate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [profiles, setProfiles] = useState(JSON.parse(JSON.stringify(handle.profiles || [])));
  const [activeProfileId, setActiveProfileId] = useState(handle.active_profile_id);
  const [newRoute, setNewRoute] = useState({ type: 'url', value: '', label: '' });

  const saveChanges = async () => {
    try {
      await Handle.update(handle.id, {
        profiles: profiles,
        active_profile_id: activeProfileId,
      });
      toast.success("Profiles updated successfully!");
      onUpdate();
      setIsOpen(false);
    } catch (error) {
      console.error('Error updating handle:', error);
      toast.error("Failed to update profiles.");
    }
  };
  
  const addProfile = () => {
    const newProfile = {
      id: `profile_${Date.now()}`,
      name: 'New Profile',
      icon: 'MoreHorizontal',
      routes: []
    };
    setProfiles([...profiles, newProfile]);
  };

  const updateProfile = (profileId, field, value) => {
    setProfiles(profiles.map(p => p.id === profileId ? { ...p, [field]: value } : p));
  };
  
  const addRouteToProfile = (profileId) => {
    if (!newRoute.value.trim()) return;
    const updatedProfiles = profiles.map(p => {
      if (p.id === profileId) {
        return {
          ...p,
          routes: [...p.routes, { ...newRoute, id: `route_${Date.now()}` }]
        };
      }
      return p;
    });
    setProfiles(updatedProfiles);
    setNewRoute({ type: 'url', value: '', label: '' });
  };
  
  const removeRoute = (profileId, routeId) => {
     setProfiles(profiles.map(p => {
        if (p.id === profileId) {
            return {...p, routes: p.routes.filter(r => r.id !== routeId)};
        }
        return p;
     }));
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white hover:bg-white/10">Manage</Button>
      </DialogTrigger>
      <DialogContent className="bg-[#1A1A1A] border-white/20 text-white max-w-lg max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <Edit3 className="w-6 h-6 text-[#00FF9C]" />
            Manage Profiles
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {profiles.map(profile => {
            const ProfileIcon = profileIcons[profile.icon] || MoreHorizontal;
            return (
              <div key={profile.id} className="p-4 bg-white/5 rounded-2xl border border-white/10 space-y-4">
                <div className="flex items-center gap-3">
                  <Select value={profile.icon} onValueChange={(val) => updateProfile(profile.id, 'icon', val)}>
                    <SelectTrigger className="w-14 h-14 bg-white/5 border-white/20">
                      <SelectValue><ProfileIcon className="w-6 h-6" /></SelectValue>
                    </SelectTrigger>
                    <SelectContent>
                      {Object.keys(profileIcons).map(iconName => (
                        <SelectItem key={iconName} value={iconName}>{iconName}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input 
                    value={profile.name}
                    onChange={(e) => updateProfile(profile.id, 'name', e.target.value)}
                    className="text-lg font-bold bg-transparent border-0 focus:ring-0"
                  />
                  <Button 
                    variant={activeProfileId === profile.id ? "secondary" : "outline"}
                    onClick={() => setActiveProfileId(profile.id)}
                    className={activeProfileId === profile.id ? "bg-[#00FF9C] text-black" : "border-white/20"}
                  >
                    {activeProfileId === profile.id ? "Active" : "Set Active"}
                  </Button>
                </div>

                {/* Routes */}
                <div className="space-y-2">
                    <AnimatePresence>
                    {profile.routes.map((route) => {
                       const RouteIcon = routeIcons[route.type] || LinkIcon;
                       return (
                        <motion.div
                           key={route.id}
                           initial={{ opacity: 0, y: -10 }}
                           animate={{ opacity: 1, y: 0 }}
                           exit={{ opacity: 0, x: -20 }}
                           className="flex items-center gap-2 p-2 bg-black/20 rounded-lg"
                        >
                            <RouteIcon className="w-4 h-4 text-gray-400"/>
                            <div className="flex-1">
                               <p className="font-medium text-sm text-white">{route.label || route.type}</p>
                               <p className="text-xs text-gray-500">{route.value}</p>
                            </div>
                            <Button size="icon" variant="ghost" onClick={() => removeRoute(profile.id, route.id)} className="text-red-500 hover:bg-red-500/10">
                                <Trash2 className="w-4 h-4"/>
                            </Button>
                        </motion.div>
                       )
                    })}
                    </AnimatePresence>
                </div>
                
                {/* Add Route Form */}
                <div className="flex items-center gap-2 p-2 border-t border-white/10">
                  <Select value={newRoute.type} onValueChange={(val) => setNewRoute({...newRoute, type: val})}>
                    <SelectTrigger className="w-28 bg-white/5 border-white/20"><SelectValue/></SelectTrigger>
                    <SelectContent>{Object.keys(routeIcons).map(r => <SelectItem key={r} value={r}>{r}</SelectItem>)}</SelectContent>
                  </Select>
                  <Input placeholder="Label (optional)" value={newRoute.label} onChange={e => setNewRoute({...newRoute, label: e.target.value})} className="bg-white/5 border-white/20"/>
                  <Input placeholder="Value (URL, email...)" value={newRoute.value} onChange={e => setNewRoute({...newRoute, value: e.target.value})} className="bg-white/5 border-white/20"/>
                  <Button size="icon" onClick={() => addRouteToProfile(profile.id)} className="bg-[#00FF9C] text-black"><Plus/></Button>
                </div>
              </div>
            )
          })}

          <Button onClick={addProfile} variant="outline" className="w-full border-dashed border-white/30 hover:bg-white/5">
            <Plus className="w-4 h-4 mr-2"/> Add Profile
          </Button>
        </div>

        <div className="flex gap-3 pt-4 border-t border-white/20">
          <Button onClick={() => setIsOpen(false)} variant="secondary" className="flex-1">Cancel</Button>
          <Button onClick={saveChanges} className="flex-1 bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90">Save Changes</Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}