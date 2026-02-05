import React, { useState, useEffect, useCallback } from 'react';
import { UserStats } from '@/entities/UserStats';
import { Connection } from '@/entities/Connection';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Trophy, Star, Zap, Users, MapPin, 
  Target, Award, Crown, Flame, TrendingUp
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const BadgeCard = ({ badge, earned = false, description }) => {
  const badgeIcons = {
    'first_connection': <Users className="w-6 h-6" />,
    'social_butterfly': <Star className="w-6 h-6" />,
    'globe_trotter': <MapPin className="w-6 h-6" />,
    'streak_master': <Flame className="w-6 h-6" />,
    'early_adopter': <Crown className="w-6 h-6" />,
    'networker': <TrendingUp className="w-6 h-6" />,
    'explorer': <Target className="w-6 h-6" />
  };

  return (
    <Card className={`transition-all duration-300 ${earned 
      ? 'bg-gradient-to-br from-yellow-500/20 to-orange-500/20 border-yellow-500/50' 
      : 'bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10'
    }`}>
      <CardContent className="p-4 text-center">
        <div className={`w-16 h-16 mx-auto mb-3 rounded-full flex items-center justify-center ${
          earned ? 'bg-yellow-500/30 text-yellow-300' : 'bg-gray-500/20 text-gray-500'
        }`}>
          {badgeIcons[badge] || <Award className="w-6 h-6" />}
        </div>
        <h4 className={`font-bold mb-1 ${earned ? 'text-yellow-300' : 'text-gray-400'}`}>
          {badge.replace('_', ' ').toUpperCase()}
        </h4>
        <p className="text-xs text-gray-500">{description}</p>
        {earned && (
          <Badge className="mt-2 bg-yellow-500/20 text-yellow-400">Earned!</Badge>
        )}
      </CardContent>
    </Card>
  );
};

