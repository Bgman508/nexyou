import React, { useState, useEffect, useCallback } from 'react';
import { PublicService } from '@/entities/PublicService';
import { DigitalID } from '@/entities/DigitalID';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Building, FileText, CreditCard, Shield, Clock,
  CheckCircle, AlertCircle, DollarSign, Phone
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const ServiceCard = ({ service, onUse }) => {
  const getServiceIcon = (type) => {
    switch (type) {
      case 'utility': return <Building className="w-6 h-6 text-blue-400" />;
      case 'tax': return <FileText className="w-6 h-6 text-green-400" />;
      case 'dmv': return <CreditCard className="w-6 h-6 text-purple-400" />;
      case 'permit': return <Shield className="w-6 h-6 text-orange-400" />;
      default: return <Building className="w-6 h-6 text-gray-400" />;
    }
  };

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-blue-500/50 transition-all">
      <CardHeader>
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            {getServiceIcon(service.service_type)}
            <div>
              <CardTitle className="text-white text-lg">{service.service_name}</CardTitle>
              <p className="text-sm text-gray-400">{service.government_agency}</p>
            </div>
          </div>
          <Badge className="bg-blue-500/20 text-blue-400">
            {service.country}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-2 gap-4 text-sm">
          {service.fee_structure?.base_fee && (
            <div className="flex items-center gap-2">
              <DollarSign className="w-4 h-4 text-gray-400" />
              <span className="text-white">${service.fee_structure.base_fee}</span>
            </div>
          )}
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-gray-400" />
            <span className="text-white">{service.processing_time || 'N/A'}</span>
          </div>
        </div>

        {service.contact_info?.phone && (
          <div className="flex items-center gap-2 text-sm">
            <Phone className="w-4 h-4 text-gray-400" />
            <span className="text-gray-300">{service.contact_info.phone}</span>
          </div>
        )}

        <Button onClick={() => onUse(service)} className="w-full bg-blue-600 hover:bg-blue-700">
          Use Service
        </Button>
      </CardContent>
    </Card>
  );
};

const DigitalIDCard = ({ digitalId, onUpdate }) => {
  const getVerificationLevel = (level) => {
    switch (level) {
      case 'government_verified':
        return { icon: CheckCircle, color: 'text-green-400', bg: 'bg-green-500/20', label: 'Government Verified' };
      case 'biometric_verified':
        return { icon: Shield, color: 'text-blue-400', bg: 'bg-blue-500/20', label: 'Biometric Verified' };
      default:
        return { icon: AlertCircle, color: 'text-yellow-400', bg: 'bg-yellow-500/20', label: 'Basic Verification' };
    }
  };

  const verification = getVerificationLevel(digitalId?.verification_level || 'basic');
  const VerificationIcon = verification.icon;

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardHeader>
        <CardTitle className="text-white flex items-center gap-3">
          <Shield className="w-6 h-6 text-blue-400" />
          Digital Identity
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className={`p-3 rounded-lg ${verification.bg} flex items-center gap-3`}>
          <VerificationIcon className={`w-5 h-5 ${verification.color}`} />
          <div>
            <p className={`font-medium ${verification.color}`}>{verification.label}</p>
            <p className="text-xs text-gray-400">ID Status</p>
          </div>
        </div>

        {digitalId?.documents && digitalId.documents.length > 0 && (
          <div>
            <p className="text-sm font-medium text-gray-300 mb-2">Registered Documents:</p>
            <div className="space-y-1">
              {digitalId.documents.slice(0, 3).map((doc, index) => (
                <div key={index} className="flex justify-between items-center text-sm">
                  <span className="text-gray-400 capitalize">{doc.type?.replace('_', ' ')}</span>
                  <CheckCircle className={`w-4 h-4 ${doc.verified ? 'text-green-400' : 'text-gray-500'}`} />
                </div>
              ))}
            </div>
          </div>
        )}

        <Dialog>
          <DialogTrigger asChild>
            <Button className="w-full" variant="outline">
              {digitalId ? 'Update ID' : 'Setup Digital ID'}
            </Button>
          </DialogTrigger>
          <DialogContent className="bg-[#1A1A1A] border-white/10 text-white">
            <DialogHeader>
              <DialogTitle>Digital Identity Setup</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <p className="text-sm text-gray-400">
                Digital ID allows seamless interaction with government services and secure verification.
              </p>
              <Input placeholder="Government ID Number" className="bg-white/5 border-white/20" />
              <Button onClick={() => onUpdate()} className="w-full bg-blue-600">
                {digitalId ? 'Update' : 'Setup'} Digital ID
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </CardContent>
    </Card>
  );
};

export default function Government() {
  const [services, setServices] = useState([]);
  const [digitalId, setDigitalId] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [user, setUser] = useState(null);

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    try {
      const currentUser = await User.me();
      setUser(currentUser);

      const [publicServices, userDigitalId] = await Promise.all([
        PublicService.list(),
        DigitalID.filter({ user_email: { '$eq': currentUser.email } })
      ]);

      setServices(publicServices);
      if (userDigitalId.length > 0) {
        setDigitalId(userDigitalId[0]);
      }
    } catch (err) {
      toast.error('Failed to load government services.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleUseService = (service) => {
    toast.info(`Redirecting to ${service.service_name}... (Demo mode)`);
  };

  const handleUpdateDigitalId = async () => {
    try {
      if (digitalId) {
        await DigitalID.update(digitalId.id, { verification_level: 'government_verified' });
      } else {
        await DigitalID.create({ 
          user_email: user.email,
          verification_level: 'basic'
        });
      }
      toast.success('Digital ID updated successfully!');
      fetchData();
    } catch (err) {
      toast.error('Failed to update digital ID.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading government services..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Building className="text-blue-500" />
            Government Services
          </h1>
          <p className="text-gray-400 mt-2">Access public services and manage your digital identity</p>
        </motion.div>

        <Tabs defaultValue="services" className="space-y-6">
          <TabsList className="grid w-full grid-cols-2 bg-white/5">
            <TabsTrigger value="services">Public Services</TabsTrigger>
            <TabsTrigger value="identity">Digital Identity</TabsTrigger>
          </TabsList>

          <TabsContent value="services">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {services.length > 0 ? services.map(service => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  onUse={handleUseService}
                />
              )) : (
                <div className="col-span-full text-center py-12 border-2 border-dashed border-white/10 rounded-2xl">
                  <Building className="w-16 h-16 text-gray-600 mx-auto mb-4" />
                  <h3 className="text-xl font-bold text-white">No services available</h3>
                  <p className="text-gray-400">Government services will appear here when available</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="identity">
            <div className="max-w-md mx-auto">
              <DigitalIDCard digitalId={digitalId} onUpdate={handleUpdateDigitalId} />
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}