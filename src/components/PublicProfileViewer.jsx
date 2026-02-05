import React, { useState, useEffect, useCallback } from 'react';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { motion } from 'framer-motion';
import { MessageCircle, X, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

const PublicProfileViewer = ({ handleName, onClose }) => {
    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);

    const fetchProfileData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        try {
            const handles = await Handle.filter({ handle: { '$eq': handleName } });
            if (handles.length > 0) {
                setProfile(handles[0]);
            } else {
                throw new Error("This handle does not exist.");
            }
        } catch (err) {
            console.error("Error fetching public profile:", err);
            setError(err.message);
        } finally {
            setIsLoading(false);
        }
    }, [handleName]);

    useEffect(() => {
        fetchProfileData();
    }, [fetchProfileData]);

    const handleConnect = () => {
        toast.info(`Connecting with @${handleName}... (Feature coming soon)`);
    };

    return (
        <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 bg-black/70 backdrop-blur-md z-50 flex items-center justify-center p-4"
            onClick={onClose}
        >
            <motion.div
                initial={{ scale: 0.9, y: 50 }}
                animate={{ scale: 1, y: 0 }}
                exit={{ scale: 0.9, y: -50 }}
                transition={{ type: 'spring', stiffness: 300, damping: 30 }}
                className="w-full max-w-md"
                onClick={(e) => e.stopPropagation()} // Prevent closing when clicking inside the card
            >
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 shadow-2xl rounded-3xl relative">
                    <Button
                        variant="ghost"
                        size="icon"
                        className="absolute top-4 right-4 text-gray-500 hover:text-white hover:bg-white/10"
                        onClick={onClose}
                    >
                        <X className="w-5 h-5" />
                    </Button>

                    <CardContent className="p-8">
                        {isLoading ? (
                            <div className="text-center space-y-4">
                                <Skeleton className="w-24 h-24 rounded-2xl mx-auto" />
                                <Skeleton className="h-8 w-40 mx-auto" />
                                <Skeleton className="h-4 w-56 mx-auto" />
                            </div>
                        ) : error ? (
                            <div className="text-center text-red-400">
                                <AlertCircle className="w-12 h-12 mx-auto mb-4" />
                                <h3 className="font-bold text-lg mb-2">Could Not Load Profile</h3>
                                <p className="text-sm">{error}</p>
                            </div>
                        ) : (
                            <div className="text-center">
                                <div className="w-24 h-24 rounded-2xl flex items-center justify-center text-3xl font-black bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] text-black mx-auto mb-4">
                                    {profile.avatar_url ? (
                                        <img src={profile.avatar_url} alt={profile.handle} className="w-full h-full rounded-2xl object-cover"/>
                                    ) : (
                                        profile.handle.charAt(0).toUpperCase()
                                    )}
                                </div>
                                <h1 className="text-3xl font-black mb-2 text-white">
                                  @{profile.handle}
                                </h1>
                                {profile.bio && (
                                  <p className="text-gray-300 mb-6">{profile.bio}</p>
                                )}
                                <Button onClick={handleConnect} className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold h-12">
                                  <MessageCircle className="w-5 h-5 mr-2" />
                                  Send Message
                                </Button>
                            </div>
                        )}
                    </CardContent>
                </Card>
            </motion.div>
        </motion.div>
    );
};

export default PublicProfileViewer;