import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { User, Mail, Phone, Linkedin, Twitter, Globe, Download, Loader2 } from 'lucide-react';
import { motion } from 'framer-motion';
import { generateVCard } from '@/functions/generateVCard';
import { toast } from 'sonner';

export default function SmartBusinessCard({ handle, profile }) {
    const [isDownloading, setIsDownloading] = useState(false);

    if (!handle || !profile) return null;

    const email = profile.routes.find(r => r.type === 'email')?.value;
    const phone = profile.routes.find(r => r.type === 'phone')?.value;
    const linkedin = profile.routes.find(r => r.type === 'linkedin')?.value;
    const twitter = profile.routes.find(r => r.type === 'twitter')?.value;
    const website = profile.routes.find(r => r.type === 'url')?.value;
    const title = profile.routes.find(r => r.label?.toLowerCase() === 'title')?.value;

    const handleDownloadVCard = async () => {
        setIsDownloading(true);
        try {
            const response = await generateVCard({
                handleId: handle.id,
                profileId: profile.id
            });
            
            if (response.data) {
                const blob = new Blob([response.data], { type: 'text/vcard' });
                const url = window.URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `${handle.handle}_business_card.vcf`;
                document.body.appendChild(a);
                a.click();
                window.URL.revokeObjectURL(url);
                a.remove();
                toast.success('Contact card downloaded!');
            } else {
                throw new Error('Failed to generate vCard');
            }

        } catch (error) {
            console.error('Error downloading vCard:', error);
            toast.error('Could not download contact card.');
        } finally {
            setIsDownloading(false);
        }
    };

    return (
        <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
        >
            <Card className="w-full max-w-sm mx-auto bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 rounded-3xl shadow-2xl overflow-hidden">
                <CardContent className="p-6 text-white text-center">
                    <div className="flex flex-col items-center">
                        <div className="w-24 h-24 rounded-full bg-white/10 flex items-center justify-center mb-4 overflow-hidden border-2 border-white/20">
                            {handle.avatar_url ? (
                                <img src={handle.avatar_url} alt="Avatar" className="w-full h-full object-cover" />
                            ) : (
                                <User className="w-12 h-12 text-gray-400" />
                            )}
                        </div>
                        <h2 className="text-2xl font-bold">{handle.owner_name}</h2>
                        <h3 className="text-md text-[#00FF9C] font-medium">{title || profile.name}</h3>
                        <p className="text-sm text-gray-400 mt-1">@{handle.handle}</p>
                    </div>

                    <div className="space-y-3 mt-6 text-left">
                        {email && <InfoRow icon={Mail} text={email} href={`mailto:${email}`} />}
                        {phone && <InfoRow icon={Phone} text={phone} href={`tel:${phone}`} />}
                        {linkedin && <InfoRow icon={Linkedin} text="LinkedIn Profile" href={linkedin.startsWith('http') ? linkedin : `https://linkedin.com/in/${linkedin}`} />}
                        {twitter && <InfoRow icon={Twitter} text={`@${twitter.replace('@','')}`} href={`https://twitter.com/${twitter.replace('@','')}`} />}
                        {website && <InfoRow icon={Globe} text="Website" href={website} />}
                    </div>

                    <Button 
                        onClick={handleDownloadVCard}
                        disabled={isDownloading}
                        className="w-full mt-8 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold h-12 rounded-2xl"
                    >
                        {isDownloading ? (
                            <Loader2 className="w-5 h-5 mr-2 animate-spin" />
                        ) : (
                            <Download className="w-5 h-5 mr-2" />
                        )}
                        {isDownloading ? 'Saving...' : 'Save to Contacts'}
                    </Button>
                </CardContent>
            </Card>
        </motion.div>
    );
}

const InfoRow = ({ icon: Icon, text, href }) => (
    <a href={href} target="_blank" rel="noopener noreferrer" className="flex items-center gap-4 p-2 rounded-lg hover:bg-white/5 transition-colors">
        <Icon className="w-5 h-5 text-gray-400" />
        <span className="font-medium truncate">{text}</span>
    </a>
);