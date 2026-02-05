import React, { useState, useEffect, useCallback } from 'react';
import { QRCode } from '@/entities/QRCode';
import { Handle } from '@/entities/Handle';
import { User } from '@/entities/User';
import { generateAdvancedQR } from '@/functions/generateAdvancedQR';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Slider } from '@/components/ui/slider';
import { Palette, Image as ImageIcon, Frame, Download, Save, RefreshCw } from 'lucide-react';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const ColorPicker = ({ color, onChange }) => (
  <Input 
    type="color" 
    value={color} 
    onChange={(e) => onChange(e.target.value)} 
    className="w-16 h-10 p-1"
  />
);

export default function QRDesigner() {
  const [handle, setHandle] = useState(null);
  const [qrDesigns, setQrDesigns] = useState([]);
  const [selectedDesign, setSelectedDesign] = useState(null);
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const fetchQRDesigns = useCallback(async (handleId) => {
    try {
      const designs = await QRCode.filter({ handle_id: { '$eq': handleId } });
      if (designs.length > 0) {
        setQrDesigns(designs);
        setSelectedDesign(designs[0]);
      } else {
        // Create a default design if none exists
        const defaultDesign = await QRCode.create({
          handle_id: handleId,
          name: 'Default',
          design: {
            style: 'square',
            colors: { foreground: '#000000', background: '#FFFFFF', gradient: false },
            logo: { enabled: false, url: '', size: 20 },
            frame: { enabled: false, text: 'SCAN ME', color: '#000000' }
          }
        });
        setQrDesigns([defaultDesign]);
        setSelectedDesign(defaultDesign);
      }
    } catch (err) {
      toast.error('Failed to load QR designs.');
      console.error(err);
    }
  }, []);

  const generateQRCode = useCallback(async (design) => {
    if (!handle || !design) return;
    setIsGenerating(true);
    try {
      const response = await generateAdvancedQR({ handle: handle.handle, design: design.design });
      setQrCodeUrl(response.data.qrCode);
    } catch (err) {
      toast.error('Failed to generate QR code.');
      console.error(err);
    } finally {
      setIsGenerating(false);
    }
  }, [handle]);
  
  useEffect(() => {
    const init = async () => {
      setIsLoading(true);
      try {
        const user = await User.me();
        const handles = await Handle.filter({ owner_email: { '$eq': user.email } });
        if (handles.length > 0) {
          setHandle(handles[0]);
          await fetchQRDesigns(handles[0].id);
        } else {
          toast.error("You need a handle to design a QR code.");
        }
      } catch (err) {
        toast.error("Please log in to access the QR Designer.");
      }
      setIsLoading(false);
    };
    init();
  }, [fetchQRDesigns]);

  useEffect(() => {
    if (selectedDesign) {
      generateQRCode(selectedDesign);
    }
  }, [selectedDesign, generateQRCode]);

  const updateDesign = (path, value) => {
    const keys = path.split('.');
    setSelectedDesign(prev => {
      const newDesign = { ...prev };
      let current = newDesign;
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      current[keys[keys.length - 1]] = value;
      return newDesign;
    });
  };

  const saveDesign = async () => {
    if (!selectedDesign) return;
    try {
      await QRCode.update(selectedDesign.id, { design: selectedDesign.design });
      toast.success('Design saved!');
    } catch (error) {
      toast.error('Failed to save design.');
    }
  };

  const handleDownload = () => {
    if (!qrCodeUrl) return;
    const link = document.createElement('a');
    link.href = qrCodeUrl;
    link.download = `${handle.handle}-custom-qr.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading QR Designer..." />;
  }

  if (!handle) {
    return (
      <div className="p-6 text-center text-white">
        <p>Please claim a handle to start designing your QR codes.</p>
      </div>
    );
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-5xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* QR Preview */}
        <div className="lg:col-span-1 flex flex-col items-center gap-4">
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 w-full">
            <CardHeader><CardTitle className="text-white">QR Code Preview</CardTitle></CardHeader>
            <CardContent>
              <div className="aspect-square bg-gray-700/50 rounded-lg flex items-center justify-center">
                {isGenerating ? (
                  <LoadingSpinner />
                ) : qrCodeUrl ? (
                  <img src={qrCodeUrl} alt="Custom QR Code" className="w-full h-full object-contain" />
                ) : (
                  <p className="text-gray-400">QR will appear here</p>
                )}
              </div>
            </CardContent>
          </Card>
          <div className="grid grid-cols-2 gap-3 w-full">
            <Button onClick={handleDownload} disabled={!qrCodeUrl || isGenerating}><Download className="w-4 h-4 mr-2"/>Download</Button>
            <Button onClick={() => generateQRCode(selectedDesign)} disabled={isGenerating}>
              <RefreshCw className={`w-4 h-4 mr-2 ${isGenerating ? 'animate-spin' : ''}`} />
              Regenerate
            </Button>
          </div>
          <Button onClick={saveDesign} className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
            <Save className="w-4 h-4 mr-2" />
            Save Design
          </Button>
        </div>

        {/* Customization Panel */}
        <div className="lg:col-span-2">
          {selectedDesign && (
             <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardHeader><CardTitle className="text-white">Customize Your QR</CardTitle></CardHeader>
              <CardContent>
                <Tabs defaultValue="style">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="style"><Palette className="w-4 h-4 mr-2" />Style</TabsTrigger>
                    <TabsTrigger value="logo"><ImageIcon className="w-4 h-4 mr-2" />Logo</TabsTrigger>
                    <TabsTrigger value="frame"><Frame className="w-4 h-4 mr-2" />Frame</TabsTrigger>
                  </TabsList>
                  <TabsContent value="style" className="pt-4 space-y-4">
                    <div>
                      <label className="text-sm font-medium text-gray-300">Style</label>
                      <Select value={selectedDesign.design.style} onValueChange={val => updateDesign('design.style', val)}>
                        <SelectTrigger><SelectValue/></SelectTrigger>
                        <SelectContent>
                          <SelectItem value="square">Square</SelectItem>
                          <SelectItem value="dots">Dots</SelectItem>
                          <SelectItem value="round">Round</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                     <div>
                      <label className="text-sm font-medium text-gray-300">Colors</label>
                      <div className="flex gap-4">
                        <div className="flex-1">
                          <p className="text-xs text-gray-400">Foreground</p>
                          <ColorPicker color={selectedDesign.design.colors.foreground} onChange={val => updateDesign('design.colors.foreground', val)} />
                        </div>
                        <div className="flex-1">
                          <p className="text-xs text-gray-400">Background</p>
                          <ColorPicker color={selectedDesign.design.colors.background} onChange={val => updateDesign('design.colors.background', val)} />
                        </div>
                      </div>
                    </div>
                  </TabsContent>
                  <TabsContent value="logo" className="pt-4 space-y-4">
                     <div>
                      <label className="text-sm font-medium text-gray-300">Logo Image URL</label>
                      <Input 
                        placeholder="https://your.logo/image.png" 
                        value={selectedDesign.design.logo.url}
                        onChange={e => updateDesign('design.logo.url', e.target.value)}
                        onBlur={() => updateDesign('design.logo.enabled', !!selectedDesign.design.logo.url)}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-300">Logo Size</label>
                      <Slider
                        defaultValue={[selectedDesign.design.logo.size]}
                        max={40}
                        step={1}
                        onValueChange={([val]) => updateDesign('design.logo.size', val)}
                        disabled={!selectedDesign.design.logo.enabled}
                      />
                    </div>
                  </TabsContent>
                  <TabsContent value="frame" className="pt-4 space-y-4">
                     <div className="flex items-center space-x-2">
                        <Input type="checkbox" id="frame-enabled" checked={selectedDesign.design.frame.enabled} onCheckedChange={val => updateDesign('design.frame.enabled', val)} />
                        <label htmlFor="frame-enabled" className="text-sm font-medium text-white">Enable Frame</label>
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-300">Frame Text</label>
                      <Input 
                        value={selectedDesign.design.frame.text}
                        onChange={e => updateDesign('design.frame.text', e.target.value)}
                        disabled={!selectedDesign.design.frame.enabled}
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-gray-300">Frame Color</label>
                      <ColorPicker 
                        color={selectedDesign.design.frame.color}
                        onChange={val => updateDesign('design.frame.color', val)} 
                        disabled={!selectedDesign.design.frame.enabled}
                      />
                    </div>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}