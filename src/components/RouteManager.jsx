
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { 
  MessageCircle, Mail, Link as LinkIcon, Send, Instagram, Film, 
  Linkedin, Twitter, Youtube, Phone, Calendar, Plus, Edit3, Trash2, Palette
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Handle } from '@/entities/Handle';

const routeIcons = {
  sms: MessageCircle,
  email: Mail,
  url: LinkIcon,
  whatsapp: Send,
  instagram: Instagram,
  tiktok: Film,
  linkedin: Linkedin,
  twitter: Twitter,
  youtube: Youtube,
  phone: Phone,
  calendar: Calendar,
};

const routeColors = {
  sms: 'from-green-500 to-green-600',
  email: 'from-blue-500 to-blue-600',
  url: 'from-gray-500 to-gray-600',
  whatsapp: 'from-green-400 to-green-500',
  instagram: 'from-pink-500 to-purple-600',
  tiktok: 'from-black to-gray-800',
  linkedin: 'from-blue-600 to-blue-700',
  twitter: 'from-sky-400 to-sky-500',
  youtube: 'from-red-500 to-red-600',
  phone: 'from-emerald-500 to-emerald-600',
  calendar: 'from-orange-500 to-orange-600',
};

export default function RouteManager({ handle, onUpdate }) {
  const [isOpen, setIsOpen] = useState(false);
  const [routes, setRoutes] = useState(handle.routes || []);
  const [newRoute, setNewRoute] = useState({ type: 'url', value: '', label: '' });
  const [editingIndex, setEditingIndex] = useState(-1);
  const [profileData, setProfileData] = useState({
    bio: handle.bio || '',
    theme: handle.theme || 'default',
    is_public: handle.is_public !== false
  });

  const addRoute = () => {
    if (newRoute.value.trim()) {
      // Clean up the value based on route type
      let cleanValue = newRoute.value.trim();
      
      switch (newRoute.type) {
        case 'email':
          // Basic email validation
          if (!cleanValue.includes('@')) {
            alert('Please enter a valid email address');
            return;
          }
          break;
        case 'phone':
          // Clean phone number - keep original format (no aggressive cleaning)
          break;
        case 'url':
          // Don't add https automatically - let user specify
          break;
        case 'instagram':
          // Just clean the @ symbol, keep everything else
          cleanValue = cleanValue.replace(/^@/, '');
          break;
        case 'tiktok':
          // Just clean the @ symbol
          cleanValue = cleanValue.replace(/^@/, '');
          break;
        case 'twitter':
          // Just clean the @ symbol  
          cleanValue = cleanValue.replace(/^@/, '');
          break;
        case 'linkedin':
          // Keep as is - let the public profile handle URL construction (no cleaning)
          break;
        case 'youtube':
          // Just clean the @ symbol
          cleanValue = cleanValue.replace(/^@/, '');
          break;
      }

      const updatedRoutes = [...routes, { ...newRoute, value: cleanValue }];
      setRoutes(updatedRoutes);
      setNewRoute({ type: 'url', value: '', label: '' });
    }
  };

  const removeRoute = (index) => {
    const updatedRoutes = routes.filter((_, i) => i !== index);
    setRoutes(updatedRoutes);
  };

  const setActiveRoute = (index) => {
    const route = routes[index];
    saveChanges(routes, route.type, route.value);
  };

  const saveChanges = async (newRoutes = routes, activeType = null, activeValue = null) => {
    try {
      const updateData = {
        routes: newRoutes,
        bio: profileData.bio,
        theme: profileData.theme,
        is_public: profileData.is_public
      };

      if (activeType && activeValue) {
        updateData.active_route_type = activeType;
        updateData.active_route_value = activeValue;
      }

      await Handle.update(handle.id, updateData);
      onUpdate();
      setIsOpen(false);
    } catch (error) {
      console.error('Error updating handle:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white text-xs px-3 py-1 rounded-lg hover:bg-white/5">
          Edit Profile
        </Button>
      </DialogTrigger>
      <DialogContent className="bg-[#1A1A1A] border-white/20 text-white max-w-md max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="w-5 h-5 text-[#00FF9C]" />
            Manage @{handle.handle}
          </DialogTitle>
        </DialogHeader>
        
        <div className="space-y-6">
          {/* Profile Settings */}
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <Palette className="w-4 h-4" />
              Profile
            </h3>
            <Textarea
              placeholder="Tell people about yourself..."
              value={profileData.bio}
              onChange={(e) => setProfileData({...profileData, bio: e.target.value})}
              className="bg-white/5 border-white/20"
            />
            <div className="grid grid-cols-2 gap-3">
              <Select value={profileData.theme} onValueChange={(value) => setProfileData({...profileData, theme: value})}>
                <SelectTrigger className="bg-white/5 border-white/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="default">Default</SelectItem>
                  <SelectItem value="dark">Dark</SelectItem>
                  <SelectItem value="neon">Neon</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                  <SelectItem value="colorful">Colorful</SelectItem>
                </SelectContent>
              </Select>
              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={profileData.is_public}
                  onChange={(e) => setProfileData({...profileData, is_public: e.target.checked})}
                  className="rounded"
                />
                <span className="text-sm">Public</span>
              </div>
            </div>
          </div>

          {/* Routes Management */}
          <div className="space-y-4">
            <h3 className="font-semibold flex items-center gap-2">
              <LinkIcon className="w-4 h-4" />
              Routes ({routes.length})
            </h3>
            
            {/* Add New Route */}
            <div className="space-y-2 p-4 bg-white/5 rounded-lg border border-white/10">
              <div className="grid grid-cols-3 gap-2">
                <Select value={newRoute.type} onValueChange={(value) => setNewRoute({...newRoute, type: value})}>
                  <SelectTrigger className="bg-white/5 border-white/20">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {Object.keys(routeIcons).map(type => (
                      <SelectItem key={type} value={type} className="capitalize">{type}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Input
                  placeholder="Label"
                  value={newRoute.label}
                  onChange={(e) => setNewRoute({...newRoute, label: e.target.value})}
                  className="bg-white/5 border-white/20"
                />
                <Button onClick={addRoute} size="sm" className="bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90">
                  <Plus className="w-4 h-4" />
                </Button>
              </div>
              <Input
                placeholder={newRoute.type === 'email' ? 'your@email.com' : 
                           newRoute.type === 'phone' ? '+1 (555) 123-4567' :
                           newRoute.type === 'url' ? 'https://yourwebsite.com' : 
                           'Enter ' + newRoute.type + ' handle/URL'}
                value={newRoute.value}
                onChange={(e) => setNewRoute({...newRoute, value: e.target.value})}
                className="bg-white/5 border-white/20"
              />
            </div>

            {/* Existing Routes */}
            <div className="space-y-2">
              <AnimatePresence>
                {routes.map((route, index) => {
                  const Icon = routeIcons[route.type] || LinkIcon;
                  const isActive = handle.active_route_type === route.type && handle.active_route_value === route.value;
                  
                  return (
                    <motion.div
                      key={index}
                      initial={{ opacity: 0, y: 20 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -20 }}
                      className={`p-3 rounded-lg border transition-all ${
                        isActive ? 'border-[#00FF9C]/50 bg-[#00FF9C]/10' : 'border-white/10 bg-white/5'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <div className={`p-2 rounded-lg bg-gradient-to-r ${routeColors[route.type] || 'from-gray-500 to-gray-600'}`}>
                          <Icon className="w-4 h-4 text-white" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-medium truncate">{route.label || route.type}</p>
                          <p className="text-xs text-gray-400 truncate">{route.value}</p>
                        </div>
                        <div className="flex gap-1">
                          {!isActive && (
                            <Button onClick={() => setActiveRoute(index)} size="sm" variant="ghost" className="text-[#00FF9C]">
                              Activate
                            </Button>
                          )}
                          {isActive && <Badge className="bg-[#00FF9C]/20 text-[#00FF9C]">Active</Badge>}
                          <Button onClick={() => removeRoute(index)} size="sm" variant="ghost" className="text-red-400">
                            <Trash2 className="w-3 h-3" />
                          </Button>
                        </div>
                      </div>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>

          <div className="flex gap-3 pt-4">
            <Button onClick={() => setIsOpen(false)} variant="outline" className="flex-1">
              Cancel
            </Button>
            <Button onClick={() => saveChanges()} className="flex-1 bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90">
              Save Changes
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
