
import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { Handle } from '@/entities/Handle';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { QrCode, Sparkles, AtSign, Brain, Scan, Send, Zap } from 'lucide-react';
import { CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { AnimatePresence, motion } from 'framer-motion';
import { toast } from "sonner";
import MomentsFeed from '../components/MomentsFeed'; 
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingSpinner from '../components/LoadingSpinner';
import PublicProfileViewer from '../components/PublicProfileViewer';
import { useSafeAsync, useRequestDeduplication } from '../components/OptimizedComponent';
import { StaggerContainer, AnimatedCard, FloatingActionButton } from '../components/ui/animations';
import { PullToRefresh } from '../components/ui/mobile';

const OnboardingExperience = React.memo(() => {
    return (
        <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
            className="text-center py-8"
        >
            <motion.div 
                className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center"
                initial={{ scale: 0, rotate: -180 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", stiffness: 300, damping: 30, delay: 0.2 }}
            >
                <AtSign className="w-10 h-10 text-white" />
            </motion.div>
            <motion.h1 
                className="text-2xl font-bold text-white mb-2"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.4 }}
            >
                Welcome to Nexyou
            </motion.h1>
            <motion.p 
                className="text-gray-400 max-w-sm mx-auto"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 }}
            >
                The Global AI Super App for digital identity and connections.
            </motion.p>

            <motion.div 
                className="space-y-4 mb-8 mt-8"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.6 }}
            >
                <Link to={createPageUrl('Claim')}>
                    <motion.div
                        whileHover={{ scale: 1.02, y: -2 }}
                        whileTap={{ scale: 0.98 }}
                    >
                        <Button size="lg" className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black h-14 font-bold">
                            <AtSign className="w-5 h-5 mr-2" />
                            Claim Your @Handle
                        </Button>
                    </motion.div>
                </Link>
                
                <div className="text-center">
                    <p className="text-sm text-gray-500 mb-2">Or explore the app</p>
                    <div className="flex gap-2 justify-center">
                        <Link to={createPageUrl('DropMode')}>
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                <Button variant="outline" size="sm" className="text-white border-white/20 bg-transparent hover:bg-white/10">
                                    <Scan className="w-4 h-4 mr-1" />
                                    Drop Mode
                                </Button>
                            </motion.div>
                        </Link>
                        <Link to={createPageUrl('FeatureMap')}>
                            <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                                <Button variant="outline" size="sm" className="text-white border-white/20 bg-transparent hover:bg-white/10">
                                    <Zap className="w-4 h-4 mr-1" />
                                    All Features
                                </Button>
                            </motion.div>
                        </Link>
                    </div>
                </div>
            </motion.div>
        </motion.div>
    );
});

const AIBriefingCard = React.memo(({ userName }) => {
    const briefings = useMemo(() => [
        "3 new connections nearby in your network",
        "Your profile was viewed 12 times this week",
        "2 mutual friends with @sarah_designer",
        "Trending topic: #DigitalNomads in your area"
    ], []);

    return (
        <AnimatedCard className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader className="pb-3">
                <CardTitle className="flex items-center text-white">
                    <Brain className="w-5 h-5 mr-2 text-purple-400" />
                    AI Briefing
                </CardTitle>
            </CardHeader>
            <CardContent>
                <div className="space-y-2">
                    {briefings.slice(0, 2).map((briefing, index) => (
                        <motion.div 
                            key={index} 
                            className="flex items-start gap-2 text-sm text-gray-300"
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.1 }}
                        >
                            <Sparkles className="w-3 h-3 mt-0.5 text-[#00FF9C] flex-shrink-0" />
                            {briefing}
                        </motion.div>
                    ))}
                </div>
                <Link to={createPageUrl('Analytics')} className="mt-3 inline-block">
                    <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                        <Button variant="ghost" size="sm" className="text-purple-400 hover:text-purple-300">
                            View Full Report
                        </Button>
                    </motion.div>
                </Link>
            </CardContent>
        </AnimatedCard>
    );
});

