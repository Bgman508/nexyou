import React, { useState, useEffect, useCallback } from 'react';
import { Handle } from '@/entities/Handle';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Save, Plus, Trash2, Edit3, AtSign, 
  Mail, Phone, Globe, Instagram, Twitter, Linkedin, Camera
} from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const RouteTypeIcons = {
  email: Mail,
  phone: Phone,
  url: Globe,
  instagram: Instagram,
  twitter: Twitter,
  linkedin: Linkedin
};

const RouteEditor = ({ route, onSave, onDelete }) => {
  const [editedRoute, setEditedRoute] = useState(route || { type: 'email', label: '', value: '' });
  const [isOpen, setIsOpen] = useState(false);

  const handleSave = () => {
    if (!editedRoute.label || !editedRoute.value) {
      toast.error('Please fill in all fields');
      return;
    }
    onSave(editedRoute);
    setIsOpen(false);
  };

  const Icon = RouteTypeIcons[editedRoute.type] || Globe;

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-[#00FF9C]/50 transition-all cursor-pointer">
          <CardContent className="p-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Icon className="w-5 h-5 text-[#00FF9C]" />
              <div>
                <p className="font-medium text-white">{route?.label || 'Add Route'}</p>
                <p className="text-sm text-gray-400">{route?.value || 'Click to configure'}</p>
              </div>
            </div>
            <Edit3 className="w-4 h-4 text-gray-500" />
          </CardContent>
        </Card>
      </DialogTrigger>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle>{route ? 'Edit Route' : 'Add Route'}</DialogTitle>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Type</label>
            <Select value={editedRoute.type} onValueChange={(value) => setEditedRoute({...editedRoute, type: value})}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="email">Email</SelectItem>
                <SelectItem value="phone">Phone</SelectItem>
                <SelectItem value="url">Website</SelectItem>
                <SelectItem value="instagram">Instagram</SelectItem>
                <SelectItem value="twitter">Twitter</SelectItem>
                <SelectItem value="linkedin">LinkedIn</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Label</label>
            <Input 
              placeholder="e.g., Work Email, Personal Phone"
              value={editedRoute.label}
              onChange={(e) => setEditedRoute({...editedRoute, label: e.target.value})}
              className="bg-white/5 border-white/20"
            />
          </div>
          <div>
            <label className="text-sm font-medium text-gray-300 mb-2 block">Value</label>
            <Input 
              placeholder="e.g., john@example.com, +1234567890"
              value={editedRoute.value}
              onChange={(e) => setEditedRoute({...editedRoute, value: e.target.value})}
              className="bg-white/5 border-white/20"
            />
          </div>
          <div className="flex justify-between">
            {route && (
              <Button variant="destructive" onClick={() => { onDelete(route); setIsOpen(false); }}>
                <Trash2 className="w-4 h-4 mr-2" />
                Delete
              </Button>
            )}
            <div className="flex gap-2 ml-auto">
              <Button variant="outline" onClick={() => setIsOpen(false)}>Cancel</Button>
              <Button onClick={handleSave} className="bg-[#00FF9C] text-black">
                <Save className="w-4 h-4 mr-2" />
                Save
              </Button>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function ProfileEditor() {
  const [userHandle, setUserHandle] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const navigate = useNavigate();

  // Form state
  const [bio, setBio] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [activeProfile, setActiveProfile] = useState(null);
  const [profiles, setProfiles] = useState([]);

  useEffect(() => {
    const fetchData = async () => {
      setIsLoading(true);
      try {
        const user = await User.me();
        const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
        
        if (handles.length === 0) {
          toast.error("No handle found. Please claim one first.");
          navigate(createPageUrl('Claim'));
          return;
        }

        const handle = handles[0];
        setUserHandle(handle);
        setBio(handle.bio || '');
        setAvatarUrl(handle.avatar_url || '');
        setProfiles(handle.profiles || []);
        
        if (handle.active_profile_id && handle.profiles) {
          const profile = handle.profiles.find(p => p.id === handle.active_profile_id);
          setActiveProfile(profile);
        }
      } catch (error) {
        console.error('Error fetching profile:', error);
        toast.error('Failed to load profile data');
      }
      setIsLoading(false);
    };

    fetchData();
  }, [navigate]);

  const saveProfile = useCallback(async () => {
    if (!userHandle) return;
    
    setIsSaving(true);
    try {
      await Handle.update(userHandle.id, {
        bio,
        avatar_url: avatarUrl,
        profiles,
        active_profile_id: activeProfile?.id
      });
      toast.success('Profile updated successfully!');
      navigate(createPageUrl('Profile'));
    } catch (error) {
      console.error('Error saving profile:', error);
      toast.error('Failed to save profile');
    }
    setIsSaving(false);
  }, [userHandle, bio, avatarUrl, profiles, activeProfile, navigate]);

  const addRoute = (newRoute) => {
    if (!activeProfile) return;
    
    const updatedRoute = { ...newRoute, id: crypto.randomUUID() };
    const updatedProfile = {
      ...activeProfile,
      routes: [...(activeProfile.routes || []), updatedRoute]
    };
    
    const updatedProfiles = profiles.map(p => 
      p.id === activeProfile.id ? updatedProfile : p
    );
    
    setProfiles(updatedProfiles);
    setActiveProfile(updatedProfile);
  };

  const updateRoute = (updatedRoute) => {
    if (!activeProfile) return;
    
    const updatedProfile = {
      ...activeProfile,
      routes: activeProfile.routes.map(r => 
        r.id === updatedRoute.id ? updatedRoute : r
      )
    };
    
    const updatedProfiles = profiles.map(p => 
      p.id === activeProfile.id ? updatedProfile : p
    );
    
    setProfiles(updatedProfiles);
    setActiveProfile(updatedProfile);
  };

  const deleteRoute = (routeToDelete) => {
    if (!activeProfile) return;
    
    const updatedProfile = {
      ...activeProfile,
      routes: activeProfile.routes.filter(r => r.id !== routeToDelete.id)
    };
    
    const updatedProfiles = profiles.map(p => 
      p.id === activeProfile.id ? updatedProfile : p
    );
    
    setProfiles(updatedProfiles);
    setActiveProfile(updatedProfile);
  };

  const createNewProfile = () => {
    const newProfile = {
      id: crypto.randomUUID(),
      name: `Profile ${profiles.length + 1}`,
      icon: 'user',
      routes: []
    };
    
    const updatedProfiles = [...profiles, newProfile];
    setProfiles(updatedProfiles);
    setActiveProfile(newProfile);
  };

  if (isLoading) {
    return <LoadingSpinner centered size="lg" text="Loading Profile Editor..." />;
  }

  if (!userHandle) {
    return (
      <div className="p-6 text-center text-white">
        <p>No profile found. Please claim a handle first.</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-black text-white">Edit Profile</h1>
          <Button onClick={saveProfile} disabled={isSaving} className="bg-[#00FF9C] text-black">
            {isSaving ? <LoadingSpinner size="sm" /> : <Save className="w-4 h-4 mr-2" />}
            {isSaving ? 'Saving...' : 'Save Changes'}
          </Button>
        </div>

        <Tabs defaultValue="basic">
          <TabsList className="mb-6">
            <TabsTrigger value="basic">Basic Info</TabsTrigger>
            <TabsTrigger value="profiles">Profiles & Routes</TabsTrigger>
            <TabsTrigger value="appearance">Appearance</TabsTrigger>
          </TabsList>

          <TabsContent value="basic">
            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Handle</label>
                  <div className="flex items-center gap-2">
                    <AtSign className="w-5 h-5 text-[#00FF9C]" />
                    <span className="text-xl font-bold text-white">{userHandle.handle}</span>
                    <Badge className="bg-[#00FF9C]/20 text-[#00FF9C]">Claimed</Badge>
                  </div>
                </div>
                
                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Bio</label>
                  <Textarea
                    placeholder="Tell the world about yourself..."
                    value={bio}
                    onChange={(e) => setBio(e.target.value)}
                    className="bg-white/5 border-white/20 h-32"
                  />
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Avatar URL</label>
                  <div className="flex gap-3">
                    <Input
                      placeholder="https://example.com/avatar.jpg"
                      value={avatarUrl}
                      onChange={(e) => setAvatarUrl(e.target.value)}
                      className="bg-white/5 border-white/20 flex-1"
                    />
                    <Button variant="outline" size="icon">
                      <Camera className="w-4 h-4" />
                    </Button>
                  </div>
                  {avatarUrl && (
                    <div className="mt-3">
                      <img src={avatarUrl} alt="Avatar preview" className="w-16 h-16 rounded-full object-cover" />
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="profiles">
            <div className="space-y-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <div className="flex justify-between items-center">
                    <CardTitle className="text-white">Profiles</CardTitle>
                    <Button onClick={createNewProfile} size="sm" className="bg-[#00FF9C] text-black">
                      <Plus className="w-4 h-4 mr-2" />
                      Add Profile
                    </Button>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="flex gap-2 mb-4">
                    {profiles.map((profile) => (
                      <Button
                        key={profile.id}
                        variant={activeProfile?.id === profile.id ? "default" : "outline"}
                        onClick={() => setActiveProfile(profile)}
                        className={activeProfile?.id === profile.id ? "bg-[#00FF9C] text-black" : ""}
                      >
                        {profile.name}
                      </Button>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {activeProfile && (
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                  <CardHeader>
                    <CardTitle className="text-white">Routes for {activeProfile.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {activeProfile.routes?.map((route) => (
                        <RouteEditor
                          key={route.id}
                          route={route}
                          onSave={updateRoute}
                          onDelete={deleteRoute}
                        />
                      ))}
                      <RouteEditor onSave={addRoute} onDelete={() => {}} />
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="appearance">
            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Appearance Settings</CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div>
                  <label className="text-sm font-medium text-gray-300 mb-2 block">Profile Theme</label>
                  <Select value={userHandle.theme || 'default'} onValueChange={(value) => setUserHandle({...userHandle, theme: value})}>
                    <SelectTrigger>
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
                </div>
                
                <div className="text-center pt-6">
                  <p className="text-gray-400 text-sm">More appearance options coming soon!</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}