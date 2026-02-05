
import React, { useState, useEffect, useCallback } from 'react';
import { Handle } from '@/entities/Handle';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardContent, CardTitle } from '@/components/ui/card';
import { Download, AtSign, AlertCircle, Palette, BarChart3, Edit, Copy } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from "sonner";
import { useNavigate, Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import ErrorBoundary from '../components/ErrorBoundary';
import LoadingSpinner from '../components/LoadingSpinner';
import { useSafeAsync } from '../components/OptimizedComponent';
import { generateQR } from '@/functions/generateQR'; // New import for QR code generation

export default function Profile() {
    const [userHandle, setUserHandle] = useState(null);
    const [qrCodeUrl, setQrCodeUrl] = useState('');
    const [isQrLoading, setIsQrLoading] = useState(true);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState(null);
    const navigate = useNavigate();
    const safeAsync = useSafeAsync();

    const fetchUserData = useCallback(async () => {
        setIsLoading(true);
        setError(null);
        const { data: user } = await safeAsync(User.me);
        if (!user) {
            setError("You need to be logged in.");
            setIsLoading(false);
            return;
        }

        const { data: handles } = await safeAsync(() => Handle.filter({ owner_email: { '$eq': user.email } }));
        if (handles && handles.length > 0) {
            setUserHandle(handles[0]);
        } else {
            setError("No handle claimed. Claim one to set up your profile.");
        }
        setIsLoading(false);
    }, [safeAsync]);

    useEffect(() => {
        fetchUserData();
    }, [fetchUserData]);

    useEffect(() => {
        if (userHandle?.handle) {
            const getQrCode = async () => {
                setIsQrLoading(true);
                try {
                    const response = await generateQR({ handle: userHandle.handle });
                    if (response?.data?.qrCode) {
                        setQrCodeUrl(response.data.qrCode);
                    } else {
                        throw new Error('QR code data not found in response.');
                    }
                } catch (err) {
                    console.error("QR generation failed:", err);
                    toast.error('Failed to generate QR code.');
                } finally {
                    setIsQrLoading(false);
                }
            };
            getQrCode();
        } else {
            setQrCodeUrl(''); // Clear QR code if handle is not available
            setIsQrLoading(false); // Ensure loading is false if no handle
        }
    }, [userHandle]);

    const copyProfileLink = () => {
        if (!userHandle) {
            toast.error('Profile handle not available.');
            return;
        }
        const baseUrl = window.location.origin;
        const link = `${baseUrl}${createPageUrl('PublicProfile')}?handle=${userHandle.handle}`;
        navigator.clipboard.writeText(link);
        toast.success('Profile link copied!');
    };

    const copyHandle = () => {
        if (!userHandle) {
            toast.error('No handle available to copy.');
            return;
        }
        navigator.clipboard.writeText(`@${userHandle.handle}`);
        toast.success('Handle copied!');
    };

    const downloadQR = () => {
        if (qrCodeUrl && userHandle) { // Ensure userHandle is available for filename
            const link = document.createElement('a');
            link.download = `${userHandle.handle}-qr-code.png`;
            link.href = qrCodeUrl;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            toast.success('QR code downloaded!');
        } else {
            toast.error('QR code not available for download.');
        }
    };

    if (isLoading) {
        return <LoadingSpinner centered size="lg" text="Loading Profile..." />;
    }

    if (error) {
        return (
            <div className="p-6 text-center">
                <AlertCircle className="mx-auto h-12 w-12 mb-4 text-red-400" />
                <h3 className="text-lg font-semibold mb-2 text-white">{error}</h3>
                <Button onClick={() => navigate(createPageUrl('Claim'))}>Claim a Handle</Button>
            </div>
        );
    }
    
    // This case should ideally be caught by `if (error)` if `fetchUserData` works as expected.
    // Keeping it as a safeguard.
    if (!userHandle) {
         return <LoadingSpinner centered size="lg" text="Finalizing profile..." />;
    }

    return (
        <ErrorBoundary>
            <div className="p-6 max-w-md mx-auto space-y-8">
                {/* Profile Header */}
                <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
                    <div className="w-24 h-24 mx-auto mb-4 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-full flex items-center justify-center ring-4 ring-white/10">
                        <AtSign className="w-12 h-12 text-black" />
                    </div>
                    <h1 className="text-3xl font-black text-white">@{userHandle.handle}</h1>
                    <p className="text-gray-400 mt-1">{userHandle.bio || 'Your universal digital identity'}</p>
                </motion.div>

                {/* QR Code Section */}
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                    <CardHeader>
                        <CardTitle className="text-white text-center">Your QR Code</CardTitle>
                    </CardHeader>
                    <CardContent className="text-center space-y-6">
                        <div className="bg-white p-6 rounded-2xl inline-block min-w-[200px] min-h-[200px] flex items-center justify-center">
                            {isQrLoading ? (
                                <LoadingSpinner />
                            ) : qrCodeUrl ? (
                                <img src={qrCodeUrl} alt={`QR code for @${userHandle.handle}`} width={200} height={200} />
                            ) : (
                                <p className="text-gray-600 text-sm">QR could not load.</p>
                            )}
                        </div>
                        
                        <div className="grid grid-cols-2 gap-3">
                            <Button onClick={copyProfileLink} variant="outline" className="text-white border-white/20 bg-transparent hover:bg-white/10">
                                <Copy className="w-4 h-4 mr-2" />
                                Copy Link
                            </Button>
                            <Button onClick={downloadQR} variant="outline" className="text-white border-white/20 bg-transparent hover:bg-white/10" disabled={!qrCodeUrl || isQrLoading}>
                                <Download className="w-4 h-4 mr-2" />
                                Download
                            </Button>
                        </div>
                    </CardContent>
                </Card>

                {/* Action Buttons */}
                <div className="space-y-3">
                    <Link to={createPageUrl('ProfileEditor')} className="block">
                        <Button className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
                            <Edit className="w-4 h-4 mr-2" />
                            Edit Profile
                        </Button>
                    </Link>
                    
                    <div className="grid grid-cols-2 gap-3">
                        <Link to={createPageUrl('Analytics')} className="block">
                            <Button variant="outline" className="w-full text-white border-white/20 bg-transparent hover:bg-white/10">
                                <BarChart3 className="w-4 h-4 mr-2" />
                                Analytics
                            </Button>
                        </Link>
                        <Link to={createPageUrl('QRDesigner')} className="block">
                            <Button variant="outline" className="w-full text-white border-white/20 bg-transparent hover:bg-white/10">
                                <Palette className="w-4 h-4 mr-2" />
                                QR Designer
                            </Button>
                        </Link>
                    </div>
                </div>
            </div>
        </ErrorBoundary>
    );
}
