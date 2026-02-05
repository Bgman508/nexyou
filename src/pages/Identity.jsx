import React, { useState, useEffect, useCallback } from 'react';
import { DigitalID } from '@/entities/DigitalID';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Shield, FileText, UserCheck, Plus, Edit, Trash2, 
  Heart, Phone, AlertTriangle, Fingerprint, Eye
} from 'lucide-react';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const DocumentCard = ({ document, onEdit, onDelete }) => {
  const getDocumentIcon = (type) => {
    const icons = {
      passport: <FileText className="text-blue-500" />,
      drivers_license: <FileText className="text-green-500" />,
      national_id: <FileText className="text-purple-500" />,
      visa: <FileText className="text-yellow-500" />,
      vaccination_card: <Heart className="text-red-500" />
    };
    return icons[type] || <FileText />;
  };

  return (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
      <CardContent className="p-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="text-2xl">{getDocumentIcon(document.type)}</div>
          <div>
            <h4 className="font-bold text-white capitalize">{document.type.replace('_', ' ')}</h4>
            <p className="text-sm text-gray-400">#{document.document_number}</p>
            <p className="text-xs text-gray-500">Expires: {new Date(document.expiry_date).toLocaleDateString()}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {document.verified ? (
            <Badge className="bg-green-500/20 text-green-400">Verified</Badge>
          ) : (
            <Badge variant="outline" className="text-gray-400">Pending</Badge>
          )}
          <Button variant="ghost" size="icon" onClick={() => onEdit(document)}>
            <Edit className="w-4 h-4" />
          </Button>
          <Button variant="ghost" size="icon" onClick={() => onDelete(document.id)}>
            <Trash2 className="w-4 h-4 text-red-500" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

const EmergencyContactCard = ({ contact, onEdit, onDelete }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 bg-red-500/20 rounded-full flex items-center justify-center">
          <Phone className="w-5 h-5 text-red-400" />
        </div>
        <div>
          <h4 className="font-bold text-white">{contact.name}</h4>
          <p className="text-sm text-gray-400">{contact.relationship}</p>
          <p className="text-xs text-gray-500">{contact.phone}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" size="icon" onClick={() => onEdit(contact)}>
          <Edit className="w-4 h-4" />
        </Button>
        <Button variant="ghost" size="icon" onClick={() => onDelete(contact)}>
          <Trash2 className="w-4 h-4 text-red-500" />
        </Button>
      </div>
    </CardContent>
  </Card>
);

export default function Identity() {
  const [digitalID, setDigitalID] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');

  const fetchDigitalID = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      let userIDs = await DigitalID.filter({ user_email: { '$eq': user.email } });
      
      if (userIDs.length === 0) {
        // Create a new digital ID profile
        const newID = await DigitalID.create({
          user_email: user.email,
          verification_level: 'basic',
          documents: [],
          emergency_contacts: [],
          health_records: { allergies: [], medications: [], vaccinations: [] }
        });
        setDigitalID(newID);
      } else {
        setDigitalID(userIDs[0]);
      }
    } catch (err) {
      toast.error("Failed to load your digital identity.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchDigitalID();
  }, [fetchDigitalID]);

  const addEmergencyContact = async (contactData) => {
    if (!digitalID) return;
    try {
      const updatedContacts = [...digitalID.emergency_contacts, contactData];
      await DigitalID.update(digitalID.id, { emergency_contacts: updatedContacts });
      setDigitalID({...digitalID, emergency_contacts: updatedContacts});
      toast.success('Emergency contact added.');
    } catch (error) {
      toast.error('Failed to add emergency contact.');
    }
  };

  const removeEmergencyContact = async (contactToRemove) => {
    if (!digitalID) return;
    try {
      const updatedContacts = digitalID.emergency_contacts.filter(c => c.name !== contactToRemove.name);
      await DigitalID.update(digitalID.id, { emergency_contacts: updatedContacts });
      setDigitalID({...digitalID, emergency_contacts: updatedContacts});
      toast.success('Emergency contact removed.');
    } catch (error) {
      toast.error('Failed to remove emergency contact.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Identity..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Shield /> Digital Identity
            </h1>
            <p className="text-gray-400">Secure, verifiable identity for the digital world.</p>
          </div>
          <Badge className={`${
            digitalID?.verification_level === 'government_verified' ? 'bg-green-500/20 text-green-400' :
            digitalID?.verification_level === 'biometric_verified' ? 'bg-blue-500/20 text-blue-400' :
            'bg-yellow-500/20 text-yellow-400'
          }`}>
            {digitalID?.verification_level?.replace('_', ' ') || 'Basic'}
          </Badge>
        </div>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="documents">Documents</TabsTrigger>
            <TabsTrigger value="emergency">Emergency</TabsTrigger>
            <TabsTrigger value="health">Health</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <UserCheck />
                    Verification Level
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-[#00FF9C] capitalize">
                    {digitalID?.verification_level?.replace('_', ' ') || 'Basic'}
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    {digitalID?.verification_level === 'basic' && 'Email verified only'}
                    {digitalID?.verification_level === 'government_verified' && 'Government ID verified'}
                    {digitalID?.verification_level === 'biometric_verified' && 'Biometric data verified'}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <FileText />
                    Documents
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-white">{digitalID?.documents?.length || 0}</p>
                  <p className="text-sm text-gray-400 mt-2">Verified documents on file</p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white flex items-center gap-2">
                    <Fingerprint />
                    Biometric Status
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-2xl font-bold text-yellow-400">
                    {digitalID?.biometric_data ? 'Active' : 'Not Set'}
                  </p>
                  <p className="text-sm text-gray-400 mt-2">Biometric authentication</p>
                </CardContent>
              </Card>
            </div>

            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader>
                <CardTitle className="text-white">Quick Actions</CardTitle>
              </CardHeader>
              <CardContent className="flex gap-4">
                <Button className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black">
                  <Eye className="w-4 h-4 mr-2" />
                  Verify with Biometrics
                </Button>
                <Button variant="outline">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Document
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="documents" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white">Identity Documents</h3>
              <Button><Plus className="w-4 h-4 mr-2" />Add Document</Button>
            </div>
            {digitalID?.documents?.length === 0 ? (
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-8 text-center">
                <FileText className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No Documents Added</h3>
                <p className="text-gray-400 mb-4">Add your first identity document to increase your verification level.</p>
                <Button><Plus className="w-4 h-4 mr-2" />Add Your First Document</Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {digitalID.documents.map((doc, index) => (
                  <DocumentCard key={index} document={doc} onEdit={() => {}} onDelete={() => {}} />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="emergency" className="space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-xl font-bold text-white">Emergency Contacts</h3>
              <Button><Plus className="w-4 h-4 mr-2" />Add Contact</Button>
            </div>
            {digitalID?.emergency_contacts?.length === 0 ? (
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-8 text-center">
                <AlertTriangle className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white mb-2">No Emergency Contacts</h3>
                <p className="text-gray-400 mb-4">Add emergency contacts for critical situations.</p>
                <Button><Plus className="w-4 h-4 mr-2" />Add Emergency Contact</Button>
              </Card>
            ) : (
              <div className="space-y-4">
                {digitalID.emergency_contacts.map((contact, index) => (
                  <EmergencyContactCard 
                    key={index} 
                    contact={contact} 
                    onEdit={() => {}} 
                    onDelete={() => removeEmergencyContact(contact)} 
                  />
                ))}
              </div>
            )}
          </TabsContent>

          <TabsContent value="health" className="space-y-4">
            <h3 className="text-xl font-bold text-white">Health Records</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Blood Type & Allergies</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-bold text-white">
                    {digitalID?.health_records?.blood_type || 'Not specified'}
                  </p>
                  <p className="text-sm text-gray-400 mt-2">
                    Allergies: {digitalID?.health_records?.allergies?.join(', ') || 'None listed'}
                  </p>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white">Vaccinations</CardTitle>
                </CardHeader>
                <CardContent>
                  <p className="text-lg font-bold text-white">
                    {digitalID?.health_records?.vaccinations?.length || 0} Records
                  </p>
                  <p className="text-sm text-gray-400 mt-2">Vaccination history on file</p>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}