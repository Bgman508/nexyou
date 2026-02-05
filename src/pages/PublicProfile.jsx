import React, { useState, useEffect } from 'react';
import { Handle } from '@/entities/Handle';
import { Moment } from '@/entities/Moment';
import { EphemeralConnection } from '@/entities/EphemeralConnection';
import { Conversation } from '@/entities/Conversation';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  MessageCircle, Mail, Phone, Link as LinkIcon, 
  Instagram, Twitter, Linkedin, Youtube, Shield, Crown,
  Sparkles, Heart, Copy
} from 'lucide-react';
import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';
import { useSafeAsync, useRequestDeduplication } from '../components/OptimizedComponent';

const routeIcons = {
  email: Mail,
  phone: Phone,
  url: LinkIcon,
  instagram: Instagram,
  twitter: Twitter,
  linkedin: Linkedin,
  youtube: Youtube,
  sms: MessageCircle
};

const RouteButton = ({ route, onAction, isPrimary = false }) => {
  const Icon = routeIcons[route.type] || LinkIcon;
  
  const handleClick = () => {
    let actionUrl = route.value;
    
    // Format different route types
    switch (route.type) {
      case 'email':
        actionUrl = `mailto:${route.value}`;
        break;
      case 'phone':
        actionUrl = `tel:${route.value}`;
        break;
      case 'sms':
        actionUrl = `sms:${route.value}`;
        break;
      case 'instagram':
        actionUrl = `https://instagram.com/${route.value.replace('@', '')}`;
        break;
      case 'twitter':
        actionUrl = `https://twitter.com/${route.value.replace('@', '')}`;
        break;
      case 'linkedin':
        actionUrl = route.value.startsWith('http') ? route.value : `https://linkedin.com/in/${route.value}`;
        break;
      case 'youtube':
        actionUrl = route.value.startsWith('http') ? route.value : `https://youtube.com/@${route.value}`;
        break;
      default:
        if (!route.value.startsWith('http')) {
          actionUrl = `https://${route.value}`;
        }
    }
    
    if (onAction) {
      onAction(route, actionUrl);
    } else {
      window.open(actionUrl, '_blank');
    }
  };

  return (
    <motion.div whileHover={{ scale: 1.02 }} whileTap={{ scale: 0.98 }}>
      <Button
        onClick={handleClick}
        className={`w-full h-14 justify-start gap-3 text-left ${
          isPrimary 
            ? 'bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black hover:shadow-lg hover:shadow-[#00FF9C]/30' 
            : 'bg-white/10 hover:bg-white/20 text-white border border-white/20'
        }`}
      >
        <Icon className="w-5 h-5 flex-shrink-0" />
        <div className="flex-1 min-w-0">
          <p className={`font-bold truncate ${isPrimary ? 'text-black' : 'text-white'}`}>
            {route.label || route.type}
          </p>
          <p className={`text-xs truncate ${isPrimary ? 'text-black/70' : 'text-gray-400'}`}>
            {route.value}
          </p>
        </div>
      </Button>
    </motion.div>
  );
};

