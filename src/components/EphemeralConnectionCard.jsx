import React from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Lock, Ban, Clock, Check } from 'lucide-react';
import { motion } from 'framer-motion';

const EphemeralConnectionCard = ({ connection, onLockIn, onBlock }) => {
    const isLocked = connection.status === 'locked_in';
    const isBlocked = connection.status === 'blocked';
    const isExpired = new Date(connection.expires_at) < new Date();

    return (
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
            <Card className={`bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 ${isBlocked ? 'opacity-50' : ''}`}>
                <CardContent className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] flex items-center justify-center font-bold">
                            {connection.target_handle.charAt(0).toUpperCase()}
                        </div>
                        <div>
                            <p className="font-bold text-white">@{connection.target_handle}</p>
                            <div className="flex items-center gap-2 mt-1">
                                {isLocked && <Badge variant="secondary" className="bg-green-500/20 text-green-400 border-green-500/30"><Check className="w-3 h-3 mr-1"/>Locked In</Badge>}
                                {isBlocked && <Badge variant="destructive"><Ban className="w-3 h-3 mr-1"/>Blocked</Badge>}
                                {isExpired && !isLocked && !isBlocked && <Badge variant="outline"><Clock className="w-3 h-3 mr-1"/>Expired</Badge>}
                            </div>
                        </div>
                    </div>

                    {!isLocked && !isBlocked && !isExpired && (
                        <div className="flex gap-2">
                            <Button size="sm" onClick={onLockIn} className="bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90">
                                <Lock className="w-4 h-4 mr-1" /> Lock In
                            </Button>
                            <Button size="sm" variant="destructive" onClick={onBlock}>
                                <Ban className="w-4 h-4 mr-1" /> Block
                            </Button>
                        </div>
                    )}
                </CardContent>
            </Card>
        </motion.div>
    );
};

export default EphemeralConnectionCard;