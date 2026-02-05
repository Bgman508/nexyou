
import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Shield, Key, Fingerprint, Eye, Mic, 
  CreditCard, Plane, Building, GraduationCap, 
  CheckCircle, AlertCircle, Lock,
  QrCode, Download, Share2
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { useSafeAsync } from '../components/OptimizedComponent';

const DigitalIDCard = ({ user, handle, verificationLevel }) => {
  const [isFlipped, setIsFlipped] = useState(false);
  
  const getVerificationColor = (level) => {
    switch (level) {
      case 'premium': return 'from-[#FFD700] to-[#FFA500]';
      case 'verified': return 'from-[#00FF9C] to-[#5A00FF]';
      default: return 'from-gray-600 to-gray-800';
    }
  };

  const getVerificationIcon = (level) => {
    switch (level) {
      case 'premium': return Shield;
      case 'verified': return CheckCircle;
      default: return AlertCircle;
    }
  };

  const Icon = getVerificationIcon(verificationLevel);

  return (
    <div className="perspective-1000 w-full max-w-md mx-auto">
      <motion.div
        className="relative w-full h-64 cursor-pointer preserve-3d"
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6 }}
        onClick={() => setIsFlipped(!isFlipped)}
      >
        {/* Front of card */}
        <div className={`absolute inset-0 backface-hidden rounded-3xl bg-gradient-to-br ${getVerificationColor(verificationLevel)} p-6 text-black shadow-2xl`}>
          <div className="flex justify-between items-start mb-6">
            <div>
              <p className="text-sm opacity-80 font-medium">NEXYOU ID</p>
              <p className="text-xs opacity-60">Universal Identity</p>
            </div>
            <Icon className="w-8 h-8" />
          </div>
          
          <div className="flex items-center gap-4 mb-6">
            <div className="w-16 h-16 rounded-full bg-black/20 flex items-center justify-center">
              <img 
                src={handle?.avatar_url || `https://api.dicebear.com/8.x/initials/svg?seed=${user?.email}`}
                alt="Avatar"
                className="w-full h-full rounded-full object-cover"
              />
            </div>
            <div>
              <h2 className="text-xl font-black">{user?.full_name}</h2>
              <p className="text-sm opacity-80">@{handle?.handle}</p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="opacity-60">ID NUMBER</p>
              <p className="font-bold">NX{handle?.id?.substring(0, 8).toUpperCase()}</p>
            </div>
            <div>
              <p className="opacity-60">STATUS</p>
              <p className="font-bold capitalize">{verificationLevel}</p>
            </div>
          </div>

          <div className="absolute bottom-2 right-2 opacity-60">
            <QrCode className="w-8 h-8" />
          </div>
        </div>

        {/* Back of card */}
        <div className="absolute inset-0 backface-hidden rotate-y-180 bg-gradient-to-br from-[#0A0A0A] to-[#1A1A1A] rounded-3xl p-6 text-white shadow-2xl">
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-center">Valid For</h3>
            
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="flex items-center gap-2 p-2 bg-white/10 rounded-lg">
                <Building className="w-4 h-4 text-blue-400" />
                <span>Hotels & Venues</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white/10 rounded-lg">
                <Plane className="w-4 h-4 text-green-400" />
                <span>Travel & Transit</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white/10 rounded-lg">
                <GraduationCap className="w-4 h-4 text-purple-400" />
                <span>Education</span>
              </div>
              <div className="flex items-center gap-2 p-2 bg-white/10 rounded-lg">
                <CreditCard className="w-4 h-4 text-yellow-400" />
                <span>Payments</span>
              </div>
            </div>

            <div className="pt-4 border-t border-white/20">
              <p className="text-xs text-center text-gray-400">
                Secured with end-to-end encryption
              </p>
              <div className="flex justify-center gap-2 mt-2">
                <Fingerprint className="w-4 h-4 text-[#00FF9C]" />
                <Eye className="w-4 h-4 text-[#00FF9C]" />
                <Mic className="w-4 h-4 text-[#00FF9C]" />
              </div>
            </div>
          </div>
        </div>
      </motion.div>
    </div>
  );
};

