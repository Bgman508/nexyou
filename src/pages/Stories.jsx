import React, { useState, useEffect, useCallback } from 'react';
import { ConnectionStory } from '@/entities/ConnectionStory';
import { Connection } from '@/entities/Connection';
import { User } from '@/entities/User';
import { X, Eye
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';

const StoryViewer = ({ stories, userHandle, onNextUser, onPrevUser, onClose }) => {
  const [currentStoryIndex, setCurrentStoryIndex] = useState(0);
  const story = stories[currentStoryIndex];

  useEffect(() => {
    if (stories.length === 0) return;
    const timer = setTimeout(() => {
      if (currentStoryIndex < stories.length - 1) {
        setCurrentStoryIndex(prev => prev + 1);
      } else {
        onNextUser();
      }
    }, 5000); // 5 second timer per story
    return () => clearTimeout(timer);
  }, [currentStoryIndex, stories, onNextUser]);

  const handleNextStory = () => {
    if (currentStoryIndex < stories.length - 1) {
      setCurrentStoryIndex(prev => prev + 1);
    } else {
      onNextUser();
    }
  };

  const handlePrevStory = () => {
    if (currentStoryIndex > 0) {
      setCurrentStoryIndex(prev => prev - 1);
    } else {
      onPrevUser();
    }
  };

  return (
    <div className="fixed inset-0 bg-black/90 z-50 flex flex-col items-center justify-center" onClick={handleNextStory}>
      <div className="absolute top-4 left-4 right-4 z-20">
        <div className="flex gap-1">
          {stories.map((s, index) => (
            <div key={s.id} className="h-1 flex-1 bg-white/30 rounded-full">
              <motion.div
                initial={{ width: '0%' }}
                animate={{ width: index < currentStoryIndex ? '100%' : (index === currentStoryIndex ? '100%' : '0%') }}
                transition={{ duration: index === currentStoryIndex ? 5 : 0 }}
                className="h-full bg-white rounded-full"
              />
            </div>
          ))}
        </div>
        <div className="flex items-center justify-between mt-2 text-white">
          <p className="font-bold">@{userHandle}</p>
          <button onClick={(e) => { e.stopPropagation(); onClose(); }}><X /></button>
        </div>
      </div>
      
      {/* Navigation areas */}
      <div className="absolute left-0 top-0 bottom-0 w-1/3 z-10" onClick={(e) => {e.stopPropagation(); handlePrevStory();}} />
      <div className="absolute right-0 top-0 bottom-0 w-1/3 z-10" onClick={(e) => {e.stopPropagation(); handleNextStory();}} />

      <motion.div
        key={story.id}
        initial={{ opacity: 0.8, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="w-full max-w-md aspect-[9/16] bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-lg flex items-center justify-center p-8 text-center"
        style={{ backgroundColor: story.background_color }}
      >
        {story.content_type === 'text' ? (
          <p className="text-white text-3xl font-bold">{story.content}</p>
        ) : (
          <img src={story.content} alt="Story" className="w-full h-full object-cover rounded-lg" />
        )}
      </motion.div>
    </div>
  );
};

export default function StoriesPage() {
  const [storiesByUser, setStoriesByUser] = useState({});
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [viewingUserHandle, setViewingUserHandle] = useState(null);
  
  const fetchStories = useCallback(async (user) => {
    if (!user) return;
    setIsLoading(true);
    try {
      const recentConnections = await Connection.filter({
        '$or': [
          { initiator_email: { '$eq': user.email } },
          { target_email: { '$eq': user.email } }
        ],
        // created_date > 72 hours ago
      });
      const connectedEmails = new Set(recentConnections.flatMap(c => [c.initiator_email, c.target_email]));
      
      const allStories = await ConnectionStory.filter({
        user_email: { '$in': Array.from(connectedEmails) },
        is_active: { '$eq': true },
        // expires_at > now
      }, '-created_date');
      
      const groupedStories = allStories.reduce((acc, story) => {
        if (!acc[story.user_handle]) {
          acc[story.user_handle] = [];
        }
        acc[story.user_handle].push(story);
        return acc;
      }, {});

      setStoriesByUser(groupedStories);
    } catch (error) {
      toast.error('Failed to load stories');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const init = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        fetchStories(user);
      } catch {
        toast.error("You must be logged in to view stories");
        setIsLoading(false);
      }
    };
    init();
  }, [fetchStories]);

  const userHandlesWithStories = Object.keys(storiesByUser);
  const viewingUserIndex = viewingUserHandle ? userHandlesWithStories.indexOf(viewingUserHandle) : -1;

  const openNextUser = () => {
    if (viewingUserIndex < userHandlesWithStories.length - 1) {
      setViewingUserHandle(userHandlesWithStories[viewingUserIndex + 1]);
    } else {
      setViewingUserHandle(null);
    }
  };

  const openPrevUser = () => {
    if (viewingUserIndex > 0) {
      setViewingUserHandle(userHandlesWithStories[viewingUserIndex - 1]);
    } else {
      setViewingUserHandle(null);
    }
  };

  return (
    <div className="p-6 max-w-2xl mx-auto">
      <AnimatePresence>
        {viewingUserHandle && (
          <StoryViewer
            stories={storiesByUser[viewingUserHandle]}
            userHandle={viewingUserHandle}
            onNextUser={openNextUser}
            onPrevUser={openPrevUser}
            onClose={() => setViewingUserHandle(null)}
          />
        )}
      </AnimatePresence>

      <div className="flex justify-between items-center mb-8">
        <h1 className="text-3xl font-black text-white">Stories</h1>
        {/* Add Story creation dialog here */}
      </div>

      <div className="flex gap-4 overflow-x-auto pb-4">
        {userHandlesWithStories.map(handle => (
          <div key={handle} className="flex flex-col items-center gap-2 cursor-pointer" onClick={() => setViewingUserHandle(handle)}>
            <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] p-0.5">
              <div className="bg-[#1A1A1A] rounded-full w-full h-full flex items-center justify-center font-bold">
                {handle.substring(0,2).toUpperCase()}
              </div>
            </div>
            <p className="text-xs text-white">@{handle}</p>
          </div>
        ))}
      </div>

      {userHandlesWithStories.length === 0 && !isLoading && (
        <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-xl">
          <Eye className="w-12 h-12 text-gray-600 mx-auto mb-4" />
          <h3 className="font-bold text-white mb-2">No Stories Available</h3>
          <p className="text-gray-400">Stories from your recent connections will appear here.</p>
        </div>
      )}
    </div>
  );
}