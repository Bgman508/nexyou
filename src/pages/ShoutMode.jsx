import React, { useState, useEffect, useCallback } from 'react';
import { ShoutMessage } from '@/entities/ShoutMessage';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Slider } from '@/components/ui/slider';
import { 
  Megaphone, MapPin, Clock, MessageCircle, Send, 
  RefreshCw, AlertCircle, HelpCircle,
  Calendar, Volume2, Plus
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const ShoutCard = ({ shout, currentUser, onRespond }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [response, setResponse] = useState('');
  const [isResponding, setIsResponding] = useState(false);

  const handleRespond = async () => {
    if (!response.trim() || isResponding) return;
    
    setIsResponding(true);
    try {
      await onRespond(shout.id, response);
      setResponse('');
      setIsExpanded(false);
      toast.success('Response sent!');
    } catch (error) {
      toast.error('Failed to send response');
    } finally {
      setIsResponding(false);
    }
  };

  const getShoutIcon = (type) => {
    switch (type) {
      case 'event': return Calendar;
      case 'emergency': return AlertCircle;
      case 'question': return HelpCircle;
      case 'announcement': return Megaphone;
      default: return MessageCircle;
    }
  };

  const getShoutColor = (type) => {
    switch (type) {
      case 'event': return 'from-blue-500 to-purple-500';
      case 'emergency': return 'from-red-500 to-pink-500';
      case 'question': return 'from-green-500 to-teal-500';
      case 'announcement': return 'from-yellow-500 to-orange-500';
      default: return 'from-gray-500 to-gray-600';
    }
  };

  const Icon = getShoutIcon(shout.shout_type);
  const gradient = getShoutColor(shout.shout_type);
  const initials = shout.user_handle.substring(0, 2).toUpperCase();
  const timeLeft = new Date(shout.expires_at) - new Date();
  const minutesLeft = Math.max(0, Math.floor(timeLeft / (1000 * 60)));

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95 }}
      layout
    >
      <Card className="bg-gradient-to-br from-[#1A1A1A]/80 to-[#2A2A2A]/80 border-white/10 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            {/* User Avatar */}
            <div className={`w-12 h-12 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center font-bold text-lg`}>
              {initials}
            </div>

            <div className="flex-1 min-w-0">
              {/* Header */}
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-white">@{shout.user_handle}</span>
                  <Badge variant="outline" className="text-xs">
                    <Icon className="w-3 h-3 mr-1" />
                    {shout.shout_type}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <Clock className="w-3 h-3" />
                  {minutesLeft}m left
                </div>
              </div>

              {/* Location */}
              {shout.location?.location_name && (
                <div className="flex items-center gap-1 text-sm text-gray-400 mb-2">
                  <MapPin className="w-4 h-4" />
                  {shout.location.location_name}
                </div>
              )}

              {/* Content */}
              <p className="text-gray-300 mb-3 leading-relaxed">{shout.content}</p>

              {/* Responses Preview */}
              {shout.responses && shout.responses.length > 0 && (
                <div className="mb-3">
                  <div className="flex items-center gap-2 text-sm text-gray-400 mb-2">
                    <MessageCircle className="w-4 h-4" />
                    {shout.responses.length} response{shout.responses.length !== 1 ? 's' : ''}
                  </div>
                  
                  {!isExpanded && shout.responses.slice(0, 2).map((resp, index) => (
                    <div key={index} className="p-2 bg-white/5 rounded-lg mb-2">
                      <div className="flex items-center gap-2 mb-1">
                        <span className="font-medium text-sm">@{resp.responder_handle}</span>
                        <span className="text-xs text-gray-500">
                          {formatDistanceToNow(new Date(resp.timestamp), { addSuffix: true })}
                        </span>
                      </div>
                      <p className="text-sm text-gray-300">{resp.response}</p>
                    </div>
                  ))}
                  
                  {shout.responses.length > 2 && !isExpanded && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsExpanded(true)}
                      className="text-[#00FF9C] hover:text-[#00FF9C]/80 p-0 h-auto"
                    >
                      View {shout.responses.length - 2} more responses
                    </Button>
                  )}
                </div>
              )}

              {/* Expanded Responses */}
              <AnimatePresence>
                {isExpanded && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-2 mb-3"
                  >
                    {shout.responses.slice(2).map((resp, index) => (
                      <div key={index + 2} className="p-2 bg-white/5 rounded-lg">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-medium text-sm">@{resp.responder_handle}</span>
                          <span className="text-xs text-gray-500">
                            {formatDistanceToNow(new Date(resp.timestamp), { addSuffix: true })}
                          </span>
                        </div>
                        <p className="text-sm text-gray-300">{resp.response}</p>
                      </div>
                    ))}
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setIsExpanded(false)}
                      className="text-gray-400 hover:text-white p-0 h-auto"
                    >
                      Show less
                    </Button>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Response Input */}
              <div className="flex gap-2">
                <Textarea
                  value={response}
                  onChange={(e) => setResponse(e.target.value)}
                  placeholder="Reply to this shout..."
                  className="bg-white/5 border-white/20 text-white placeholder-gray-400 h-10 resize-none"
                  rows={1}
                />
                <Button
                  onClick={handleRespond}
                  disabled={!response.trim() || isResponding}
                  size="sm"
                  className="bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90 px-3"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

