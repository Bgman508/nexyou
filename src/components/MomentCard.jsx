import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Heart, MessageCircle, MapPin } from 'lucide-react';
import { motion } from 'framer-motion';
import { formatDistanceToNow } from 'date-fns';

export default function MomentCard({ moment }) {
    const typeColors = {
        status: 'bg-blue-100 text-blue-800',
        location: 'bg-green-100 text-green-800',
        achievement: 'bg-purple-100 text-purple-800',
        question: 'bg-yellow-100 text-yellow-800',
        event: 'bg-pink-100 text-pink-800'
    };

    const handleReaction = () => {
        // In a real app, this would update the moment with a reaction
        console.log('Reacted to moment:', moment.id);
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            whileHover={{ y: -2 }}
            className="w-32 flex-shrink-0"
        >
            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 h-56 relative overflow-hidden">
                <CardContent className="p-3 h-full flex flex-col">
                    {/* User Avatar */}
                    <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] flex items-center justify-center mb-2">
                        <span className="text-xs font-bold text-black">
                            {moment.user_handle.charAt(0).toUpperCase()}
                        </span>
                    </div>

                    {/* Content */}
                    <div className="flex-1 mb-3">
                        <p className="text-white text-sm leading-tight mb-2">
                            {moment.content}
                        </p>
                        
                        {moment.location && (
                            <div className="flex items-center gap-1 text-xs text-gray-400 mb-2">
                                <MapPin className="w-3 h-3" />
                                <span>{moment.location.place_name}</span>
                            </div>
                        )}

                        <Badge className={`text-xs ${typeColors[moment.moment_type] || 'bg-gray-100 text-gray-800'}`}>
                            {moment.moment_type}
                        </Badge>
                    </div>

                    {/* Actions */}
                    <div className="flex justify-between items-center text-xs">
                        <div className="flex gap-2">
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 text-gray-400 hover:text-red-400"
                                onClick={handleReaction}
                            >
                                <Heart className="w-3 h-3" />
                            </Button>
                            <Button
                                size="sm"
                                variant="ghost"
                                className="h-6 w-6 p-0 text-gray-400 hover:text-blue-400"
                            >
                                <MessageCircle className="w-3 h-3" />
                            </Button>
                        </div>
                        <span className="text-gray-500">
                            {formatDistanceToNow(new Date(moment.created_date), { addSuffix: true })}
                        </span>
                    </div>
                </CardContent>
            </Card>
        </motion.div>
    );
}