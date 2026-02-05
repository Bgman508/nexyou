
import React, { useState, useEffect, useCallback } from 'react';
import { Conversation } from '@/entities/Conversation';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { RefreshCw, AlertCircle, MessageCircle, Zap, QrCode } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate, Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { formatDistanceToNow } from 'date-fns';
import { useSafeAsync, useRequestDeduplication } from '../components/OptimizedComponent';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const ConversationItem = ({ conversation, currentUserEmail }) => {
    const navigate = useNavigate();

    const otherParticipantIndex = conversation.participant_emails.findIndex(email => email !== currentUserEmail);
    const otherParticipantHandle = conversation.participant_handles[otherParticipantIndex] || '...';
    const otherParticipantAvatar = conversation.participant_avatars?.[otherParticipantIndex];

    const isUnread = conversation.unread_by === currentUserEmail;
    const initials = otherParticipantHandle.substring(0, 2).toUpperCase();

    const handleClick = useCallback(() => {
        navigate(createPageUrl(`Chat?id=${conversation.id}`));
    }, [conversation.id, navigate]);

    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, x: -50 }}
            layout
            whileHover={{ scale: 1.02 }}
            className="cursor-pointer"
            onClick={handleClick}
        >
            <Card className={`bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border transition-all duration-300 ${isUnread ? 'border-[#00FF9C]/50' : 'border-white/10 hover:border-white/20'}`}>
                <CardContent className="p-4 flex items-center gap-4">
                    <div className="relative">
                        <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center font-bold text-lg">
                            {otherParticipantAvatar ? (
                                <img 
                                    src={otherParticipantAvatar} 
                                    alt={otherParticipantHandle} 
                                    className="w-full h-full rounded-full object-cover" 
                                />
                            ) : (
                                <span>{initials}</span>
                            )}
                        </div>
                        {isUnread && (
                            <div className="absolute top-0 right-0 w-3 h-3 bg-[#00FF9C] rounded-full border-2 border-[#1A1A1A]"></div>
                        )}
                    </div>
                    <div className="flex-1 overflow-hidden">
                        <div className="flex justify-between items-start">
                            <p className="font-bold text-white truncate">@{otherParticipantHandle}</p>
                            {conversation.last_message_timestamp && (
                                <p className="text-xs text-gray-500 flex-shrink-0 ml-2">
                                    {formatDistanceToNow(new Date(conversation.last_message_timestamp), { addSuffix: true })}
                                </p>
                            )}
                        </div>
                        <p className={`text-sm truncate ${isUnread ? 'text-white font-medium' : 'text-gray-400'}`}>
                            {conversation.last_message_content || 'No messages yet...'}
                        </p>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default function Inbox() {
    const [conversations, setConversations] = useState([]);
    const [currentUser, setCurrentUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    
    const safeAsync = useSafeAsync();
    const dedupedRequest = useRequestDeduplication();

    const fetchData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        
        const { data, error: apiError } = await safeAsync(async () => {
            const user = await dedupedRequest('user', User.me);
            if (!user) throw new Error("Please log in to view your messages.");
            
            const userConversations = await dedupedRequest(`conversations-${user.email}`, () => 
                Conversation.filter({
                    participant_emails: { '$in': [user.email] }
                }, '-last_message_timestamp')
            );
            
            return { user, conversations: userConversations };
        });

        if (apiError) {
            setError(apiError.message || "Failed to load your inbox.");
            console.error("Fetch conversations error:", apiError);
        } else if (data) {
            setCurrentUser(data.user);
            setConversations(data.conversations || []);
        }
        
        setIsLoading(false);
    }, [safeAsync, dedupedRequest]);

    useEffect(() => {
        fetchData();
    }, [fetchData]);

    if (isLoading) {
        return <LoadingSpinner centered size="lg" text="Loading Messages..." />;
    }

    if (error) {
        return (
            <ErrorBoundary>
                <div className="p-6 text-center">
                    <AlertCircle className="mx-auto h-12 w-12 mb-4 text-red-400" />
                    <h3 className="text-lg font-semibold mb-2 text-white">Unable to Load Inbox</h3>
                    <p className="text-gray-400 mb-6">{error}</p>
                    <Button onClick={fetchData} variant="outline" className="border-white/20 text-white hover:bg-white/10">
                        <RefreshCw className="mr-2 h-4 w-4"/>
                        Try Again
                    </Button>
                </div>
            </ErrorBoundary>
        );
    }

    return (
        <ErrorBoundary>
            <div className="p-6 max-w-2xl mx-auto">
                <motion.h1 
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    className="text-3xl font-black tracking-tight text-left bg-gradient-to-r from-white to-gray-300 bg-clip-text text-transparent mb-8"
                >
                    Messages
                </motion.h1>

                <AnimatePresence>
                    {conversations.length > 0 ? (
                        <div className="space-y-4">
                            {conversations.map((convo) => (
                                <ConversationItem 
                                    key={convo.id} 
                                    conversation={convo} 
                                    currentUserEmail={currentUser?.email} 
                                />
                            ))}
                        </div>
                    ) : (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="text-center py-16 border-2 border-dashed border-white/10 rounded-2xl"
                        >
                            <MessageCircle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                            <h3 className="text-xl font-semibold mb-2 text-white">No conversations yet</h3>
                            <p className="text-gray-400 mb-6">Start connecting with people to begin chatting!</p>
                            <div className="space-y-3">
                                <Link to={createPageUrl('DropMode')}>
                                    <Button className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
                                        <Zap className="w-4 h-4 mr-2" />
                                        Enter Drop Mode
                                    </Button>
                                </Link>
                                <Link to={createPageUrl('PublicProfile')}>
                                    <Button variant="outline" className="text-white border-white/20 bg-transparent hover:bg-white/10">
                                        <QrCode className="w-4 h-4 mr-2" />
                                        Share Your Profile
                                    </Button>
                                </Link>
                            </div>
                        </motion.div>
                    )}
                </AnimatePresence>
            </div>
        </ErrorBoundary>
    );
}