const CreateShoutDialog = ({ isOpen, onClose, onShoutCreated, currentLocation }) => {
  const [content, setContent] = useState('');
  const [shoutType, setShoutType] = useState('general');
  const [radius, setRadius] = useState([200]);
  const [isCreating, setIsCreating] = useState(false);

  const handleCreate = async () => {
    if (!content.trim() || isCreating) return;

    setIsCreating(true);
    try {
      const user = await User.me();
      const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
      
      if (handles.length === 0) {
        toast.error('You need a handle to send shouts');
        return;
      }

      const expiresAt = new Date();
      expiresAt.setHours(expiresAt.getHours() + 1);

      await ShoutMessage.create({
        user_email: user.email,
        user_handle: handles[0].handle,
        content,
        shout_type: shoutType,
        visibility_radius: radius[0],
        expires_at: expiresAt.toISOString(),
        location: currentLocation ? {
          latitude: currentLocation.latitude,
          longitude: currentLocation.longitude,
          radius: radius[0],
          location_name: currentLocation.location_name || 'Current Location'
        } : null,
        responses: []
      });

      toast.success('Shout sent to nearby users!');
      setContent('');
      setShoutType('general');
      setRadius([200]);
      onShoutCreated();
      onClose();
    } catch (error) {
      console.error('Error creating shout:', error);
      toast.error('Failed to send shout');
    } finally {
      setIsCreating(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-[#00FF9C]" />
            Create a Shout
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6 py-4">
          <Textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="What's happening around you?"
            className="bg-white/5 border-white/20 text-white placeholder-gray-400 h-32 resize-none"
            maxLength={280}
          />

          <div className="space-y-4">
            <div>
              <label className="text-sm font-medium text-gray-300 mb-2 block">
                Shout Type
              </label>
              <Select value={shoutType} onValueChange={setShoutType}>
                <SelectTrigger className="bg-white/5 border-white/20">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="general">General</SelectItem>
                  <SelectItem value="event">Event</SelectItem>
                  <SelectItem value="question">Question</SelectItem>
                  <SelectItem value="announcement">Announcement</SelectItem>
                  <SelectItem value="emergency">Emergency</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-300 mb-2 block">
                Radius: {radius[0]}m
              </label>
              <Slider
                value={radius}
                onValueChange={setRadius}
                max={1000}
                min={50}
                step={50}
                className="w-full"
              />
              <div className="flex justify-between text-xs text-gray-500 mt-1">
                <span>50m</span>
                <span>1km</span>
              </div>
            </div>
          </div>

          {currentLocation && (
            <div className="p-3 bg-white/5 rounded-lg">
              <div className="flex items-center gap-2 text-sm text-gray-300">
                <MapPin className="w-4 h-4 text-[#00FF9C]" />
                Broadcasting from {currentLocation.location_name || 'Current Location'}
              </div>
            </div>
          )}

          <div className="flex justify-between text-xs text-gray-400">
            <span>{content.length}/280 characters</span>
            <span>Expires in 1 hour</span>
          </div>
        </div>

        <div className="flex gap-3">
          <Button variant="outline" onClick={onClose} className="flex-1">
            Cancel
          </Button>
          <Button 
            onClick={handleCreate}
            disabled={!content.trim() || isCreating}
            className="flex-1 bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90"
          >
            {isCreating ? 'Sending...' : 'Send Shout'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function ShoutMode() {
  const [shouts, setShouts] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [userHandle, setUserHandle] = useState(null);
  const [currentLocation, setCurrentLocation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [filter, setFilter] = useState('all');

  const fetchShouts = useCallback(async (location) => {
    try {
      if (!location) return;

      // Get all active shouts
      const now = new Date().toISOString();
      const allShouts = await ShoutMessage.filter({
        expires_at: { '$gt': now },
        is_active: { '$eq': true }
      }, '-created_date');

      // Filter shouts by proximity (basic filtering - in production would use geo queries)
      const nearbyShouts = allShouts.filter(shout => {
        if (!shout.location || !shout.location.latitude || !shout.location.longitude) {
          return false;
        }

        const distance = calculateDistance(
          location.latitude,
          location.longitude,
          shout.location.latitude,
          shout.location.longitude
        );

        return distance <= (shout.visibility_radius || 200);
      });

      setShouts(nearbyShouts);
    } catch (error) {
      console.error('Error fetching shouts:', error);
      toast.error('Failed to load nearby shouts');
    }
  }, []);

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371e3; // Earth's radius in meters
    const φ1 = lat1 * Math.PI/180;
    const φ2 = lat2 * Math.PI/180;
    const Δφ = (lat2-lat1) * Math.PI/180;
    const Δλ = (lon2-lon1) * Math.PI/180;

    const a = Math.sin(Δφ/2) * Math.sin(Δφ/2) +
              Math.cos(φ1) * Math.cos(φ2) *
              Math.sin(Δλ/2) * Math.sin(Δλ/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));

    return R * c;
  };

  const handleResponse = async (shoutId, response) => {
    try {
      const shout = await ShoutMessage.filter({ id: { '$eq': shoutId } });
      if (shout.length === 0) return;

      const existingResponses = shout[0].responses || [];
      const newResponse = {
        responder_email: currentUser.email,
        responder_handle: userHandle.handle,
        response: response,
        timestamp: new Date().toISOString()
      };

      const updatedResponses = [...existingResponses, newResponse];
      
      await ShoutMessage.update(shoutId, { responses: updatedResponses });
      
      // Optimistically update UI
      setShouts(prev => 
        prev.map(s => 
          s.id === shoutId 
            ? { ...s, responses: updatedResponses }
            : s
        )
      );
    } catch (error) {
      console.error('Error sending response:', error);
      throw error;
    }
  };

  const getCurrentLocation = () => {
    return new Promise((resolve, reject) => {
      if (!navigator.geolocation) {
        reject(new Error('Geolocation is not supported'));
        return;
      }

      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            latitude: position.coords.latitude,
            longitude: position.coords.longitude,
            location_name: 'Current Location'
          });
        },
        (error) => reject(error),
        { enableHighAccuracy: true, timeout: 10000, maximumAge: 300000 }
      );
    });
  };

  useEffect(() => {
    const init = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);

        const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
        if (handles.length > 0) {
          setUserHandle(handles[0]);
        }

        try {
          const location = await getCurrentLocation();
          setCurrentLocation(location);
          await fetchShouts(location);
        } catch (locationError) {
          console.error('Location error:', locationError);
          toast.error('Location access is needed to see nearby shouts');
        }
      } catch (error) {
        console.error('Error initializing ShoutMode:', error);
      } finally {
        setIsLoading(false);
      }
    };

    init();
  }, [fetchShouts]);

  const handleRefresh = async () => {
    if (currentLocation) {
      await fetchShouts(currentLocation);
      toast.success('Refreshed nearby shouts');
    }
  };

  const filteredShouts = shouts.filter(shout => {
    if (filter === 'all') return true;
    return shout.shout_type === filter;
  });

  if (isLoading) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <div className="text-center py-20">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-4 border-[#00FF9C] border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-400">Loading nearby shouts...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-md mx-auto min-h-screen">
      <CreateShoutDialog
        isOpen={isCreateModalOpen}
        onClose={() => setIsCreateModalOpen(false)}
        onShoutCreated={() => fetchShouts(currentLocation)}
        currentLocation={currentLocation}
      />

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="space-y-6"
      >
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Volume2 className="w-8 h-8 text-[#00FF9C]" />
              ShoutMode
            </h1>
            <p className="text-gray-400 text-sm mt-1">
              {currentLocation ? 'Broadcasting to nearby users' : 'Location needed for shouts'}
            </p>
          </div>
          <div className="flex gap-2">
            <Button 
              variant="outline" 
              size="icon"
              onClick={handleRefresh}
              className="border-white/20"
            >
              <RefreshCw className="w-4 h-4" />
            </Button>
            {userHandle && currentLocation && (
              <Button onClick={() => setIsCreateModalOpen(true)} className="bg-[#00FF9C] text-black">
                <Plus className="w-4 h-4 mr-2" />
                Shout
              </Button>
            )}
          </div>
        </div>

        {/* Filters */}
        <div className="flex gap-2 overflow-x-auto pb-2">
          {[
            { id: 'all', label: 'All', icon: MessageCircle },
            { id: 'general', label: 'General', icon: MessageCircle },
            { id: 'event', label: 'Events', icon: Calendar },
            { id: 'question', label: 'Questions', icon: HelpCircle },
            { id: 'announcement', label: 'News', icon: Megaphone }
          ].map(filterOption => {
            const Icon = filterOption.icon;
            return (
              <Button
                key={filterOption.id}
                variant={filter === filterOption.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter(filterOption.id)}
                className={`whitespace-nowrap ${
                  filter === filterOption.id 
                    ? 'bg-[#00FF9C] text-black' 
                    : 'border-white/20 text-gray-400 hover:text-white'
                }`}
              >
                <Icon className="w-3 h-3 mr-1" />
                {filterOption.label}
              </Button>
            );
          })}
        </div>

        {/* Shouts List */}
        <AnimatePresence mode="popLayout">
          {filteredShouts.length > 0 ? (
            <div className="space-y-4">
              {filteredShouts.map(shout => (
                <ShoutCard
                  key={shout.id}
                  shout={shout}
                  currentUser={currentUser}
                  onRespond={handleResponse}
                />
              ))}
            </div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-16 border-2 border-dashed border-white/10 rounded-xl"
            >
              <Megaphone className="w-12 h-12 text-gray-600 mx-auto mb-4" />
              <h3 className="font-bold text-white mb-2">No Shouts Nearby</h3>
              <p className="text-gray-400 text-sm mb-6">
                {currentLocation 
                  ? 'Be the first to start the conversation in your area!'
                  : 'Enable location access to see and send shouts'
                }
              </p>
              {userHandle && currentLocation && (
                <Button onClick={() => setIsCreateModalOpen(true)} className="bg-[#00FF9C] text-black">
                  <Plus className="w-4 h-4 mr-2" />
                  Send First Shout
                </Button>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </div>
  );
}