const LevelProgressCard = ({ level, xp, nextLevelXp }) => {
  const currentLevelXp = (level - 1) * 1000;
  const progress = ((xp - currentLevelXp) / (nextLevelXp - currentLevelXp)) * 100;

  return (
    <Card className="bg-gradient-to-br from-[#00FF9C]/20 to-[#5A00FF]/20 border-[#00FF9C]/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-3 text-[#00FF9C]">
          <Crown className="w-6 h-6" />
          Level {level} Networker
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          <div>
            <div className="flex justify-between text-sm mb-2">
              <span className="text-white">Progress to Level {level + 1}</span>
              <span className="text-[#00FF9C]">{xp - currentLevelXp} / {nextLevelXp - currentLevelXp} XP</span>
            </div>
            <Progress value={progress} className="h-3 [&>*]:bg-gradient-to-r [&>*]:from-[#00FF9C] [&>*]:to-[#5A00FF]" />
          </div>
          <div className="flex items-center justify-between">
            <div className="text-center">
              <p className="text-2xl font-bold text-white">{xp}</p>
              <p className="text-xs text-gray-400">Total XP</p>
            </div>
            <div className="text-center">
              <p className="text-2xl font-bold text-[#00FF9C]">{nextLevelXp - xp}</p>
              <p className="text-xs text-gray-400">XP to Next Level</p>
            </div>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

export default function Gamification() {
  const [userStats, setUserStats] = useState(null);
  const [connections, setConnections] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const badges = {
    'first_connection': 'Made your first connection',
    'social_butterfly': 'Connected with 10+ people',
    'globe_trotter': 'Connected in 5+ countries',
    'streak_master': 'Maintained a 7-day streak',
    'early_adopter': 'Joined Nexyou in its early days',
    'networker': 'Made 50+ connections',
    'explorer': 'Used 10+ features'
  };

  const fetchUserStats = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      
      // Get or create user stats
      let stats = await UserStats.filter({ user_email: { '$eq': user.email } });
      if (stats.length === 0) {
        stats = [await UserStats.create({ user_email: user.email })];
      }
      setUserStats(stats[0]);

      // Get connections for additional stats
      const userConnections = await Connection.filter({ 
        $or: [
          { initiator_email: { '$eq': user.email } },
          { target_email: { '$eq': user.email } }
        ]
      });
      setConnections(userConnections);
      
      // Update stats based on actual data
      await updateUserStats(stats[0], userConnections, user);
      
    } catch (err) {
      toast.error("Failed to load gamification data.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  const updateUserStats = async (stats, connections, user) => {
    const updatedStats = {
      total_connections: connections.length,
      level: Math.floor(stats.xp / 1000) + 1,
      // Add badges based on achievements
      badges: [...(stats.badges || [])]
    };

    // Award badges
    if (connections.length >= 1 && !stats.badges?.includes('first_connection')) {
      updatedStats.badges.push('first_connection');
    }
    if (connections.length >= 10 && !stats.badges?.includes('social_butterfly')) {
      updatedStats.badges.push('social_butterfly');
    }
    if (connections.length >= 50 && !stats.badges?.includes('networker')) {
      updatedStats.badges.push('networker');
    }

    // Update the stats in the database
    await UserStats.update(stats.id, updatedStats);
    setUserStats({ ...stats, ...updatedStats });
  };

  useEffect(() => {
    fetchUserStats();
  }, [fetchUserStats]);

  if (isLoading) {
    return <LoadingSpinner centered text="Loading your achievements..." />;
  }

  if (!userStats) {
    return (
      <div className="p-6 text-center text-white">
        <p>Unable to load gamification data.</p>
      </div>
    );
  }

  const nextLevelXp = userStats.level * 1000;

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Trophy className="text-[#00FF9C]" />
            Your Nexyou Journey
          </h1>
          <p className="text-gray-400 mt-2">Track your networking achievements and level up!</p>
        </motion.div>

        <Tabs defaultValue="overview" className="space-y-6">
          <TabsList className="grid w-full grid-cols-3 bg-white/5">
            <TabsTrigger value="overview">Overview</TabsTrigger>
            <TabsTrigger value="badges">Badges</TabsTrigger>
            <TabsTrigger value="stats">Statistics</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <LevelProgressCard 
                level={userStats.level} 
                xp={userStats.xp} 
                nextLevelXp={nextLevelXp} 
              />
              
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-white">
                    <Zap className="text-yellow-500" />
                    Quick Stats
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid grid-cols-2 gap-4">
                  <div className="text-center">
                    <p className="text-3xl font-bold text-[#00FF9C]">{userStats.total_connections}</p>
                    <p className="text-sm text-gray-400">Connections</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-purple-400">{userStats.current_streak}</p>
                    <p className="text-sm text-gray-400">Day Streak</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-blue-400">{userStats.badges?.length || 0}</p>
                    <p className="text-sm text-gray-400">Badges Earned</p>
                  </div>
                  <div className="text-center">
                    <p className="text-3xl font-bold text-pink-400">{userStats.longest_streak}</p>
                    <p className="text-sm text-gray-400">Best Streak</p>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>

          <TabsContent value="badges" className="space-y-6">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
              {Object.entries(badges).map(([badge, description]) => (
                <BadgeCard
                  key={badge}
                  badge={badge}
                  description={description}
                  earned={userStats.badges?.includes(badge)}
                />
              ))}
            </div>
          </TabsContent>

          <TabsContent value="stats" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                <CardHeader>
                  <CardTitle className="text-white text-lg">Connection Locations</CardTitle>
                </CardHeader>
                <CardContent>
                  {userStats.connection_locations?.length > 0 ? (
                    <div className="space-y-2">
                      {userStats.connection_locations.slice(0, 5).map((location, idx) => (
                        <div key={idx} className="flex justify-between">
                          <span className="text-gray-300">{location.city}, {location.country}</span>
                          <Badge variant="outline">{location.count}</Badge>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-sm">No connection data yet</p>
                  )}
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}