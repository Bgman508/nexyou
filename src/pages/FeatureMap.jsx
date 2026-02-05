import React from 'react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowRight, Zap, Brain, Users, BarChart3, Palette, Star, CreditCard, Gamepad, Globe, Tv, Radio, Heart, Car, Compass, LifeBuoy, DollarSign, Coffee, GitBranch, Lock, Bell, MessageCircle, AtSign } from 'lucide-react';
import { StaggerContainer } from '../components/ui/animations';

const features = [
  { name: 'Profile', href: 'Profile', icon: <AtSign />, description: 'Manage your public identity and QR code.' },
  { name: 'Drop Mode', href: 'DropMode', icon: <Zap />, description: 'Connect with people around you in real-time.' },
  { name: 'AI Butler', href: 'AIButler', icon: <Brain />, description: 'Get smart networking insights and assistance.' },
  { name: 'Inbox', href: 'Inbox', icon: <MessageCircle />, description: 'View and manage your conversations.' },
  { name: 'Analytics', href: 'Analytics', icon: <BarChart3 />, description: 'Track your profile performance and audience.' },
  { name: 'QR Designer', href: 'QRDesigner', icon: <Palette />, description: 'Create and customize unique QR codes.' },
  { name: 'Automations', href: 'Automations', icon: <GitBranch />, description: 'Set rules to automate your profile.' },
  { name: 'Teams', href: 'Teams', icon: <Users />, description: 'Collaborate with your team or organization.' },
  { name: 'Creator Hub', href: 'CreatorHub', icon: <Star />, description: 'Monetize your profile and content.' },
  { name: 'Wallet', href: 'Wallet', icon: <CreditCard />, description: 'Manage your peer-to-peer payments.' },
  { name: 'Gamification', href: 'Gamification', icon: <Gamepad />, description: 'View your stats, badges, and level up.' },
  { name: 'Global Features', href: 'GlobalSIM', icon: <Globe />, description: 'Manage your global data plan.' },
  { name: 'Studio Mode', href: 'StudioMode', icon: <Tv />, description: 'Manage your content creation studio.' },
  { name: 'Shout Mode', href: 'ShoutMode', icon: <Radio />, description: 'Broadcast messages to your vicinity.' },
  { name: 'Ephemeral Connections', href: 'EphemeralConnections', icon: <Heart />, description: 'Manage temporary connections.' },
  { name: 'Fitness Mode', href: 'FitnessMode', icon: <Heart />, description: 'Track your fitness goals.' },
  { name: 'Car Mode', href: 'CarMode', icon: <Car />, description: 'Optimize your profile for driving.' },
  { name: 'AR View', href: 'ARView', icon: <Compass />, description: 'View your network in augmented reality.' },
  { name: 'Disaster Mode', href: 'DisasterMode', icon: <LifeBuoy />, description: 'Emergency check-ins and mesh networking.' },
  { name: 'DAO', href: 'DAOPage', icon: <DollarSign />, description: 'Participate in decentralized governance.' },
  { name: 'Daily Life', href: 'DailyLife', icon: <Coffee />, description: 'Integrate daily tasks and services.' },
  { name: 'AI Assistant', href: 'AIAssistant', icon: <Brain />, description: 'Your personal AI for various tasks.' },
  { name: 'Privacy', href: 'Privacy', icon: <Lock />, description: 'Manage your privacy settings.' },
  { name: 'Notifications', href: 'Settings', icon: <Bell />, description: 'Configure your notification preferences.' },
];

const FeatureCard = ({ feature }) => (
  <Link to={createPageUrl(feature.href)}>
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 h-full flex flex-col hover:border-[#00FF9C]/50 transition-all duration-300 group">
      <CardHeader className="flex-grow">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/10 rounded-lg flex items-center justify-center text-[#00FF9C]">
              {feature.icon}
            </div>
            <CardTitle className="text-white text-lg">{feature.name}</CardTitle>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-gray-400 text-sm mb-4 flex-grow">{feature.description}</p>
        <div className="text-[#00FF9C] flex items-center gap-1 text-sm font-medium group-hover:gap-2 transition-all">
          <span>Go to {feature.name}</span>
          <ArrowRight className="w-4 h-4" />
        </div>
      </CardContent>
    </Card>
  </Link>
);

export default function FeatureMap() {
  return (
    <div className="p-6 max-w-7xl mx-auto">
      <div className="text-left mb-10">
        <h1 className="text-4xl font-black text-white">Feature Hub</h1>
        <p className="text-gray-400 mt-2">Explore all the powerful features Nexyou has to offer.</p>
      </div>

      <StaggerContainer className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {features.map((feature) => (
          <FeatureCard key={feature.name} feature={feature} />
        ))}
      </StaggerContainer>
    </div>
  );
}