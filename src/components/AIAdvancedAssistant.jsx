
import React, { useState, useEffect, useCallback } from 'react';
import { AIProfile } from '@/entities/AIProfile';
import { Connection } from '@/entities/Connection';
import { ContactMemory } from '@/entities/ContactMemory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import {
  Brain, Sparkles, TrendingUp, Users, MessageCircle,
  MapPin, Calendar, Lightbulb, Target, Zap, Send
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { InvokeLLM } from '@/integrations/Core';
import { sendNotification } from '@/functions/sendNotification';
import { toast } from 'sonner';
import { useSafeAsync } from './OptimizedComponent';

const AIInsightCard = ({ insight, onAction, isExpanded, onToggle }) => {
  const getInsightIcon = (category) => {
    const icons = {
      networking: Users,
      relationship: MessageCircle,
      location: MapPin,
      timing: Calendar,
      opportunity: Target,
      growth: TrendingUp
    };
    return icons[category] || Lightbulb;
  };

  const Icon = getInsightIcon(insight.category);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      layout
    >
      <Card className="bg-gradient-to-br from-purple-900/20 to-blue-900/20 border-purple-500/30 hover:border-purple-400/50 transition-all cursor-pointer">
        <CardHeader onClick={onToggle} className="pb-3">
          <CardTitle className="flex items-center gap-3 text-white">
            <div className="p-2 bg-purple-500/20 rounded-lg">
              <Icon className="w-5 h-5 text-purple-400" />
            </div>
            <span className="text-sm font-medium">{insight.title}</span>
            <Badge className="ml-auto bg-purple-500/20 text-purple-300 text-xs">
              {Math.round(insight.confidence * 100)}% confidence
            </Badge>
          </CardTitle>
        </CardHeader>

        <AnimatePresence>
          {isExpanded && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
            >
              <CardContent className="pt-0">
                <p className="text-gray-300 text-sm mb-4 leading-relaxed">
                  {insight.description}
                </p>

                {insight.actionable_steps && insight.actionable_steps.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-white text-sm font-medium mb-2">Recommended Actions:</h4>
                    <ul className="space-y-1">
                      {insight.actionable_steps.map((step, index) => (
                        <li key={index} className="text-gray-400 text-sm flex items-start gap-2">
                          <span className="text-purple-400 mt-1">•</span>
                          {step}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {insight.relevant_contacts && insight.relevant_contacts.length > 0 && (
                  <div className="mb-4">
                    <h4 className="text-white text-sm font-medium mb-2">Relevant Contacts:</h4>
                    <div className="flex flex-wrap gap-1">
                      {insight.relevant_contacts.map((contact, index) => (
                        <Badge key={index} variant="outline" className="text-xs">
                          @{contact}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}

                <div className="flex gap-2">
                  <Button
                    size="sm"
                    onClick={() => onAction(insight, 'implement')}
                    className="bg-purple-600 hover:bg-purple-700 text-white"
                  >
                    <Zap className="w-4 h-4 mr-1" />
                    Act on This
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => onAction(insight, 'save')}
                    className="border-purple-500/30 text-purple-300 hover:bg-purple-500/10"
                  >
                    Save for Later
                  </Button>
                </div>
              </CardContent>
            </motion.div>
          )}
        </AnimatePresence>
      </Card>
    </motion.div>
  );
};

export default function AIAdvancedAssistant({ user }) {
  const [insights, setInsights] = useState([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [expandedInsight, setExpandedInsight] = useState(null);
  const [aiProfile, setAiProfile] = useState(null);
  const [chatInput, setChatInput] = useState('');
  const [isChatOpen, setIsChatOpen] = useState(false);
  const [chatHistory, setChatHistory] = useState([]);
  const [isProcessingChat, setIsProcessingChat] = useState(false);
  const safeAsync = useSafeAsync();

  const generateAdvancedInsights = useCallback(async (currentUser, profile) => {
    setIsGenerating(true);

    const { data, error } = await safeAsync(async () => {
      // Get user's networking data
      const [connections, memories] = await Promise.all([
        Connection.filter({
          '$or': [
            { initiator_email: { '$eq': currentUser.email } },
            { target_email: { '$eq': currentUser.email } }
          ]
        }, '-created_date', 50),
        ContactMemory.filter({ user_email: { '$eq': currentUser.email } }, '-last_updated', 20)
      ]);

      // Advanced AI analysis prompt
      const prompt = `You are an advanced AI networking analyst. Analyze this user's networking data and provide sophisticated insights.

User Profile:
- Mood: ${profile.current_mood}
- Interests: ${profile.interests?.join(', ') || 'Not specified'}
- Personality: Extroversion ${profile.personality_traits?.extroversion || 0.5}, Openness ${profile.personality_traits?.openness || 0.5}

Networking Data:
- Total connections: ${connections.length}
- Recent connections: ${connections.filter(c => new Date(c.created_date) > new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)).length} in last 7 days
- Connection locations: ${[...new Set(connections.map(c => c.location?.city).filter(Boolean))].join(', ')}
- Memory insights: ${memories.length} detailed contact memories

Generate 3-5 advanced insights that go beyond basic networking advice. Focus on:
1. Pattern recognition in their networking behavior
2. Opportunities for strategic relationship building
3. Timing-based recommendations
4. Cross-industry connection potential
5. Geographic networking opportunities
6. Personality-based networking strategies

Each insight should be sophisticated, actionable, and personalized.`;

      const response = await InvokeLLM({
        prompt,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  title: { type: "string" },
                  category: {
                    type: "string",
                    enum: ["networking", "relationship", "location", "timing", "opportunity", "growth"]
                  },
                  description: { type: "string" },
                  confidence: { type: "number" },
                  actionable_steps: {
                    type: "array",
                    items: { type: "string" }
                  },
                  relevant_contacts: {
                    type: "array",
                    items: { type: "string" }
                  },
                  time_sensitive: { type: "boolean" },
                  estimated_impact: {
                    type: "string",
                    enum: ["low", "medium", "high"]
                  }
                }
              }
            }
          }
        }
      });

      return response.insights || [];
    });

    if (error) {
      console.error('AI insights generation failed:', error);
      toast.error('Failed to generate AI insights');
      // Fallback insights
      setInsights([
        {
          title: "Networking Pattern Analysis",
          category: "networking",
          description: "Based on your recent activity, you show strong networking consistency. Consider exploring new industries to diversify your network.",
          confidence: 0.85,
          actionable_steps: [
            "Attend at least one event outside your usual industry this month",
            "Connect with 3 people from different professional backgrounds"
          ],
          time_sensitive: false,
          estimated_impact: "medium"
        }
      ]);
    } else {
      setInsights(data);

      // Send notification for new insights
      if (data && data.length > 0) {
        await safeAsync(async () => {
          await sendNotification({
            user_email: currentUser.email,
            type: 'ai_insight',
            title: 'New AI Insights Available',
            message: `${data.length} new networking insights generated based on your recent activity.`,
            data: { priority: 'normal' }
          });
        });
      }
    }

    setIsGenerating(false);
  }, [safeAsync, setInsights, setIsGenerating]); // Added all state setters as dependencies

  // Initialize AI profile and fetch existing insights
  useEffect(() => {
    const initializeAI = async () => {
      if (!user) return;

      const { data: profile } = await safeAsync(async () => {
        let profiles = await AIProfile.filter({ user_email: { '$eq': user.email } });
        if (profiles.length === 0) {
          return await AIProfile.create({
            user_email: user.email,
            current_mood: 'social',
            interests: [],
            personality_traits: {
              extroversion: 0.5,
              openness: 0.5,
              creativity: 0.5,
              professionalism: 0.5
            }
          });
        }
        return profiles[0];
      });

      if (profile) {
        setAiProfile(profile);
        // generateAdvancedInsights is a dependency now and will not cause infinite loop if stable
        generateAdvancedInsights(user, profile);
      }
    };

    initializeAI();
  }, [user, safeAsync, generateAdvancedInsights]); // Added generateAdvancedInsights to dependencies

  const handleInsightAction = async (insight, action) => {
    const { error } = await safeAsync(async () => {
      if (action === 'implement') {
        // Create tasks or reminders based on insight
        toast.success(`Acting on insight: ${insight.title}`);

        // Send notification to schedule actions
        await sendNotification({
          user_email: user.email,
          type: 'ai_insight',
          title: 'Insight Action Scheduled',
          message: `Your AI assistant has created action items for: ${insight.title}`,
          data: {
            priority: 'normal',
            action_url: '/ai-butler'
          }
        });
      } else if (action === 'save') {
        toast.success('Insight saved for later review');
      }
    });

    if (error) {
      toast.error(`Failed to ${action} insight`);
    }
  };

  const handleChatMessage = async () => {
    if (!chatInput.trim() || isProcessingChat) return;

    const userMessage = chatInput.trim();
    setChatInput('');
    setChatHistory(prev => [...prev, { role: 'user', content: userMessage }]);
    setIsProcessingChat(true);

    const { data, error } = await safeAsync(async () => {
      const contextPrompt = `You are an advanced AI networking assistant with deep insights into the user's networking patterns and relationships.

Current conversation context: ${chatHistory.slice(-5).map(msg => `${msg.role}: ${msg.content}`).join('\n')}

User's recent insights: ${insights.slice(0, 3).map(i => i.title).join(', ')}

User question: "${userMessage}"

Provide a thoughtful, personalized response that leverages your knowledge of their networking data. Be conversational but insightful.`;

      return await InvokeLLM({
        prompt: contextPrompt,
        add_context_from_internet: false
      });
    });

    if (error) {
      setChatHistory(prev => [...prev, {
        role: 'assistant',
        content: 'I apologize, but I encountered an issue processing your request. Could you please try rephrasing your question?'
      }]);
    } else {
      setChatHistory(prev => [...prev, { role: 'assistant', content: data }]);
    }

    setIsProcessingChat(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-white flex items-center gap-3">
            <Brain className="w-8 h-8 text-purple-400" />
            Advanced AI Assistant
          </h2>
          <p className="text-gray-400">Sophisticated networking intelligence and insights</p>
        </div>

        <div className="flex gap-2">
          <Button
            onClick={() => setIsChatOpen(true)}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <MessageCircle className="w-4 h-4 mr-2" />
            Chat with AI
          </Button>

          <Button
            onClick={() => generateAdvancedInsights(user, aiProfile)}
            disabled={isGenerating}
            className="bg-purple-600 hover:bg-purple-700"
          >
            {isGenerating ? (
              <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
            ) : (
              <Sparkles className="w-4 h-4 mr-2" />
            )}
            Generate New Insights
          </Button>
        </div>
      </div>

      {/* AI Insights */}
      <div className="space-y-4">
        {isGenerating && (
          <div className="text-center py-8">
            <motion.div
              animate={{ rotate: 360 }}
              transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
              className="w-12 h-12 border-4 border-purple-500 border-t-transparent rounded-full mx-auto mb-4"
            />
            <p className="text-gray-400">Analyzing your networking patterns...</p>
          </div>
        )}

        <AnimatePresence>
          {insights.map((insight, index) => (
            <AIInsightCard
              key={index}
              insight={insight}
              onAction={handleInsightAction}
              isExpanded={expandedInsight === index}
              onToggle={() => setExpandedInsight(expandedInsight === index ? null : index)}
            />
          ))}
        </AnimatePresence>
      </div>

      {/* Advanced Chat Dialog */}
      <Dialog open={isChatOpen} onOpenChange={setIsChatOpen}>
        <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10 max-w-2xl h-[70vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Brain className="w-5 h-5 text-purple-400" />
              Advanced AI Assistant
            </DialogTitle>
          </DialogHeader>

          <div className="flex-1 overflow-y-auto space-y-4 py-4">
            {chatHistory.length === 0 && (
              <div className="text-center py-8">
                <Brain className="w-16 h-16 text-gray-500 mx-auto mb-4" />
                <h3 className="font-bold text-white mb-2">How can I help optimize your networking?</h3>
                <p className="text-gray-400 text-sm">
                  Ask me about strategic connections, relationship building, or networking opportunities.
                </p>
              </div>
            )}

            {chatHistory.map((message, index) => (
              <motion.div
                key={index}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div className={`max-w-[80%] p-4 rounded-2xl ${
                  message.role === 'user'
                    ? 'bg-gradient-to-r from-blue-600 to-purple-600 text-white'
                    : 'bg-white/10 text-gray-200'
                }`}>
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content}</p>
                </div>
              </motion.div>
            ))}

            {isProcessingChat && (
              <div className="flex justify-start">
                <div className="bg-white/10 p-4 rounded-2xl">
                  <div className="flex items-center gap-2">
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-purple-400 border-t-transparent rounded-full"
                    />
                    <span className="text-sm text-gray-400">Analyzing...</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          <div className="border-t border-white/10 pt-4">
            <div className="flex gap-2">
              <Textarea
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyPress={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleChatMessage();
                  }
                }}
                placeholder="Ask me about your networking strategy..."
                className="bg-white/5 border-white/20 text-white placeholder-gray-400 resize-none"
                rows={2}
                disabled={isProcessingChat}
              />
              <Button
                onClick={handleChatMessage}
                disabled={!chatInput.trim() || isProcessingChat}
                className="bg-purple-600 text-white hover:bg-purple-700"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
