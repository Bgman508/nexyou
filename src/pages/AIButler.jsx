
import React, { useState, useEffect, useCallback } from 'react';
import { InvokeLLM } from '@/integrations/Core';
import { ConnectionRecommendation } from '@/entities/ConnectionRecommendation';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Brain, Sparkles, Users, MessageSquare, TrendingUp, 
  Lightbulb, Send, Bot, User as UserIcon
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const ChatMessage = ({ message, isUser }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`flex gap-3 mb-4 ${isUser ? 'flex-row-reverse' : ''}`}
  >
    <div className={`w-8 h-8 rounded-full flex items-center justify-center ${
      isUser ? 'bg-[#00FF9C] text-black' : 'bg-purple-500/20 text-purple-400'
    }`}>
      {isUser ? <UserIcon className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
    </div>
    <div className={`max-w-md p-3 rounded-2xl ${
      isUser 
        ? 'bg-[#00FF9C] text-black ml-auto' 
        : 'bg-white/10 text-white'
    }`}>
      <p className="text-sm">{message.content}</p>
      <p className="text-xs mt-1 opacity-60">
        {new Date(message.timestamp).toLocaleTimeString()}
      </p>
    </div>
  </motion.div>
);

const RecommendationCard = ({ recommendation, onConnect, onDismiss }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardHeader>
      <div className="flex justify-between items-start">
        <div>
          <CardTitle className="text-white text-lg">@{recommendation.recommended_handle}</CardTitle>
          <div className="flex items-center gap-2 mt-2">
            <Badge className="bg-green-500/20 text-green-400">
              {Math.round(recommendation.match_score * 100)}% Match
            </Badge>
          </div>
        </div>
      </div>
    </CardHeader>
    <CardContent className="space-y-4">
      <div>
        <h4 className="text-sm font-medium text-gray-300 mb-2">Why you should connect:</h4>
        <ul className="text-xs text-gray-400 space-y-1">
          {recommendation.match_reasons.slice(0, 3).map((reason, idx) => (
            <li key={idx} className="flex items-center gap-2">
              <Sparkles className="w-3 h-3 text-[#00FF9C]" />
              {reason}
            </li>
          ))}
        </ul>
      </div>
      
      {recommendation.icebreaker_suggestions?.length > 0 && (
        <div>
          <h4 className="text-sm font-medium text-gray-300 mb-2">Conversation starter:</h4>
          <p className="text-xs text-purple-300 bg-purple-500/10 p-2 rounded-lg">
            "{recommendation.icebreaker_suggestions[0]}"
          </p>
        </div>
      )}

      <div className="flex gap-2">
        <Button onClick={() => onConnect(recommendation)} size="sm" className="bg-[#00FF9C] text-black flex-1">
          Connect
        </Button>
        <Button onClick={() => onDismiss(recommendation)} size="sm" variant="outline" className="border-white/20 text-white">
          Pass
        </Button>
      </div>
    </CardContent>
  </Card>
);

