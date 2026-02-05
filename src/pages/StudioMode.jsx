import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Event } from '@/entities/Event';
import { CreatorProfile } from '@/entities/CreatorProfile';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { 
  Video, Users, Calendar, Play, Pause, Mic, Camera, Monitor, Settings, TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const StreamingCard = ({ isLive, viewers, onToggleStream }) => (
  <Card className={`${isLive ? 'bg-gradient-to-br from-red-500/20 to-pink-500/20 border-red-500/50' : 'bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10'}`}>
    <CardHeader>
      <CardTitle className="flex items-center gap-3">
        <div className={`w-3 h-3 rounded-full ${isLive ? 'bg-red-500 animate-pulse' : 'bg-gray-500'}`} />
        {isLive ? 'LIVE NOW' : 'Stream Offline'}
        {isLive && <Badge className="bg-red-500/20 text-red-400">{viewers} viewers</Badge>}
      </CardTitle>
    </CardHeader>
    <CardContent>
      <div className="space-y-4">
        <div className="aspect-video bg-black rounded-lg flex items-center justify-center">
          {isLive ? (
            <div className="text-center">
              <Play className="w-12 h-12 text-white mx-auto mb-2" />
              <p className="text-white">Broadcasting Live</p>
            </div>
          ) : (
            <div className="text-center">
              <Monitor className="w-12 h-12 text-gray-500 mx-auto mb-2" />
              <p className="text-gray-500">Stream Preview</p>
            </div>
          )}
        </div>
        
        <div className="flex gap-2">
          <Button 
            onClick={onToggleStream}
            className={isLive ? 'bg-red-600 hover:bg-red-700' : 'bg-green-600 hover:bg-green-700'}
          >
            {isLive ? <Pause className="w-4 h-4 mr-2" /> : <Play className="w-4 h-4 mr-2" />}
            {isLive ? 'End Stream' : 'Go Live'}
          </Button>
          <Button variant="outline" size="sm">
            <Settings className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </CardContent>
  </Card>
);

const EventCard = ({ event, onEdit, onDelete }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h4 className="font-bold text-white">{event.title}</h4>
          <p className="text-sm text-gray-400">{event.event_type}</p>
        </div>
        <Badge className={event.status === 'published' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}>
          {event.status}
        </Badge>
      </div>
      
      <div className="space-y-2 text-sm text-gray-400 mb-4">
        {event.datetime?.start_date && (
          <div className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            {new Date(event.datetime.start_date).toLocaleDateString()}
          </div>
        )}
        {event.location?.venue_name && (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            {event.location.venue_name}
          </div>
        )}
        {event.attendees && (
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            {event.attendees.length} attendees
          </div>
        )}
      </div>
      
      <div className="flex gap-2">
        <Button onClick={() => onEdit(event)} size="sm" variant="outline">Edit</Button>
        <Button onClick={() => onDelete(event.id)} size="sm" variant="outline" className="text-red-400 border-red-400/50">Delete</Button>
      </div>
    </CardContent>
  </Card>
);

export default function StudioMode() {
  const [user, setUser] = useState(null);
  const [creatorProfile, setCreatorProfile] = useState(null);
  const [events, setEvents] = useState([]);
  const [isLive, setIsLive] = useState(false);
  const [viewers, setViewers] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [newEventTitle, setNewEventTitle] = useState('');
  const [showCreateEvent, setShowCreateEvent] = useState(false);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);
      
      // Get or create creator profile
      let profiles = await CreatorProfile.filter({ user_email: { '$eq': currentUser.email } });
      if (profiles.length === 0) {
        const profile = await CreatorProfile.create({
          handle_id: 'default',
          user_email: currentUser.email,
          creator_type: 'other'
        });
        setCreatorProfile(profile);
      } else {
        setCreatorProfile(profiles[0]);
      }
      
      // Get user's events
      const userEvents = await Event.filter({ organizer_email: { '$eq': currentUser.email } });
      setEvents(userEvents);
      
    } catch (err) {
      toast.error('Failed to load studio data.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  useEffect(() => {
    // Simulate live viewer updates
    if (isLive) {
      const interval = setInterval(() => {
        setViewers(prev => prev + Math.floor(Math.random() * 3) - 1);
      }, 3000);
      return () => clearInterval(interval);
    }
  }, [isLive]);

  const toggleStream = () => {
    setIsLive(!isLive);
    if (!isLive) {
      setViewers(Math.floor(Math.random() * 20) + 5);
      toast.success('Going live! Your stream is now broadcasting.');
    } else {
      setViewers(0);
      toast.success('Stream ended successfully.');
    }
  };

  const createEvent = async () => {
    if (!newEventTitle.trim()) return;
    
    try {
      await Event.create({
        title: newEventTitle,
        organizer_email: user.email,
        organizer_handle: user.email.split('@')[0],
        event_type: 'networking',
        description: 'A networking event created through Studio Mode'
      });
      
      setNewEventTitle('');
      setShowCreateEvent(false);
      fetchData();
      toast.success('Event created successfully!');
    } catch (err) {
      toast.error('Failed to create event.');
    }
  };

  const deleteEvent = async (eventId) => {
    try {
      await Event.delete(eventId);
      fetchData();
      toast.success('Event deleted.');
    } catch (err) {
      toast.error('Failed to delete event.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Studio..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Video className="text-purple-500" />
            Studio Mode
          </h1>
          <p className="text-gray-400 mt-2">Create content, manage events, and engage with your audience</p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2">
            <StreamingCard 
              isLive={isLive} 
              viewers={viewers} 
              onToggleStream={toggleStream} 
            />
          </div>
          
          <div className="space-y-4">
            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Quick Stats</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-gray-400">Total Events</span>
                  <span className="text-white font-bold">{events.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Revenue</span>
                  <span className="text-[#00FF9C] font-bold">${creatorProfile?.fan_stats?.revenue_total || 0}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Fans</span>
                  <span className="text-white font-bold">{creatorProfile?.fan_stats?.total_fans || 0}</span>
                </div>
              </CardContent>
            </Card>

            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Creator Tools</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button className="w-full justify-start" variant="ghost">
                  <Camera className="w-4 h-4 mr-2" />
                  Upload Content
                </Button>
                <Button className="w-full justify-start" variant="ghost">
                  <Mic className="w-4 h-4 mr-2" />
                  Record Audio
                </Button>
                <Button className="w-full justify-start" variant="ghost">
                  <TrendingUp className="w-4 h-4 mr-2" />
                  Analytics
                </Button>
              </CardContent>
            </Card>
          </div>
        </div>

        <Tabs defaultValue="events" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/5">
            <TabsTrigger value="events">Events</TabsTrigger>
            <TabsTrigger value="content">Content</TabsTrigger>
            <TabsTrigger value="audience">Audience</TabsTrigger>
          </TabsList>

          <TabsContent value="events">
            <div className="flex justify-between items-center mb-6">
              <h2 className="text-xl font-bold text-white">Your Events</h2>
              <Dialog open={showCreateEvent} onOpenChange={setShowCreateEvent}>
                <DialogTrigger asChild>
                  <Button className="bg-[#00FF9C] text-black">
                    <Calendar className="w-4 h-4 mr-2" />
                    Create Event
                  </Button>
                </DialogTrigger>
                <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
                  <DialogHeader>
                    <DialogTitle>Create New Event</DialogTitle>
                  </DialogHeader>
                  <div className="space-y-4">
                    <Input
                      placeholder="Event Title"
                      value={newEventTitle}
                      onChange={(e) => setNewEventTitle(e.target.value)}
                      className="bg-white/5 border-white/20"
                    />
                    <Button onClick={createEvent} className="w-full bg-[#00FF9C] text-black">
                      Create Event
                    </Button>
                  </div>
                </DialogContent>
              </Dialog>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {events.map(event => (
                <EventCard 
                  key={event.id} 
                  event={event} 
                  onEdit={(e) => toast.info('Event editing coming soon!')}
                  onDelete={deleteEvent}
                />
              ))}
            </div>

            {events.length === 0 && (
              <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                <Calendar className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white">No events yet</h3>
                <p className="text-gray-400">Create your first event to start building your audience!</p>
              </div>
            )}
          </TabsContent>

          <TabsContent value="content">
            <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
              <Video className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white">Content Library</h3>
              <p className="text-gray-400">Upload and manage your videos, images, and other content</p>
              <Button className="mt-4 bg-[#00FF9C] text-black">
                Upload Content
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="audience">
            <div className="text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
              <Users className="w-16 h-16 text-gray-600 mx-auto mb-4" />
              <h3 className="text-xl font-bold text-white">Audience Insights</h3>
              <p className="text-gray-400">Track engagement and growth metrics</p>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}