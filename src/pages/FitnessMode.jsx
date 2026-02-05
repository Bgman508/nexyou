
import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  Activity, Heart, Target, Trophy, Zap, Clock, Users, Plus
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import ErrorBoundary from '../components/ErrorBoundary';

const StatCard = ({ icon: Icon, label, value, unit, color = "text-white" }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4 text-center">
      <Icon className={`w-8 h-8 mx-auto mb-2 ${color}`} />
      <p className="text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-gray-400">{label}</p>
      {unit && <p className="text-xs text-gray-500">{unit}</p>}
    </CardContent>
  </Card>
);

const WorkoutCard = ({ workout, onStart }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h4 className="font-bold text-white">{workout.name}</h4>
          <p className="text-sm text-gray-400">{workout.type}</p>
        </div>
        <Badge className="bg-green-500/20 text-green-400">{workout.duration}</Badge>
      </div>
      <p className="text-sm text-gray-400 mb-4">{workout.description}</p>
      <Button onClick={() => onStart(workout)} className="w-full bg-green-600 hover:bg-green-700">
        Start Workout
      </Button>
    </CardContent>
  </Card>
);

const ChallengeCard = ({ challenge, onJoin }) => (
  <Card className="bg-gradient-to-br from-purple-500/20 to-pink-500/20 border-purple-500/50">
    <CardContent className="p-4">
      <div className="flex justify-between items-start mb-3">
        <div>
          <h4 className="font-bold text-white">{challenge.name}</h4>
          <p className="text-sm text-gray-400">{challenge.participants} participants</p>
        </div>
        <Trophy className="w-5 h-5 text-purple-400" />
      </div>
      <p className="text-sm text-gray-400 mb-3">{challenge.description}</p>
      <Progress value={challenge.progress} className="mb-3 h-2" />
      <Button onClick={() => onJoin(challenge)} className="w-full bg-purple-600 hover:bg-purple-700">
        Join Challenge
      </Button>
    </CardContent>
  </Card>
);

