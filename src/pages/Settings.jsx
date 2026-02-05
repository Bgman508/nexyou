import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { 
  User as UserIcon, LogOut, Shield, Bell, Zap,
  AlertCircle, Loader2, Trash2, ChevronRight, AlertTriangle
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useSafeAsync } from '../components/OptimizedComponent';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const SettingsCard = ({ title, description, icon, onClick }) => (
  <Card 
    className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-[#00FF9C]/50 transition-all duration-300 cursor-pointer group"
    onClick={onClick}
  >
    <CardContent className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center text-[#00FF9C]">
          {icon}
        </div>
        <div>
          <h4 className="font-bold text-white">{title}</h4>
          <p className="text-sm text-gray-400">{description}</p>
        </div>
      </div>
      <ChevronRight className="w-5 h-5 text-gray-500 group-hover:text-white transition-colors" />
    </CardContent>
  </Card>
);

export default function Settings() {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const [isLoggingOut, setIsLoggingOut] = useState(false);
    
    const navigate = useNavigate();
    const safeAsync = useSafeAsync();

    const fetchUser = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        const { data, error: fetchError } = await safeAsync(User.me);
        
        if (fetchError) {
            setError("You must be logged in to view settings.");
            toast.error("Authentication required.");
        } else {
            setUser(data);
        }
        setIsLoading(false);
    }, [safeAsync]);

    useEffect(() => {
        fetchUser();
    }, [fetchUser]);

    const handleLogout = async () => {
        setIsLoggingOut(true);
        await safeAsync(User.logout);
        toast.success("Successfully logged out");
        navigate(createPageUrl('Home'));
        setIsLoggingOut(false);
    };

    if (isLoading) {
        return <LoadingSpinner centered size="lg" text="Loading Settings..." />;
    }

    if (error) {
        return (
            <div className="p-6 text-center">
                <AlertCircle className="mx-auto h-12 w-12 mb-4 text-red-400" />
                <h3 className="text-lg font-semibold mb-2 text-white">{error}</h3>
                <Button onClick={() => navigate(createPageUrl('Home'))}>Go to Home</Button>
            </div>
        );
    }
    
    return (
        <ErrorBoundary>
            <div className="p-6 max-w-2xl mx-auto space-y-8">
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                    <h1 className="text-3xl font-black text-white">Settings</h1>
                </motion.div>

                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0, transition: { delay: 0.1 } }}>
                  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                      <CardHeader>
                        <div className="flex items-center gap-4">
                          <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center font-bold text-2xl">
                              {user?.full_name?.charAt(0) || '?'}
                          </div>
                          <div>
                            <CardTitle className="text-white text-xl">{user?.full_name}</CardTitle>
                            <CardDescription>{user?.email}</CardDescription>
                          </div>
                        </div>
                      </CardHeader>
                  </Card>
                </motion.div>

                <div className="space-y-4">
                  <SettingsCard 
                    title="Profile & Identity" 
                    description="Manage your public handle and QR code"
                    icon={<UserIcon />} 
                    onClick={() => navigate(createPageUrl('Profile'))} 
                  />
                   <SettingsCard 
                    title="Feature Hub" 
                    description="Explore all features of the Nexyou app"
                    icon={<Zap />} 
                    onClick={() => navigate(createPageUrl('FeatureMap'))} 
                  />
                  <SettingsCard 
                    title="Privacy & Security" 
                    description="Control your data and safety settings"
                    icon={<Shield />} 
                    onClick={() => navigate(createPageUrl('Privacy'))} 
                  />
                   <SettingsCard 
                    title="Notifications" 
                    description="Choose how and when to be notified"
                    icon={<Bell />} 
                    onClick={() => navigate(createPageUrl('Privacy'))} // Placeholder until Notification settings page is built
                  />
                </div>

                <div className="pt-6">
                    <Card className="border-red-500/30 bg-red-500/10">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-3 text-red-400">
                                <AlertTriangle className="w-5 h-5" />
                                Danger Zone
                            </CardTitle>
                        </CardHeader>
                        <CardContent className="space-y-4">
                            <div className="flex items-center justify-between">
                                <p className="text-gray-300">Sign out of your account on this device</p>
                                <Button variant="destructive" onClick={handleLogout} disabled={isLoggingOut}>
                                    {isLoggingOut ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <LogOut className="w-4 h-4 mr-2" />}
                                    Logout
                                </Button>
                            </div>
                            <div className="flex items-center justify-between">
                                <p className="text-gray-300">Permanently delete your account</p>
                                <Button variant="destructive" disabled>
                                    <Trash2 className="w-4 h-4 mr-2" />
                                    Delete Account
                                </Button>
                            </div>
                        </CardContent>
                    </Card>
                </div>
            </div>
        </ErrorBoundary>
    );
}