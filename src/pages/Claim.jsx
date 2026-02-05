import React, { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Handle } from '@/entities/Handle';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Loader2, AtSign, Check, X } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useDebounce } from '../components/OptimizedComponent';

const ClaimStatus = ({ status, handle }) => {
    if (status === 'checking') {
        return <Loader2 className="w-5 h-5 text-gray-400 animate-spin" />;
    }
    if (status === 'available') {
        return <Check className="w-5 h-5 text-green-500" />;
    }
    if (status === 'unavailable') {
        return <X className="w-5 h-5 text-red-500" />;
    }
    if (status === 'error') {
        return <p className="text-xs text-red-500">{`Error checking @${handle}`}</p>;
    }
    return null;
};

export default function Claim() {
    const [handle, setHandle] = useState('');
    const [status, setStatus] = useState('idle'); // idle, checking, available, unavailable, error
    const [isClaiming, setIsClaiming] = useState(false);
    const navigate = useNavigate();

    const debouncedHandle = useDebounce(handle, 500);

    const checkAvailability = useCallback(async (h) => {
        if (!h || h.length < 3) {
            setStatus('idle');
            return;
        }
        setStatus('checking');
        try {
            const existing = await Handle.filter({ handle: { '$eq': h } });
            setStatus(existing.length > 0 ? 'unavailable' : 'available');
        } catch (error) {
            setStatus('error');
            console.error("Error checking handle:", error);
        }
    }, []);

    React.useEffect(() => {
        checkAvailability(debouncedHandle);
    }, [debouncedHandle, checkAvailability]);

    const handleClaim = async (e) => {
        e.preventDefault();
        if (status !== 'available' || isClaiming) return;

        setIsClaiming(true);
        try {
            const user = await User.me();
            if (!user) {
                toast.error("You need to be logged in to claim a handle.");
                setIsClaiming(false);
                return;
            }

            // Create a default profile along with the handle
            const defaultProfileId = crypto.randomUUID();
            const defaultProfile = {
                id: defaultProfileId,
                name: "Personal",
                icon: "user",
                routes: [
                    { id: crypto.randomUUID(), type: 'email', label: 'Email', value: user.email }
                ]
            };

            await Handle.create({
                handle: handle,
                owner_email: user.email,
                owner_name: user.full_name,
                profiles: [defaultProfile],
                active_profile_id: defaultProfileId,
                avatar_url: `https://api.dicebear.com/8.x/initials/svg?seed=${handle}`
            });

            toast.success(`Successfully claimed @${handle}!`);
            navigate(createPageUrl('Profile'));
        } catch (error) {
            toast.error("Failed to claim handle. It might have just been taken.");
            console.error("Claiming error:", error);
            setStatus('unavailable');
        } finally {
            setIsClaiming(false);
        }
    };
    
    return (
        <div className="min-h-screen flex items-center justify-center p-4">
            <motion.div
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                className="w-full max-w-md"
            >
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 text-white">
                    <CardHeader className="text-center">
                        <div className="w-16 h-16 mx-auto mb-4 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-full flex items-center justify-center">
                            <AtSign className="w-8 h-8 text-black" />
                        </div>
                        <CardTitle className="text-2xl font-black">Claim Your Handle</CardTitle>
                        <CardDescription className="text-gray-400">Your permanent, universal username for the new internet.</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleClaim} className="space-y-6">
                            <div className="relative">
                                <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                                <Input
                                    type="text"
                                    placeholder="your-handle"
                                    value={handle}
                                    onChange={(e) => setHandle(e.target.value.toLowerCase().replace(/[^a-z0-9_.-]/g, ''))}
                                    className="pl-10 h-12 bg-white/5 border-white/20"
                                    autoFocus
                                />
                                <div className="absolute right-3 top-1/2 -translate-y-1/2">
                                    <ClaimStatus status={status} handle={handle} />
                                </div>
                            </div>
                            
                            <Button
                                type="submit"
                                size="lg"
                                className="w-full h-12 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold"
                                disabled={status !== 'available' || isClaiming}
                            >
                                {isClaiming ? <Loader2 className="animate-spin" /> : `Claim @${handle || '...'}`}
                            </Button>
                        </form>
                        <div className="mt-4 text-center text-xs text-gray-500">
                             Handles must be 3-20 characters. Allowed: a-z, 0-9, _, .
                        </div>
                    </CardContent>
                </Card>
            </motion.div>
        </div>
    );
}