export default function Home() {
    const [userHandle, setUserHandle] = useState(null);
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isRetrying, setIsRetrying] = useState(false);
    const [viewingHandle, setViewingHandle] = useState(null);

    // Performance optimizations
    const safeAsync = useSafeAsync();
    const dedupedRequest = useRequestDeduplication();

    // Check for profile parameter from QR code scan
    useEffect(() => {
        const urlParams = new URLSearchParams(window.location.search);
        const handleFromQR = urlParams.get('handle');
        
        if (handleFromQR) {
            setViewingHandle(handleFromQR);
            // Clean URL without triggering reload
            const url = new URL(window.location);
            url.searchParams.delete('handle');
            window.history.replaceState({}, document.title, url.pathname);
        }
    }, []);

    const fetchUserData = useCallback(async (isRetry = false) => {
        const requestKey = `fetchUserData-${Date.now()}`;
        
        try {
            if (isRetry) {
                setIsRetrying(true);
                setError(null);
            } else {
                setIsLoading(true);
            }

            const result = await dedupedRequest(requestKey, async () => {
                // First get the current user
                const currentUser = await User.me();
                
                // Then try to find their handle
                let userHandles = null;
                if (currentUser?.email) {
                    userHandles = await Handle.filter({ 
                        owner_email: { '$eq': currentUser.email } 
                    });
                }

                return { user: currentUser, handles: userHandles };
            });

            const { data } = await safeAsync(async () => result);
            
            if (data) {
                setUser(data.user);
                if (data.handles && data.handles.length > 0) {
                    setUserHandle(data.handles[0]);
                }
                setError(null);
            }

        } catch (err) {
            console.error('Failed to fetch user data:', err);
            setError(err.message || 'Failed to load user data');
        } finally {
            setIsLoading(false);
            setIsRetrying(false);
        }
    }, [safeAsync, dedupedRequest]);

    const handleRetry = useCallback(() => {
        fetchUserData(true);
    }, [fetchUserData]);

    const handleRefresh = useCallback(async () => {
        await fetchUserData(true);
        toast.success("Refreshed!");
    }, [fetchUserData]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    // Memoized components to prevent unnecessary re-renders
    const memoizedOnboarding = useMemo(() => (
        <OnboardingExperience key="onboarding" />
    ), []);

    const memoizedAIBriefing = useMemo(() => (
        <AIBriefingCard userName={user?.full_name} />
    ), [user?.full_name]);
    
    if (isLoading) {
        return (
            <ErrorBoundary>
                <div className="p-4 sm:p-6 max-w-md mx-auto">
                    <StaggerContainer className="space-y-6">
                        <Skeleton className="h-20 w-20 rounded-2xl mx-auto bg-white/10" />
                        <div className="text-center space-y-2">
                            <Skeleton className="h-6 w-40 mx-auto bg-white/10" />
                            <Skeleton className="h-4 w-60 mx-auto bg-white/10" />
                        </div>
                        <Skeleton className="h-12 w-full bg-white/10" />
                        <div className="space-y-3">
                            <Skeleton className="h-20 w-full bg-white/10" />
                            <Skeleton className="h-20 w-full bg-white/10" />
                        </div>
                    </StaggerContainer>
                </div>
            </ErrorBoundary>
        );
    }

    if (error && !isRetrying) {
        return (
            <ErrorBoundary>
                <div className="p-4 sm:p-6 max-w-md mx-auto">
                    <motion.div 
                        className="text-center py-12"
                        initial={{ opacity: 0, scale: 0.9 }}
                        animate={{ opacity: 1, scale: 1 }}
                    >
                        <motion.div 
                            className="text-red-500 mb-4 text-6xl"
                            initial={{ rotate: -10 }}
                            animate={{ rotate: 0 }}
                            transition={{ type: "spring", stiffness: 300 }}
                        >
                            ⚠️
                        </motion.div>
                        <h3 className="text-lg font-semibold mb-2 text-white">Unable to Load</h3>
                        <p className="text-gray-400 mb-6">{error}</p>
                        <motion.div whileHover={{ scale: 1.05 }} whileTap={{ scale: 0.95 }}>
                            <Button onClick={handleRetry} variant="outline" className="text-white border-white/20 bg-transparent hover:bg-white/10">
                                Try Again
                            </Button>
                        </motion.div>
                    </motion.div>
                </div>
            </ErrorBoundary>
        );
    }

    if (isRetrying) {
        return (
            <ErrorBoundary>
                <div className="p-4 sm:p-6 max-w-md mx-auto">
                    <LoadingSpinner centered text="Loading your data..." />
                </div>
            </ErrorBoundary>
        );
    }
    
    return (
        <ErrorBoundary>
            <PullToRefresh onRefresh={handleRefresh}>
                <div className="p-4 sm:p-6 max-w-md mx-auto min-h-screen">
                    <AnimatePresence>
                        {viewingHandle && (
                            <PublicProfileViewer 
                                handleName={viewingHandle} 
                                onClose={() => setViewingHandle(null)} 
                            />
                        )}
                    </AnimatePresence>

                    <AnimatePresence mode="wait">
                        {!userHandle ? (
                            memoizedOnboarding
                        ) : (
                            <motion.div
                                key="dashboard"
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -20 }}
                                transition={{ duration: 0.6 }}
                                className="space-y-6"
                            >
                                {/* Header */}
                                <div className="text-center">
                                    <motion.div 
                                        className="w-20 h-20 mx-auto mb-4 bg-gradient-to-br from-purple-500 to-pink-500 rounded-2xl flex items-center justify-center"
                                        initial={{ scale: 0, rotate: -180 }}
                                        animate={{ scale: 1, rotate: 0 }}
                                        transition={{ type: "spring", stiffness: 300, damping: 30 }}
                                        whileHover={{ scale: 1.05, rotate: 5 }}
                                        whileTap={{ scale: 0.95 }}
                                    >
                                        <AtSign className="w-10 h-10 text-black" />
                                    </motion.div>
                                    <motion.h1 
                                        className="text-2xl font-bold text-white"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.2 }}
                                    >
                                        @{userHandle.handle}
                                    </motion.h1>
                                    <motion.p 
                                        className="text-gray-400"
                                        initial={{ opacity: 0, y: 20 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{ delay: 0.3 }}
                                    >
                                        Welcome back!
                                    </motion.p>
                                </div>

                                {/* Quick Actions */}
                                <StaggerContainer className="grid grid-cols-2 gap-3">
                                    <Link to={createPageUrl('Profile')}>
                                        <AnimatedCard className="hover:shadow-lg transition-shadow cursor-pointer text-white">
                                            <CardContent className="p-4 text-center">
                                                <QrCode className="w-8 h-8 mx-auto mb-2 text-purple-400" />
                                                <p className="text-sm font-medium">My QR</p>
                                            </CardContent>
                                        </AnimatedCard>
                                    </Link>

                                    <Link to={createPageUrl('DropMode')}>
                                        <AnimatedCard className="hover:shadow-lg transition-shadow cursor-pointer text-white">
                                            <CardContent className="p-4 text-center">
                                                <Scan className="w-8 h-8 mx-auto mb-2 text-blue-400" />
                                                <p className="text-sm font-medium">Drop Mode</p>
                                            </CardContent>
                                        </AnimatedCard>
                                    </Link>

                                    <Link to={createPageUrl('Inbox')}>
                                        <AnimatedCard className="hover:shadow-lg transition-shadow cursor-pointer text-white">
                                            <CardContent className="p-4 text-center">
                                                <Send className="w-8 h-8 mx-auto mb-2 text-green-400" />
                                                <p className="text-sm font-medium">Messages</p>
                                            </CardContent>
                                        </AnimatedCard>
                                    </Link>

                                    <Link to={createPageUrl('AIButler')}>
                                        <AnimatedCard className="hover:shadow-lg transition-shadow cursor-pointer text-white">
                                            <CardContent className="p-4 text-center">
                                                <Zap className="w-8 h-8 mx-auto mb-2 text-yellow-500" />
                                                <p className="text-sm font-medium">AI Butler</p>
                                            </CardContent>
                                        </AnimatedCard>
                                    </Link>
                                </StaggerContainer>

                                {/* AI Briefing */}
                                <motion.div
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 0.8 }}
                                >
                                    {memoizedAIBriefing}
                                </motion.div>

                                {/* Moments Feed */}
                                <motion.div
                                    initial={{ opacity: 0, y: 30 }}
                                    animate={{ opacity: 1, y: 0 }}
                                    transition={{ delay: 1.0 }}
                                >
                                    <h2 className="text-lg font-semibold mb-3 text-white">Recent Moments</h2>
                                    <MomentsFeed />
                                </motion.div>
                            </motion.div>
                        )}
                    </AnimatePresence>

                    {/* Floating Action Button for quick actions */}
                    {userHandle && (
                        <FloatingActionButton
                            onClick={() => toast.info("Quick action menu coming soon!")}
                            className="shadow-2xl"
                        >
                            <Sparkles className="w-6 h-6" />
                        </FloatingActionButton>
                    )}
                </div>
            </PullToRefresh>
        </ErrorBoundary>
    );
}