const ConnectDialog = ({ isOpen, onClose, handle, onConnect }) => {
  const [connectionType, setConnectionType] = useState('ephemeral');

  const handleConnect = async () => {
    try {
      await onConnect(connectionType);
      onClose();
    } catch (error) {
      toast.error('Failed to connect');
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-3">
            <Sparkles className="w-5 h-5 text-[#00FF9C]" />
            Connect with @{handle}
          </DialogTitle>
          <DialogDescription className="text-gray-400">
            Choose how you'd like to connect.
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          <motion.div
            className={`p-4 rounded-lg border cursor-pointer ${connectionType === 'ephemeral' ? 'border-[#00FF9C]' : 'border-white/20'}`}
            onClick={() => setConnectionType('ephemeral')}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-3">
              <Shield className="w-5 h-5 text-[#00FF9C]" />
              <div>
                <h4 className="font-bold text-white">Safe Connection</h4>
                <p className="text-sm text-gray-400">Share limited info. Expires in 24h.</p>
              </div>
            </div>
          </motion.div>
          <motion.div
            className={`p-4 rounded-lg border cursor-pointer ${connectionType === 'permanent' ? 'border-[#5A00FF]' : 'border-white/20'}`}
            onClick={() => setConnectionType('permanent')}
            whileTap={{ scale: 0.98 }}
          >
            <div className="flex items-center gap-3">
              <Heart className="w-5 h-5 text-[#5A00FF]" />
              <div>
                <h4 className="font-bold text-white">Permanent Connection</h4>
                <p className="text-sm text-gray-400">Start a conversation. Visible in your inbox.</p>
              </div>
            </div>
          </motion.div>
        </div>
        <Button onClick={handleConnect} className="w-full">Confirm Connection</Button>
      </DialogContent>
    </Dialog>
  );
};


export default function PublicProfile() {
  const [handle, setHandle] = useState(null);
  const [activeProfile, setActiveProfile] = useState(null);
  const [recentMoments, setRecentMoments] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isConnectDialogOpen, setIsConnectDialogOpen] = useState(false);
  const navigate = useNavigate();

  const safeAsync = useSafeAsync();
  const dedupedRequest = useRequestDeduplication();

  // Get handle from URL query parameters or path - IMPROVED to handle QR scans
  const urlParams = new URLSearchParams(window.location.search);
  const handleFromQuery = urlParams.get('handle');
  const pathSegments = window.location.pathname.split('/');
  const handleFromPath = pathSegments[pathSegments.length - 1].replace('@', '');
  const handleParam = handleFromQuery || handleFromPath;

  useEffect(() => {
    const init = async () => {
      setIsLoading(true);

      const { data, error } = await safeAsync(async () => {
        if (!handleParam) throw new Error('No handle specified');

        let user = null;
        try {
          user = await dedupedRequest('currentUser', User.me);
        } catch { /* User not logged in */ }
        
        const handles = await dedupedRequest(`handle-${handleParam}`, () => Handle.filter({ handle: { '$eq': handleParam } }));
        if (handles.length === 0) throw new Error('Profile not found');
        const foundHandle = handles[0];
        
        const moments = await dedupedRequest(`moments-${foundHandle.owner_email}`, () => Moment.filter({
          user_email: { '$eq': foundHandle.owner_email },
          is_active: { '$eq': true },
          expires_at: { '$gt': new Date().toISOString() }
        }, '-created_date', 3));
        
        return { user, foundHandle, moments };
      });
      
      if (error) {
        console.error('Error fetching profile:', error);
        toast.error(error.message || 'Failed to load profile');
        navigate('/');
      } else if (data) {
        setCurrentUser(data.user);
        setHandle(data.foundHandle);
        setRecentMoments(data.moments);
        if (data.foundHandle.profiles && data.foundHandle.active_profile_id) {
          const profile = data.foundHandle.profiles.find(p => p.id === data.foundHandle.active_profile_id);
          setActiveProfile(profile);
        }
      }

      setIsLoading(false);
    };

    init();
  }, [handleParam, navigate, safeAsync, dedupedRequest]);

  const handleConnect = async (type) => {
    if (!currentUser) {
      toast.info('Please log in to connect');
      User.loginWithRedirect(window.location.href);
      return;
    }
    
    if (currentUser.email === handle.owner_email) {
      toast.error("You can't connect with yourself.");
      return;
    }

    try {
      const currentUserHandle = await Handle.filter({ owner_email: { '$eq': currentUser.email } });
      if (currentUserHandle.length === 0) {
        toast.error("You need a handle to connect.");
        return;
      }

      if (type === 'ephemeral') {
        await EphemeralConnection.create({
          initiator_email: currentUser.email,
          target_email: handle.owner_email,
          initiator_handle: currentUserHandle[0].handle,
          target_handle: handle.handle,
        });
        toast.success(`Safe connection request sent to @${handle.handle}!`);
      } else { // permanent
        // Check if a conversation already exists
        const existingConvo = await Conversation.filter({
          participant_emails: { '$all': [currentUser.email, handle.owner_email] }
        });

        if (existingConvo.length > 0) {
          toast.info("You are already connected!");
          navigate(createPageUrl(`Chat?id=${existingConvo[0].id}`));
        } else {
          const newConvo = await Conversation.create({
            participant_emails: [currentUser.email, handle.owner_email],
            participant_handles: [currentUserHandle[0].handle, handle.handle],
            participant_avatars: [currentUserHandle[0].avatar_url, handle.avatar_url]
          });
          toast.success(`Connected with @${handle.handle}!`);
          navigate(createPageUrl(`Chat?id=${newConvo.id}`));
        }
      }
    } catch (error) {
      console.error("Connection error:", error);
      toast.error("Failed to connect. Please try again.");
    }
  };

  const copyProfileLink = () => {
    const link = `https://nexyou.app/?handle=${handle.handle}`;
    navigator.clipboard.writeText(link);
    toast.success('Profile link copied!');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] flex items-center justify-center">
        <div className="animate-spin w-8 h-8 border-4 border-[#00FF9C] border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!handle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] flex items-center justify-center text-white">
        <p>Profile not found</p>
      </div>
    );
  }

  const routes = activeProfile?.routes || [];
  const primaryRoute = routes[0];
  const secondaryRoutes = routes.slice(1);

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] text-white">
      <ConnectDialog
        isOpen={isConnectDialogOpen}
        onClose={() => setIsConnectDialogOpen(false)}
        handle={handle.handle}
        onConnect={handleConnect}
      />
      <div className="max-w-md mx-auto p-6">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="space-y-6"
        >
          {/* Profile Header */}
          <div className="text-center space-y-4">
            <div className="w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center relative">
              <img 
                src={handle.avatar_url || `https://api.dicebear.com/8.x/initials/svg?seed=${handle.handle}`} 
                alt={handle.handle}
                className="w-full h-full rounded-full object-cover"
              />
              {handle.is_premium && (
                <Crown className="absolute -top-2 -right-2 w-6 h-6 text-[#FFD700]" />
              )}
            </div>
            
            <div>
              <h1 className="text-3xl font-black text-white">@{handle.handle}</h1>
              {handle.owner_name && (
                <p className="text-gray-400">{handle.owner_name}</p>
              )}
              {activeProfile?.name && (
                <Badge className="mt-2 bg-[#00FF9C]/20 text-[#00FF9C]">
                  {activeProfile.name} Profile
                </Badge>
              )}
            </div>

            {handle.bio && (
              <p className="text-gray-300 max-w-sm mx-auto">{handle.bio}</p>
            )}
          </div>

          {/* Connect & Share Buttons */}
          <div className="grid grid-cols-2 gap-3">
             <Button
                onClick={() => setIsConnectDialogOpen(true)}
                className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold"
              >
                <Sparkles className="w-4 h-4 mr-2" /> Connect
              </Button>
            <Button
              onClick={copyProfileLink}
              variant="outline"
              className="w-full border-white/20 text-white hover:bg-white/10"
            >
              <Copy className="w-4 h-4 mr-2" />
              Copy Link
            </Button>
          </div>

          {/* Recent Moments */}
          {recentMoments.length > 0 && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-gray-400 uppercase tracking-wider">Recent Moments</h3>
              <div className="space-y-3">
                {recentMoments.map(moment => (
                  <Card key={moment.id} className="bg-white/5 border-white/10">
                    <CardContent className="p-3 text-sm text-gray-300">
                      {moment.content}
                      <span className="text-xs text-gray-500 ml-2">
                        - {formatDistanceToNow(new Date(moment.created_date), { addSuffix: true })}
                      </span>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          )}


          {/* Routes */}
          <div className="space-y-3">
            {primaryRoute && (
              <RouteButton route={primaryRoute} isPrimary={true} onAction={() => {}} />
            )}
            
            {secondaryRoutes.map((route) => (
              <RouteButton key={route.id} route={route} onAction={() => {}} />
            ))}
            
            {routes.length === 0 && (
              <Card className="bg-white/5 border-white/10">
                <CardContent className="p-6 text-center">
                  <Shield className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                  <p className="text-gray-400">No public routes available</p>
                </CardContent>
              </Card>
            )}
          </div>


          {/* Nexyou Branding */}
          <div className="text-center pt-8">
            <p className="text-xs text-gray-500">
              Powered by <span className="text-[#00FF9C] font-bold">Nexyou</span>
            </p>
          </div>
        </motion.div>
      </div>
    </div>
  );
}