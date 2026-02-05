import React, { useState, useEffect } from 'react';
import { PrivacyProfile } from '@/entities/PrivacyProfile';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Switch } from '@/components/ui/switch';
import { Lock, User as UserIcon, Building, Ghost, EyeOff } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';

const ModeCard = ({ title, description, icon, isActive, onClick }) => (
    <Card
        className={`cursor-pointer transition-all ${isActive ? 'border-[#00FF9C] bg-[#00FF9C]/10' : 'border-white/10 bg-white/5 hover:bg-white/10'}`}
        onClick={onClick}
    >
        <CardContent className="p-4 flex items-center gap-4">
            <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${isActive ? 'text-[#00FF9C]' : 'text-gray-400'}`}>
                {icon}
            </div>
            <div>
                <h4 className={`font-bold ${isActive ? 'text-white' : 'text-gray-300'}`}>{title}</h4>
                <p className="text-sm text-gray-400">{description}</p>
            </div>
        </CardContent>
    </Card>
);

const DataConsentSwitch = ({ label, description, isChecked, onCheckedChange }) => (
    <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
        <div>
            <p className="font-medium text-white">{label}</p>
            <p className="text-xs text-gray-400">{description}</p>
        </div>
        <Switch checked={isChecked} onCheckedChange={onCheckedChange} />
    </div>
);

export default function Privacy() {
    const [profile, setProfile] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            setIsLoading(true);
            try {
                const user = await User.me();
                const profiles = await PrivacyProfile.filter({ user_email: { '$eq': user.email } });
                if (profiles.length > 0) {
                    setProfile(profiles[0]);
                } else {
                    const newProfile = await PrivacyProfile.create({ user_email: user.email });
                    setProfile(newProfile);
                }
            } catch (error) {
                toast.error("Failed to load privacy settings.");
                console.error(error);
            }
            setIsLoading(false);
        };
        fetchData();
    }, []);

    const handleModeChange = async (newMode) => {
        if (!profile) return;
        try {
            await PrivacyProfile.update(profile.id, { current_mode: newMode });
            setProfile({ ...profile, current_mode: newMode });
            toast.success(`Privacy mode set to ${newMode}`);
        } catch (error) {
            toast.error("Failed to update privacy mode.");
        }
    };

    const handleConsentChange = async (consentType, value) => {
        if (!profile) return;
        const newDataConsent = { ...profile.data_consent, [consentType]: value };
        try {
            await PrivacyProfile.update(profile.id, { data_consent: newDataConsent });
            setProfile({ ...profile, data_consent: newDataConsent });
            toast.success("Consent settings updated.");
        } catch (error) {
            toast.error("Failed to update consent settings.");
        }
    };

    if (isLoading) {
        return <LoadingSpinner centered size="lg" text="Loading Privacy Settings..." />;
    }

    if (!profile) {
        return <div className="p-6 text-center text-white">Could not load privacy profile. Please try again.</div>;
    }

    return (
        <ErrorBoundary>
            <div className="p-6 max-w-2xl mx-auto space-y-8">
                <h1 className="text-3xl font-black text-white flex items-center gap-3"><Lock /> Privacy & Security</h1>

                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                    <CardHeader>
                        <CardTitle className="text-white">Privacy Mode</CardTitle>
                        <CardDescription>Choose your visibility and data sharing level.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <ModeCard title="Personal" description="Standard visibility for social connections." icon={<UserIcon />} isActive={profile.current_mode === 'personal'} onClick={() => handleModeChange('personal')} />
                        <ModeCard title="Business" description="Optimized for professional networking." icon={<Building />} isActive={profile.current_mode === 'business'} onClick={() => handleModeChange('business')} />
                        <ModeCard title="Ghost" description="Browse anonymously, no tracking." icon={<Ghost />} isActive={profile.current_mode === 'ghost'} onClick={() => handleModeChange('ghost')} />
                        <ModeCard title="Anonymous" description="Maximum security, random ID." icon={<EyeOff />} isActive={profile.current_mode === 'anonymous'} onClick={() => handleModeChange('anonymous')} />
                    </CardContent>
                </Card>
                
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                    <CardHeader>
                        <CardTitle className="text-white">Data Consent</CardTitle>
                        <CardDescription>Manage how your data is used to improve your experience.</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                        <DataConsentSwitch label="Analytics" description="Allow us to collect anonymized usage data." isChecked={profile.data_consent.analytics} onCheckedChange={(val) => handleConsentChange('analytics', val)} />
                        <DataConsentSwitch label="Personalization" description="Let us tailor recommendations for you." isChecked={profile.data_consent.personalization} onCheckedChange={(val) => handleConsentChange('personalization', val)} />
                        <DataConsentSwitch label="Third-Party Sharing" description="Share data with trusted partners for offers." isChecked={profile.data_consent.third_party_sharing} onCheckedChange={(val) => handleConsentChange('third_party_sharing', val)} />
                    </CardContent>
                </Card>
            </div>
        </ErrorBoundary>
    );
}