export default function FitnessMode() {
  const [activeWorkout, setActiveWorkout] = useState(null);
  const [workoutTimer, setWorkoutTimer] = useState(0);
  const [isLoading, setIsLoading] = useState(false);

  const dailyStats = {
    steps: 8432,
    calories: 340,
    activeMinutes: 45,
    heartRate: 72
  };

  const weeklyGoals = {
    steps: { current: 52000, target: 70000 },
    workouts: { current: 4, target: 5 },
    calories: { current: 1800, target: 2500 }
  };

  const workouts = [
    {
      id: 1,
      name: "HIIT Cardio Blast",
      type: "High Intensity",
      duration: "20 min",
      description: "High-intensity interval training to boost cardio and burn calories"
    },
    {
      id: 2,
      name: "Strength Training",
      type: "Resistance",
      duration: "45 min", 
      description: "Full-body strength workout targeting all major muscle groups"
    },
    {
      id: 3,
      name: "Mindful Yoga",
      type: "Flexibility",
      duration: "30 min",
      description: "Relaxing yoga session to improve flexibility and mindfulness"
    },
    {
      id: 4,
      name: "Morning Run",
      type: "Cardio",
      duration: "25 min",
      description: "Energizing outdoor run to start your day right"
    }
  ];

  const challenges = [
    {
      id: 1,
      name: "10K Steps Challenge",
      description: "Walk 10,000 steps daily for a week",
      participants: 1247,
      progress: 65
    },
    {
      id: 2, 
      name: "Plank Master",
      description: "Build up to a 5-minute plank",
      participants: 892,
      progress: 30
    },
    {
      id: 3,
      name: "Hydration Hero",
      description: "Drink 8 glasses of water daily",
      participants: 2156,
      progress: 85
    }
  ];

  const handleStartWorkout = (workout) => {
    setActiveWorkout(workout);
    setWorkoutTimer(0);
    toast.success(`Starting ${workout.name}!`);
    
    // Start workout timer
    const timer = setInterval(() => {
      setWorkoutTimer(prev => prev + 1);
    }, 1000);

    // Store timer reference to clear it later
    workout.timerId = timer;
  };

  const handleEndWorkout = () => {
    if (activeWorkout?.timerId) {
      clearInterval(activeWorkout.timerId);
    }
    
    const minutes = Math.floor(workoutTimer / 60);
    toast.success(`Workout completed! ${minutes} minutes of ${activeWorkout?.name}`);
    
    setActiveWorkout(null);
    setWorkoutTimer(0);
  };

  const handleJoinChallenge = (challenge) => {
    toast.success(`Joined ${challenge.name}! Good luck!`);
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-6xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Activity className="text-green-500" />
            Fitness Mode
          </h1>
          <p className="text-gray-400 mt-2">Track your health and stay active</p>
        </motion.div>

        {/* Active Workout */}
        {activeWorkout && (
          <Card className="bg-gradient-to-br from-green-500/20 to-blue-500/20 border-green-500/50">
            <CardHeader>
              <CardTitle className="text-white flex items-center gap-3">
                <Zap className="w-6 h-6 text-green-400" />
                {activeWorkout.name} - Active
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex justify-between items-center">
                <div>
                  <p className="text-3xl font-bold text-green-400">{formatTime(workoutTimer)}</p>
                  <p className="text-sm text-gray-400">Workout Time</p>
                </div>
                <Button onClick={handleEndWorkout} className="bg-red-600 hover:bg-red-700">
                  End Workout
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        <Tabs defaultValue="stats" className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 bg-white/5">
            <TabsTrigger value="stats">Stats</TabsTrigger>
            <TabsTrigger value="workouts">Workouts</TabsTrigger>
            <TabsTrigger value="challenges">Challenges</TabsTrigger>
            <TabsTrigger value="social">Social</TabsTrigger>
          </TabsList>

          <TabsContent value="stats">
            <div className="space-y-6">
              {/* Daily Stats */}
              <section>
                <h3 className="text-xl font-bold text-white mb-4">Today's Activity</h3>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <StatCard icon={Target} label="Steps" value={dailyStats.steps.toLocaleString()} color="text-blue-400" />
                  <StatCard icon={Zap} label="Calories" value={dailyStats.calories} unit="kcal" color="text-orange-400" />
                  <StatCard icon={Clock} label="Active Minutes" value={dailyStats.activeMinutes} unit="min" color="text-green-400" />
                  <StatCard icon={Heart} label="Avg Heart Rate" value={dailyStats.heartRate} unit="bpm" color="text-red-400" />
                </div>
              </section>

              {/* Weekly Goals */}
              <section>
                <h3 className="text-xl font-bold text-white mb-4">Weekly Goals</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {Object.entries(weeklyGoals).map(([key, goal]) => (
                    <Card key={key} className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                      <CardContent className="p-4">
                        <h4 className="font-bold text-white mb-2 capitalize">{key}</h4>
                        <Progress 
                          value={(goal.current / goal.target) * 100} 
                          className="mb-2 h-2 [&>*]:bg-gradient-to-r [&>*]:from-[#00FF9C] [&>*]:to-green-500" 
                        />
                        <p className="text-sm text-gray-400">
                          {goal.current.toLocaleString()} / {goal.target.toLocaleString()}
                        </p>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </section>
            </div>
          </TabsContent>

          <TabsContent value="workouts">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-white">Recommended Workouts</h3>
                <Button variant="outline" size="sm" className="border-white/20">
                  <Target className="w-4 h-4 mr-2" />
                  Custom Workout
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {workouts.map(workout => (
                  <WorkoutCard 
                    key={workout.id} 
                    workout={workout} 
                    onStart={handleStartWorkout}
                  />
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="challenges">
            <div className="space-y-6">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-white">Active Challenges</h3>
                <Button variant="outline" size="sm" className="border-white/20">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Challenge
                </Button>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {challenges.map(challenge => (
                  <ChallengeCard 
                    key={challenge.id} 
                    challenge={challenge} 
                    onJoin={handleJoinChallenge}
                  />
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="social">
            <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
              <CardContent className="p-8 text-center">
                <Users className="w-12 h-12 mx-auto mb-4 text-gray-500" />
                <h3 className="text-lg font-bold text-white mb-2">Connect with Fitness Friends</h3>
                <p className="text-gray-400 mb-4">Share workouts and compete with friends!</p>
                <Button className="bg-purple-600 hover:bg-purple-700">
                  Find Workout Partners
                </Button>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </ErrorBoundary>
  );
}
