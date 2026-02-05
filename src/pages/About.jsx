import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  BookOpen, Users, Globe, Zap, Shield,
  Smartphone, Brain, Wallet, MessageCircle
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { motion } from 'framer-motion';

const FeatureCard = ({ icon: Icon, title, description, status = "Live" }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    whileHover={{ y: -5 }}
  >
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 h-full">
      <CardHeader>
        <div className="flex items-start justify-between">
          <Icon className="w-8 h-8 text-[#00FF9C] mb-3" />
          <Badge className={status === 'Live' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'}>
            {status}
          </Badge>
        </div>
        <CardTitle className="text-white text-lg">{title}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-gray-400 text-sm">{description}</p>
      </CardContent>
    </Card>
  </motion.div>
);

export default function About() {
  const coreFeatures = [
    {
      icon: Shield,
      title: "Universal @Handle",
      description: "Your permanent digital identity that works everywhere. One handle, infinite possibilities.",
      status: "Live"
    },
    {
      icon: Brain,
      title: "AI Butler & Assistant",
      description: "Personal AI that learns your preferences and helps with real-world tasks like booking flights.",
      status: "Live"
    },
    {
      icon: MessageCircle,
      title: "Secure Messaging",
      description: "End-to-end encrypted conversations with translation and ephemeral connection options.",
      status: "Live"
    },
    {
      icon: Wallet,
      title: "Global Wallet",
      description: "Multi-currency wallet supporting fiat and crypto for seamless worldwide transactions.",
      status: "Live"
    },
    {
      icon: Globe,
      title: "Drop Mode",
      description: "Location-based discovery to find and connect with people nearby in real-time.",
      status: "Live"
    },
    {
      icon: Zap,
      title: "Smart Automations",
      description: "Context-aware profile switching based on location, time, and calendar events.",
      status: "Live"
    }
  ];

  const advancedFeatures = [
    {
      icon: Users,
      title: "DAO Governance",
      description: "Participate in decentralized decision-making for platform features and treasury management."
    },
    {
      icon: Smartphone,
      title: "Government Integration",
      description: "Pay taxes, renew licenses, and access public services directly through the app."
    }
  ];

  return (
    <div className="min-h-screen bg-[#0A0A0A] text-white p-6">
      <div className="max-w-6xl mx-auto space-y-12">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: -30 }}
          animate={{ opacity: 1, y: 0 }}
          className="text-center space-y-6"
        >
          <div className="flex justify-center">
            <div className="w-20 h-20 bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] rounded-2xl flex items-center justify-center">
              <BookOpen className="w-10 h-10 text-black" />
            </div>
          </div>
          <h1 className="text-5xl font-black bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] bg-clip-text text-transparent">
            Nexyou
          </h1>
          <p className="text-xl text-gray-300 max-w-2xl mx-auto">
            The Global AI Super App - Your universal digital identity and life management platform
          </p>
          <div className="flex justify-center gap-4">
            <Link to={createPageUrl('FeatureMap')}>
              <Button className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
                Explore All Features
              </Button>
            </Link>
            <Link to={createPageUrl('Claim')}>
              <Button variant="outline" className="border-white/20 text-white hover:bg-white/10">
                Get Started
              </Button>
            </Link>
          </div>
        </motion.div>

        {/* Core Features */}
        <section>
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Core Features</h2>
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
            {coreFeatures.map((feature, index) => (
              <FeatureCard key={index} {...feature} />
            ))}
          </div>
        </section>

        {/* Advanced Features */}
        <section>
          <h2 className="text-3xl font-bold text-white mb-8 text-center">Advanced Capabilities</h2>
          <div className="grid md:grid-cols-2 gap-6">
            {advancedFeatures.map((feature, index) => (
              <FeatureCard key={index} {...feature} />
            ))}
          </div>
        </section>

        {/* Vision Statement */}
        <motion.section
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.5 }}
        >
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="text-white text-2xl text-center">Our Vision</CardTitle>
            </CardHeader>
            <CardContent className="text-center space-y-4">
              <p className="text-gray-300 text-lg">
                Nexyou represents the future of digital identity - a world where one universal handle 
                connects you to everything, AI seamlessly manages your life, and global connectivity 
                breaks down all barriers.
              </p>
              <div className="flex justify-center gap-6 pt-6">
                <div className="text-center">
                  <div className="text-2xl font-bold text-[#00FF9C]">50+</div>
                  <div className="text-sm text-gray-400">Features</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-[#5A00FF]">∞</div>
                  <div className="text-sm text-gray-400">Possibilities</div>
                </div>
                <div className="text-center">
                  <div className="text-2xl font-bold text-[#00FF9C]">1</div>
                  <div className="text-sm text-gray-400">Identity</div>
                </div>
              </div>
            </CardContent>
          </Card>
        </motion.section>
      </div>
    </div>
  );
}