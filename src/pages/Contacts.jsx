import React, { useState, useEffect, useCallback } from 'react';
import { Connection } from '@/entities/Connection';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { 
  Users, Brain, MoreVertical, Calendar
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { organizeContacts } from '@/functions/organizeContacts';
import ContactMemoryCard from '../components/ContactMemoryCard';
import { groupBy } from 'lodash';
import { format, isThisWeek, isToday, parseISO } from 'date-fns';

const ConnectionTimeline = ({ connections, currentUser, onSelectContact }) => {
  const groupedConnections = groupBy(connections, conn => {
    const date = parseISO(conn.created_date);
    if (isToday(date)) return 'Today';
    if (isThisWeek(date)) return 'This Week';
    return format(date, 'MMMM yyyy');
  });

  const timelineOrder = Object.keys(groupedConnections).sort((a, b) => {
    if (a === 'Today') return -1;
    if (b === 'Today') return 1;
    if (a === 'This Week') return -1;
    if (b === 'This Week') return 1;
    return new Date(b) - new Date(a);
  });
  
  return (
    <div className="space-y-6">
      {timelineOrder.map(dateGroup => (
        <div key={dateGroup}>
          <div className="flex items-center gap-3 mb-3">
            <Calendar className="w-5 h-5 text-gray-500"/>
            <h3 className="font-bold text-lg text-white">{dateGroup}</h3>
          </div>
          <div className="space-y-3">
            {groupedConnections[dateGroup].map(conn => {
              const otherUserHandle = conn.initiator_email === currentUser.email ? conn.target_handle : conn.initiator_handle;
              const initials = otherUserHandle.substring(0, 2).toUpperCase();
              
              return (
                <motion.div
                    key={conn.id}
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    whileHover={{ scale: 1.01 }}
                    onClick={() => onSelectContact(conn)}
                >
                  <Card className="bg-white/5 border-white/10 cursor-pointer hover:border-white/20 transition-all">
                      <CardContent className="p-3 flex items-center justify-between">
                          <div className="flex items-center gap-3">
                              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center font-bold">
                                  {initials}
                              </div>
                              <div>
                                  <h4 className="font-bold text-white">@{otherUserHandle}</h4>
                                  <p className="text-sm text-gray-400 capitalize">
                                    {conn.metadata?.event_name || `Met via ${conn.connection_type.replace('_', ' ')}`}
                                  </p>
                              </div>
                          </div>
                          <Button size="icon" variant="ghost"><MoreVertical className="w-4 h-4" /></Button>
                      </CardContent>
                  </Card>
                </motion.div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  );
};


export default function ContactsPage() {
    const [connections, setConnections] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [isOrganizing, setIsOrganizing] = useState(false);
    const [selectedContact, setSelectedContact] = useState(null);

    const fetchData = useCallback(async (user) => {
        if (!user) return;
        setIsLoading(true);
        try {
            const userConnections = await Connection.filter({
                '$or': [
                    { initiator_email: { '$eq': user.email } },
                    { target_email: { '$eq': user.email } }
                ]
            }, '-created_date');
            setConnections(userConnections);
        } catch (error) {
            toast.error("Failed to load contacts.");
        } finally {
            setIsLoading(false);
        }
    }, []);

    useEffect(() => {
        const init = async () => {
            try {
                const user = await User.me();
                setCurrentUser(user);
                fetchData(user);
            } catch (e) {
                // Not logged in
            }
        };
        init();
    }, [fetchData]);

    const handleOrganize = async () => {
        setIsOrganizing(true);
        try {
            const result = await organizeContacts();
            if (result.data.success) {
                toast.success(`Organized ${result.data.total_connections} contacts into ${result.data.groups.length} groups!`);
                // In a real app, we'd fetch and display these groups
            } else {
                throw new Error(result.data.error || 'AI organization failed.');
            }
        } catch (error) {
            toast.error(error.message);
        } finally {
            setIsOrganizing(false);
        }
    };

    if (isLoading) {
        return <div className="p-6 text-center">Loading timeline...</div>;
    }

    return (
        <div className="p-6 max-w-4xl mx-auto flex gap-8">
            {/* Main content */}
            <div className="flex-1 space-y-8">
                <div className="flex justify-between items-center">
                    <h1 className="text-3xl font-black text-white">Memory Timeline</h1>
                    <Button onClick={handleOrganize} disabled={isOrganizing} className="bg-purple-600 hover:bg-purple-700">
                        <Brain className={`w-4 h-4 mr-2 ${isOrganizing ? 'animate-pulse' : ''}`} />
                        {isOrganizing ? 'Organizing...' : 'AI Organize'}
                    </Button>
                </div>
                
                {currentUser && connections.length > 0 ? (
                  <ConnectionTimeline 
                    connections={connections}
                    currentUser={currentUser}
                    onSelectContact={setSelectedContact}
                  />
                ) : (
                  <div className="text-center py-20 border-2 border-dashed border-white/10 rounded-xl">
                      <Users className="w-12 h-12 text-gray-600 mx-auto mb-4"/>
                      <h3 className="font-bold text-white">Your Timeline is Empty</h3>
                      <p className="text-gray-400">Start making connections to see your memory timeline.</p>
                  </div>
                )}
            </div>

            {/* Memory Vault Side Panel */}
            <AnimatePresence>
            {selectedContact && currentUser && (
                <motion.div 
                    initial={{ opacity: 0, x: 50 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 50 }}
                    className="w-full md:w-2/5 sticky top-6"
                    style={{ maxHeight: 'calc(100vh - 48px)' }}
                >
                    <ContactMemoryCard
                        connection={selectedContact}
                        currentUser={currentUser}
                        onClose={() => setSelectedContact(null)}
                    />
                </motion.div>
            )}
            </AnimatePresence>
        </div>
    );
}