const BiometricSetup = ({ onComplete }) => {
  const [currentStep, setCurrentStep] = useState(0);
  const [isScanning, setIsScanning] = useState(false);
  
  const biometricTypes = [
    { name: 'Face ID', icon: Eye, color: 'text-blue-400', description: 'Facial recognition for secure access' },
    { name: 'Fingerprint', icon: Fingerprint, color: 'text-green-400', description: 'Touch biometric authentication' },
    { name: 'Voice Print', icon: Mic, color: 'text-purple-400', description: 'Voice pattern recognition' }
  ];

  const handleSetup = (index) => {
    setCurrentStep(index);
    setIsScanning(true);
    
    // Simulate biometric setup
    setTimeout(() => {
      setIsScanning(false);
      toast.success(`${biometricTypes[index].name} set up successfully!`);
      if (onComplete) onComplete(biometricTypes[index].name.toLowerCase().replace(' ', '_'));
    }, 3000);
  };

  if (isScanning) {
    const currentBiometric = biometricTypes[currentStep];
    const Icon = currentBiometric.icon;
    
    return (
      <div className="text-center space-y-6 py-8">
        <motion.div
          animate={{ scale: [1, 1.1, 1], rotate: [0, 5, -5, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className={`w-24 h-24 mx-auto rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center`}
        >
          <Icon className={`w-12 h-12 ${currentBiometric.color}`} />
        </motion.div>
        <div>
          <h3 className="text-xl font-bold text-white">Setting up {currentBiometric.name}</h3>
          <p className="text-gray-400">{currentBiometric.description}</p>
        </div>
        <div className="flex justify-center">
          <div className="flex gap-1">
            {[0,1,2].map(i => (
              <div key={i} className={`w-2 h-2 rounded-full ${i <= (Date.now() % 3) ? 'bg-[#00FF9C]' : 'bg-gray-600'}`} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <h3 className="text-xl font-bold text-white text-center mb-6">Set Up Biometric Security</h3>
      {biometricTypes.map((biometric, index) => {
        const Icon = biometric.icon;
        return (
          <Card key={biometric.name} className="bg-gradient-to-r from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-white/20 transition-all cursor-pointer" onClick={() => handleSetup(index)}>
            <CardContent className="p-4 flex items-center gap-4">
              <div className="p-3 bg-white/10 rounded-xl">
                <Icon className={`w-6 h-6 ${biometric.color}`} />
              </div>
              <div className="flex-1">
                <h4 className="font-bold text-white">{biometric.name}</h4>
                <p className="text-sm text-gray-400">{biometric.description}</p>
              </div>
              <Button variant="outline" size="sm">Set Up</Button>
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
};


export default function IdentityPage() {
  const [user, setUser] = useState(null);
  const [handle, setHandle] = useState(null);
  const [showBiometricSetup, setShowBiometricSetup] = useState(false);
  const [biometrics, setBiometrics] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const verificationLevel = 'verified'; // Mock verification level
  const safeAsync = useSafeAsync();

  const fetchUserData = useCallback(async () => {
    setIsLoading(true);
    const { data, error } = await safeAsync(async () => {
      const userData = await User.me();
      if (!userData) throw new Error("User not authenticated");
      
      const handles = await Handle.filter({ owner_email: { '$eq': userData.email } });
      return { userData, handle: handles[0] || null };
    });

    if (error) {
      console.error('Error fetching user data:', error);
      toast.error(error.message || "Failed to load identity data");
    } else if (data) {
      setUser(data.userData);
      setHandle(data.handle);
    }
    setIsLoading(false);
  }, [safeAsync]);
  
  useEffect(() => {
    fetchUserData();
  }, [fetchUserData]);

  const handleBiometricComplete = (type) => {
    setBiometrics(prev => [...new Set([...prev, type])]);
    setShowBiometricSetup(false);
  };

  if (isLoading) {
    return (
        <div className="p-6 max-w-4xl mx-auto text-center flex items-center justify-center h-screen-minus-header"> {/* Adjusted height for better centering */}
            <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 1.5, repeat: Infinity, ease: 'linear' }}
                className="w-10 h-10 mx-auto border-4 border-t-transparent border-[#00FF9C] rounded-full"
            />
        </div>
    );
  }

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-8">
      <Dialog open={showBiometricSetup} onOpenChange={setShowBiometricSetup}>
        <DialogContent className="bg-[#1A1A1A] border-white/20 text-white max-w-md">
          <DialogHeader>
            <DialogTitle>Biometric Security</DialogTitle>
          </DialogHeader>
          <BiometricSetup onComplete={handleBiometricComplete} />
        </DialogContent>
      </Dialog>

      {/* Header */}
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="text-center space-y-4">
          <h1 className="text-4xl font-black bg-gradient-to-r from-white via-[#00FF9C] to-[#5A00FF] bg-clip-text text-transparent">
            Your Universal Identity
          </h1>
          <p className="text-gray-400 text-lg">One identity, endless possibilities</p>
        </div>
      </motion.div>

      {/* Digital ID Card */}
      <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.2 }}>
        {user && handle && (
          <DigitalIDCard 
            user={user} 
            handle={handle} 
            verificationLevel={verificationLevel} 
          />
        )}
        
        <div className="flex justify-center gap-4 mt-6">
          <Button variant="outline" className="border-white/20">
            <Download className="w-4 h-4 mr-2" />
            Save to Wallet
          </Button>
          <Button variant="outline" className="border-white/20">
            <Share2 className="w-4 h-4 mr-2" />
            Share ID
          </Button>
          <Button variant="outline" className="border-white/20">
            <QrCode className="w-4 h-4 mr-2" />
            Show QR
          </Button>
        </div>
      </motion.div>

      <div className="grid md:grid-cols-2 gap-8">
        {/* Security Features */}
        <motion.div initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.4 }}>
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 h-full">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Shield className="w-5 h-5 text-[#00FF9C]" />
                Security Features
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <p className="font-medium text-white">Biometric Authentication</p>
                  <p className="text-xs text-gray-400">{biometrics.length} methods active</p>
                </div>
                <Button onClick={() => setShowBiometricSetup(true)} size="sm" variant="outline">
                  {biometrics.length > 0 ? 'Manage' : 'Set Up'}
                </Button>
              </div>
              
              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <p className="font-medium text-white">Two-Factor Authentication</p>
                  <p className="text-xs text-gray-400">SMS + Email backup</p>
                </div>
                <CheckCircle className="w-5 h-5 text-green-400" />
              </div>

              <div className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                <div>
                  <p className="font-medium text-white">End-to-End Encryption</p>
                  <p className="text-xs text-gray-400">256-bit AES encryption</p>
                </div>
                <Lock className="w-5 h-5 text-[#00FF9C]" />
              </div>

              {biometrics.length > 0 && (
                <div className="pt-4 border-t border-white/20">
                  <p className="text-sm text-gray-400 mb-2">Active Biometrics:</p>
                  <div className="flex gap-2">
                    {biometrics.map(type => (
                      <Badge key={type} className="bg-[#00FF9C]/20 text-[#00FF9C] capitalize">
                        {type.replace('_', ' ')}
                      </Badge>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </motion.div>

        {/* Universal Login Demo */}
        <motion.div initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 }}>
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 h-full">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-2">
                <Key className="w-5 h-5 text-[#00FF9C]" />
                Universal Login
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-400 mb-4">See how "Sign in with Nexyou" replaces traditional logins.</p>
              <Link to={createPageUrl('UniversalLoginDemo')}>
                <Button className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black">
                  Launch Demo
                </Button>
              </Link>
            </CardContent>
          </Card>
        </motion.div>
      </div>

      {/* Identity Verification Levels */}
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.8 }}>
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Identity Verification Levels</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <div className="w-12 h-12 mx-auto bg-gray-600 rounded-full flex items-center justify-center mb-3">
                  <AlertCircle className="w-6 h-6 text-white" />
                </div>
                <h4 className="font-bold text-white">Basic</h4>
                <p className="text-xs text-gray-400">Email verification</p>
              </div>
              
              <div className="text-center p-4 bg-[#00FF9C]/10 rounded-xl border border-[#00FF9C]/30">
                <div className="w-12 h-12 mx-auto bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-full flex items-center justify-center mb-3">
                  <CheckCircle className="w-6 h-6 text-black" />
                </div>
                <h4 className="font-bold text-white">Verified</h4>
                <p className="text-xs text-gray-400">Phone + ID verification</p>
                <Badge className="mt-2 bg-[#00FF9C]/20 text-[#00FF9C]">Current</Badge>
              </div>
              
              <div className="text-center p-4 bg-white/5 rounded-xl">
                <div className="w-12 h-12 mx-auto bg-gradient-to-br from-[#FFD700] to-[#FFA500] rounded-full flex items-center justify-center mb-3">
                  <Shield className="w-6 h-6 text-black" />
                </div>
                <h4 className="font-bold text-white">Premium</h4>
                <p className="text-xs text-gray-400">Background check + biometrics</p>
                <Button size="sm" className="mt-2 bg-[#FFD700] text-black">Upgrade</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