export default function AIButler() {
  const [chatMessages, setChatMessages] = useState([]);
  const [currentMessage, setCurrentMessage] = useState('');
  const [recommendations, setRecommendations] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('chat');

  const fetchRecommendations = useCallback(async () => {
    try {
      const user = await User.me();
      const userRecommendations = await ConnectionRecommendation.filter(
        { user_email: { '$eq': user.email }, status: { '$eq': 'active' } }
      );
      setRecommendations(userRecommendations);
    } catch (err) {
      console.error('Failed to fetch recommendations:', err);
    }
  }, []);

  useEffect(() => {
    const welcomeMessage = {
      content: "Hello! I'm your AI Butler. I can help you with networking insights, connection recommendations, and answer questions about using Nexyou effectively. What would you like to know?",
      timestamp: new Date().toISOString(),
      isUser: false
    };
    
    setChatMessages([welcomeMessage]);
    fetchRecommendations();
  }, [fetchRecommendations]);

  const sendMessage = async () => {
    if (!currentMessage.trim() || isLoading) return;

    const userMessage = {
      content: currentMessage,
      timestamp: new Date().toISOString(),
      isUser: true
    };

    setChatMessages(prev => [...prev, userMessage]);
    setCurrentMessage('');
    setIsLoading(true);

    try {
      const response = await InvokeLLM({
        prompt: `You are an AI Butler for Nexyou, a global networking super app. Help the user with their networking and app usage questions. User message: "${currentMessage}"`,
        add_context_from_internet: false
      });

      const aiMessage = {
        content: response.data || "I'm here to help! Could you please rephrase your question?",
        timestamp: new Date().toISOString(),
        isUser: false
      };

      setChatMessages(prev => [...prev, aiMessage]);
    } catch (err) {
      toast.error("Failed to get AI response. Please try again.");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const handleConnect = async (recommendation) => {
    try {
      await ConnectionRecommendation.update(recommendation.id, { status: 'connected' });
      setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
      toast.success(`Connected with @${recommendation.recommended_handle}!`);
    } catch (err) {
      toast.error('Failed to connect. Please try again.');
    }
  };

  const handleDismiss = async (recommendation) => {
    try {
      await ConnectionRecommendation.update(recommendation.id, { status: 'dismissed' });
      setRecommendations(prev => prev.filter(r => r.id !== recommendation.id));
      toast.success('Recommendation dismissed.');
    } catch (err) {
      toast.error('Failed to dismiss recommendation.');
    }
  };

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-6">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Brain className="text-purple-500" />
            AI Butler
          </h1>
          <p className="text-gray-400 mt-2">Your intelligent networking assistant</p>
        </motion.div>

        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/5">
            <TabsTrigger value="chat">AI Chat</TabsTrigger>
            <TabsTrigger value="recommendations">Recommendations</TabsTrigger>
            <TabsTrigger value="insights">Insights</TabsTrigger>
          </TabsList>

          <TabsContent value="chat">
            <Card className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] border-white/10">
              <CardContent className="p-6">
                <div className="h-96 overflow-y-auto mb-4 space-y-4">
                  {chatMessages.map((message, idx) => (
                    <ChatMessage key={idx} message={message} isUser={message.isUser} />
                  ))}
                  {isLoading && (
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-purple-500/20 text-purple-400 flex items-center justify-center">
                        <Bot className="w-4 h-4" />
                      </div>
                      <div className="bg-white/10 p-3 rounded-2xl">
                        <LoadingSpinner size="sm" text="Thinking..." />
                      </div>
                    </div>
                  )}
                </div>
                
                <div className="flex gap-2">
                  <Input
                    placeholder="Ask me anything about networking..."
                    value={currentMessage}
                    onChange={(e) => setCurrentMessage(e.target.value)}
                    onKeyPress={(e) => e.key === 'Enter' && sendMessage()}
                    className="bg-white/5 border-white/20"
                  />
                  <Button onClick={sendMessage} disabled={isLoading || !currentMessage.trim()}>
                    <Send className="w-4 h-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="recommendations">
            <div className="space-y-4">
              {recommendations.length > 0 ? (
                recommendations.map(recommendation => (
                  <RecommendationCard
                    key={recommendation.id}
                    recommendation={recommendation}
                    onConnect={handleConnect}
                    onDismiss={handleDismiss}
                  />
                ))
              ) : (
                <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                  <CardContent className="p-8 text-center">
                    <Users className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                    <h3 className="text-lg font-bold text-white mb-2">No recommendations yet</h3>
                    <p className="text-gray-400">Use Drop Mode or scan QR codes to get AI-powered connection suggestions!</p>
                  </CardContent>
                </Card>
              )}
            </div>
          </TabsContent>

          <TabsContent value="insights">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-white">
                    <TrendingUp className="text-green-500" />
                    Networking Insights
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                      <Lightbulb className="w-4 h-4 text-yellow-500" />
                      <div>
                        <p className="text-sm font-medium text-white">Peak Activity</p>
                        <p className="text-xs text-gray-400">Most connections happen between 6-8 PM</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 p-3 bg-white/5 rounded-lg">
                      <Sparkles className="w-4 h-4 text-purple-500" />
                      <div>
                        <p className="text-sm font-medium text-white">Quality Connections</p>
                        <p className="text-xs text-gray-400">Coffee shops have 3x higher connection success rate</p>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-white">
                    <MessageSquare className="text-blue-500" />
                    Quick Tips
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3 text-sm text-gray-300">
                    <p>💡 Update your status message regularly to attract like-minded people</p>
                    <p>🎯 Use specific interests in your bio for better AI recommendations</p>
                    <p>🌍 Try Drop Mode in different locations to diversify your network</p>
                    <p>⚡ Quick QR scans at events lead to stronger connections</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}
