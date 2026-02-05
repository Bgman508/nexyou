import React, { useState, useEffect } from 'react';
import { Moment } from '@/entities/Moment';
import MomentCard from './MomentCard';
import { Skeleton } from '@/components/ui/skeleton';

export default function MomentsFeed() {
    const [moments, setMoments] = useState([]);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchMoments = async () => {
            try {
                // In a real app, this would be a more complex query for moments
                // from connections, etc. For now, we fetch recent public moments.
                const recentMoments = await Moment.filter({ visibility: { '$eq': 'public' } }, '-created_date', 10);
                setMoments(recentMoments);
            } catch (error) {
                console.error("Failed to fetch moments:", error);
            } finally {
                setIsLoading(false);
            }
        };

        fetchMoments();
    }, []);

    if (isLoading) {
        return (
            <div className="flex gap-4">
                {[...Array(4)].map((_, i) => (
                    <Skeleton key={i} className="w-32 h-56 rounded-2xl flex-shrink-0" />
                ))}
            </div>
        );
    }
    
    if (moments.length === 0) {
        return null; // Don't show the feed if it's empty
    }

    return (
        <div className="flex gap-4 overflow-x-auto scrollbar-hide py-2">
            {moments.map(moment => (
                <MomentCard key={moment.id} moment={moment} />
            ))}
        </div>
    );
}