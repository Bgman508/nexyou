
import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Brain, Sparkles, MessageCircle, MapPin, Clock, 
  Users, Target, Lightbulb, TrendingUp, Zap
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { InvokeLLM } from '@/integrations/Core';

const RecommendationCard = ({ recommendation, onConnect, onDismiss }) => {
  const [isConnecting, setIsConnecting] = useState(false);

  const handleConnect = async () => {
    if (isConnecting) return;
    setIsConnecting(true);
    try {
      await onConnect(recommendation);
    } finally {
      setIsConnecting(false);
    }
  };

  const matchScoreColor = recommendation.match_score >= 0.8 ? 'text-green-400' :
                         recommendation.match_score >= 0.6 ? 'text-yellow-400' : 'text-gray-400';
  
  const initials = recommendation.recommended_handle.substring(0, 2).toUpperCase();

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.9 }}
      layout
    >
      <Card className="bg-gradient-to-br from-[#1A1A1A]/80 to-[#2A2A2A]/80 border-white/10 backdrop-blur-sm">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] flex items-center justify-center font-bold text-lg">
              {initials}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center justify-between mb-2">
                <h3 className="font-bold text-white">@{recommendation.recommended_handle}</h3>
                <Badge className={`text-xs ${matchScoreColor}`}>
                  {Math.round(recommendation.match_score * 100)}% match
                </Badge>
              </div>

              {/* Match Reasons */}
              <div className="space-y-2 mb-3">
                {recommendation.match_reasons.slice(0, 2).map((reason, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm text-gray-300">
                    <Sparkles className="w-3 h-3 text-[#00FF9C]" />
                    {reason}
                  </div>
                ))}
              </div>

              {/* Shared Context */}
              {recommendation.shared_context && (
                <div className="p-3 bg-white/5 rounded-lg mb-3">
                  <div className="grid grid-cols-2 gap-2 text-xs">
                    {recommendation.shared_context.mutual_connections > 0 && (
                      <div className="flex items-center gap-1 text-blue-400">
                        <Users className="w-3 h-3" />
                        {recommendation.shared_context.mutual_connections} mutual
                      </div>
                    )}
                    {recommendation.shared_context.proximity && (
                      <div className="flex items-center gap-1 text-green-400">
                        <MapPin className="w-3 h-3" />
                        {Math.round(recommendation.shared_context.proximity)}m away
                      </div>
                    )}
                    {recommendation.shared_context.shared_interests?.length > 0 && (
                      <div className="col-span-2 text-gray-400">
                        <span>Shared: {recommendation.shared_context.shared_interests.slice(0, 2).join(', ')}</span>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {/* Icebreaker Suggestion */}
              {recommendation.icebreaker_suggestions?.[0] && (
                <div className="p-3 bg-purple-500/10 rounded-lg mb-3 border border-purple-500/20">
                  <div className="flex items-start gap-2">
                    <MessageCircle className="w-4 h-4 text-purple-400 mt-0.5" />
                    <div>
                      <p className="text-xs text-purple-400 font-medium mb-1">Conversation starter:</p>
                      <p className="text-sm text-white">{recommendation.icebreaker_suggestions[0]}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* Actions */}
              <div className="flex gap-2">
                <Button 
                  size="sm" 
                  onClick={handleConnect}
                  disabled={isConnecting}
                  className="flex-1 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black hover:shadow-lg hover:shadow-[#00FF9C]/30"
                >
                  {isConnecting ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-black border-t-transparent rounded-full mr-2"
                    />
                  ) : (
                    <Zap className="w-4 h-4 mr-1" />
                  )}
                  Connect
                </Button>
                <Button 
                  size="sm" 
                  variant="ghost" 
                  onClick={() => onDismiss(recommendation)}
                  className="text-gray-400 hover:text-white"
                >
                  Pass
                </Button>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

const ContextInsight = ({ insight }) => {
  const getInsightIcon = (type) => {
    switch (type) {
      case 'location': return MapPin;
      case 'time': return Clock;
      case 'mood': return Brain;
      case 'event': return Users;
      default: return Lightbulb;
    }
  };

  const Icon = getInsightIcon(insight.type);

  return (
    <motion.div
      initial={{ opacity: 0, x: -20 }}
      animate={{ opacity: 1, x: 0 }}
      className="flex items-center gap-3 p-3 bg-white/5 rounded-lg"
    >
      <div className="p-2 bg-[#5A00FF]/20 rounded-lg">
        <Icon className="w-4 h-4 text-[#5A00FF]" />
      </div>
      <div>
        <p className="text-white text-sm font-medium">{insight.title}</p>
        <p className="text-gray-400 text-xs">{insight.description}</p>
      </div>
    </motion.div>
  );
};

export default function SmartRecommendations({ currentLocation, isVisible }) {
  const [recommendations, setRecommendations] = useState([]);
  const [contextInsights, setContextInsights] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isGenerating, setIsGenerating] = useState(false);

  const generateRecommendations = useCallback(async (user, location) => {
    if (!user || !location) return;

    setIsGenerating(true);
    try {
      // Generate AI-powered context insights and recommendations
      const contextData = {
        location: {
          latitude: location.latitude,
          longitude: location.longitude,
          timestamp: new Date().toISOString()
        },
        time_context: {
          hour: new Date().getHours(),
          day_of_week: new Date().getDay(),
          is_weekend: [0, 6].includes(new Date().getDay())
        },
        user_context: {
          email: user.email,
          recent_activity: 'drop_mode_active'
        }
      };

      // Call AI to generate contextual insights
      const insightsResponse = await InvokeLLM({
        prompt: `Analyze the current networking context and provide insights:
        
        Location: ${location.latitude}, ${location.longitude}
        Time: ${new Date().toLocaleString()}
        User activity: Currently in drop mode, looking to connect
        
        Provide 2-3 contextual insights about the best networking opportunities right now. Consider:
        - Time of day and what that means for networking
        - Location type (if you can infer it)
        - Current social dynamics
        - Networking best practices for this moment
        
        Format as insights with titles and descriptions.`,
        response_json_schema: {
          type: "object",
          properties: {
            insights: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  type: { type: "string" },
                  title: { type: "string" },
                  description: { type: "string" }
                }
              }
            }
          }
        }
      });

      if (insightsResponse.insights) {
        setContextInsights(insightsResponse.insights);
      }

      // Generate mock recommendations (in a real app, this would be more sophisticated)
      const mockRecommendations = [
        {
          recommended_user_email: 'user1@example.com',
          recommended_handle: 'techfounder',
          match_score: 0.87,
          match_reasons: [
            'Both interested in startup networking',
            'Similar professional backgrounds',
            'Active in same location recently'
          ],
          icebreaker_suggestions: [
            "I noticed we're both in the tech scene here - what brings you to this area?",
            "Are you here for networking too? I'd love to hear about what you're working on"
          ],
          shared_context: {
            mutual_connections: 2,
            proximity: 45,
            shared_interests: ['technology', 'entrepreneurship'],
            event_context: 'Drop Mode'
          }
        },
        {
          recommended_user_email: 'user2@example.com', 
          recommended_handle: 'designlead',
          match_score: 0.73,
          match_reasons: [
            'Complementary professional skills',
            'Both active networkers in the area',
            'Similar networking preferences'
          ],
          icebreaker_suggestions: [
            "I love your handle - are you in design? I'm always looking to connect with creative professionals",
            "We seem to have similar networking energy - what's your story?"
          ],
          shared_context: {
            mutual_connections: 0,
            proximity: 89,
            shared_interests: ['design', 'networking'],
            event_context: 'Drop Mode'
          }
        }
      ];

      setRecommendations(mockRecommendations);
    } catch (error) {
      console.error('Error generating recommendations:', error);
      toast.error('Failed to load smart recommendations');
    } finally {
      setIsGenerating(false);
    }
  }, []);

  const handleConnect = async (recommendation) => {
    try {
      // In a real app, this would initiate a connection request
      toast.success(`Connection request sent to @${recommendation.recommended_handle}!`);
      
      // Remove from recommendations
      setRecommendations(prev => 
        prev.filter(r => r.recommended_user_email !== recommendation.recommended_user_email)
      );
    } catch (error) {
      toast.error('Failed to send connection request');
    }
  };

  const handleDismiss = async (recommendation) => {
    try {
      // The recommendations are currently mocked and don't have a real ID in the database.
      // We'll just remove it from the local state for now to make the UI work.
      // await ConnectionRecommendation.update(recommendation.id, { status: 'dismissed' });
      
      setRecommendations(prev => 
        prev.filter(r => r.recommended_user_email !== recommendation.recommended_user_email)
      );
      
      toast.success('Recommendation dismissed');
    } catch (error) {
      // This catch block is kept in case we re-enable the database update later
      console.error('Error dismissing recommendation:', error);
    }
  };

  useEffect(() => {
    const init = async () => {
      try {
        const user = await User.me();
        setCurrentUser(user);
        
        if (isVisible && currentLocation) {
          await generateRecommendations(user, currentLocation);
        }
      } catch (error) {
        console.error('Error initializing smart recommendations:', error);
      } finally {
        setIsLoading(false);
      }
    };
    
    init();
  }, [currentLocation, isVisible, generateRecommendations]);

  if (!isVisible) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="space-y-4"
    >
      <Card className="bg-gradient-to-br from-[#5A00FF]/20 to-[#C800FF]/20 border-[#5A00FF]/30">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-white">
            <Brain className="w-5 h-5 text-[#00FF9C]" />
            Smart Recommendations
            {isGenerating && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                className="w-4 h-4 border-2 border-[#00FF9C] border-t-transparent rounded-full ml-2"
              />
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Context Insights */}
          {contextInsights.length > 0 && (
            <div className="space-y-2">
              <h4 className="text-sm font-medium text-[#00FF9C] flex items-center gap-1">
                <Target className="w-4 h-4" />
                Current Context
              </h4>
              {contextInsights.map((insight, index) => (
                <ContextInsight key={index} insight={insight} />
              ))}
            </div>
          )}

          {/* Recommendations */}
          <div className="space-y-3">
            <AnimatePresence>
              {recommendations.length > 0 ? (
                recommendations.map((rec, index) => (
                  <RecommendationCard
                    key={rec.recommended_user_email}
                    recommendation={rec}
                    onConnect={handleConnect}
                    onDismiss={handleDismiss}
                  />
                ))
              ) : isLoading ? (
                <div className="text-center py-4">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    className="w-6 h-6 border-2 border-[#00FF9C] border-t-transparent rounded-full mx-auto mb-2"
                  />
                  <p className="text-gray-400 text-sm">Finding perfect matches nearby...</p>
                </div>
              ) : (
                <div className="text-center py-4">
                  <TrendingUp className="w-8 h-8 text-gray-500 mx-auto mb-2" />
                  <p className="text-gray-400 text-sm">No recommendations right now</p>
                  <p className="text-gray-500 text-xs">Try moving to a busier area or adjusting your mood</p>
                </div>
              )}
            </AnimatePresence>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
