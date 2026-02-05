
import React, { useState, useEffect, useCallback } from 'react';
import { EphemeralConnection } from '@/entities/EphemeralConnection';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Clock, Shield, Heart, X, Check, AlertTriangle, MessageCircle } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const EphemeralConnectionCard = ({ connection, currentUserEmail, onAction, onLockIn, onBlock }) => {
  const isInitiator = connection.initiator_email === currentUserEmail;
  const otherUser = isInitiator ? 
    { email: connection.target_email, handle: connection.target_handle } :
    { email: connection.initiator_email, handle: connection.initiator_handle };

  const getStatusColor = (status) => {
    const colors = {
      pending: 'bg-yellow-100 text-yellow-800',
      mutual_interest: 'bg-blue-100 text-blue-800', 
      locked_in: 'bg-green-100 text-green-800',
      expired: 'bg-gray-100 text-gray-800',
      blocked: 'bg-red-100 text-red-800'
    };
    return colors[status] || colors.pending;
  };

  const timeLeft = connection.expires_at ? 
    formatDistanceToNow(new Date(connection.expires_at), { addSuffix: true }) : null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      layout
    >
      <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center font-bold">
                {otherUser.handle.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="font-bold text-white">@{otherUser.handle}</h3>
                <p className="text-sm text-gray-400">{connection.connection_context?.location || 'Unknown location'}</p>
              </div>
            </div>
            <Badge className={getStatusColor(connection.status)}>
              {connection.status.replace('_', ' ')}
            </Badge>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {timeLeft && connection.status !== 'expired' && (
            <div className="flex items-center gap-2 text-sm text-gray-400">
              <Clock className="w-4 h-4" />
              <span>Expires {timeLeft}</span>
            </div>
          )}

          {connection.safety_flags?.length > 0 && (
            <div className="flex items-center gap-2 p-2 bg-red-500/20 rounded-lg">
              <AlertTriangle className="w-4 h-4 text-red-400" />
              <span className="text-sm text-red-400">AI flagged potential safety concerns</span>
            </div>
          )}

          {connection.status === 'pending' && !isInitiator && (
            <div className="flex gap-2">
              <Button 
                onClick={() => onAction(connection.id, 'accept')}
                className="flex-1 bg-green-600 hover:bg-green-700"
              >
                <Heart className="w-4 h-4 mr-2" />
                Show Interest
              </Button>
              <Button 
                onClick={() => onAction(connection.id, 'decline')}
                variant="outline" 
                className="flex-1"
              >
                <X className="w-4 h-4 mr-2" />
                Decline
              </Button>
            </div>
          )}

          {connection.status === 'mutual_interest' && (
            <div className="space-y-2">
              <p className="text-sm text-green-400">🎉 Mutual interest! You can now chat and decide to connect permanently.</p>
              <div className="flex gap-2">
                <Button 
                  onClick={() => onLockIn(connection.id)} // Using new onLockIn prop
                  className="flex-1 bg-[#00FF9C] text-black"
                >
                  <Check className="w-4 h-4 mr-2" />
                  Lock In Connection
                </Button>
                <Button 
                  onClick={() => onAction(connection.id, 'chat')}
                  variant="outline"
                  className="flex-1"
                >
                  <MessageCircle className="w-4 h-4 mr-2" />
                  Chat
                </Button>
              </div>
            </div>
          )}

          {connection.status === 'locked_in' && (
            <div className="p-3 bg-green-500/20 rounded-lg">
              <p className="text-sm text-green-400">✅ Permanent connection established! This person is now in your network.</p>
            </div>
          )}
          {/* Note: onBlock is provided as a prop but not explicitly used in the current UI logic of the card. */}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default function EphemeralConnections() {
  const [connections, setConnections] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchData = useCallback(async () => {
    try {
      const user = await User.me();
      setCurrentUser(user);

      const userConnections = await EphemeralConnection.filter({
        '$or': [
          { initiator_email: { '$eq': user.email } },
          { target_email: { '$eq': user.email } }
        ]
      }, '-created_date');

      setConnections(userConnections);
    } catch (error) {
      toast.error("Failed to load ephemeral connections.");
    } finally {
      setIsLoading(false);
    }
  }, []); // `setCurrentUser` and `setConnections` are stable, `User` and `EphemeralConnection` are imports.

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleLockIn = async (connectionId) => {
    try {
      await EphemeralConnection.update(connectionId, { 
        status: 'locked_in',
        mutual_lock_in: true // Keep mutual_lock_in for consistency with previous 'lock_in' action
      });
      toast.success("Connection Locked In! 🔒");
      fetchData(); // Refresh list
    } catch (error) {
      toast.error("Failed to lock in connection.");
    }
  };

  const handleBlock = async (connectionId) => {
    try {
      await EphemeralConnection.update(connectionId, { status: 'blocked' });
      toast.warning("Connection Blocked.");
      fetchData(); // Refresh list
    } catch (error) {
      toast.error("Failed to block connection.");
    }
  };

  const handleAction = async (connectionId, action) => {
    try {
      switch (action) {
        case 'accept':
          await EphemeralConnection.update(connectionId, { status: 'mutual_interest' });
          toast.success("Interest shown! 💖");
          break;
        case 'decline':
          await EphemeralConnection.update(connectionId, { status: 'expired' });
          toast.info("Connection declined.");
          break;
        case 'chat':
          // In a real app, this would open a chat interface
          toast.info("Chat feature coming soon!");
          break;
        // The 'lock_in' action is now handled by handleLockIn directly from the card
      }
      
      // Refresh connections
      fetchData(); // Call fetchData to refresh the list instead of full page reload
    } catch (error) {
      toast.error("Action failed. Please try again.");
    }
  };

  if (isLoading) {
    return <div className="p-6 text-center text-gray-400">Loading connections...</div>;
  }

  // These filters are kept for the header summary but connections.map will render all connections as per outline
  const activeConnections = connections.filter(c => c.status !== 'expired' && c.status !== 'blocked');
  const pendingConnections = activeConnections.filter(c => c.status === 'pending');

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center gap-4 mb-2">
          <div className="w-12 h-12 bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-2xl flex items-center justify-center">
            <Shield className="w-6 h-6 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-black text-white">Ephemeral Connections</h1>
            <p className="text-gray-400">Safe, temporary connections that can become permanent</p>
          </div>
        </div>
        
        <div className="flex gap-4 text-sm">
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-yellow-400 rounded-full"></div>
            <span className="text-gray-400">{pendingConnections.length} pending</span>
          </div>
          <div className="flex items-center gap-2">
            <div className="w-3 h-3 bg-green-400 rounded-full"></div>
            <span className="text-gray-400">{activeConnections.filter(c => c.status === 'locked_in').length} permanent</span>
          </div>
        </div>
      </motion.div>

      <AnimatePresence>
        {connections.length === 0 ? ( // Changed condition to connections.length as per outline
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="text-center py-20 border-2 border-dashed border-white/10 rounded-2xl"
          >
            <Shield className="w-16 h-16 text-gray-600 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">No Ephemeral Connections</h3>
            <p className="text-gray-500">Start connecting in Drop Mode to create safe, temporary connections.</p>
          </motion.div>
        ) : (
          <div className="space-y-4">
            {connections.map((conn) => ( // Using connections.map as per outline
              <EphemeralConnectionCard
                key={conn.id}
                connection={conn}
                currentUserEmail={currentUser.email}
                onAction={handleAction}
                onLockIn={() => handleLockIn(conn.id)}
                onBlock={() => handleBlock(conn.id)}
              />
            ))}
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
