import React, { useState, useEffect, useCallback } from 'react';
import { User } from '@/entities/User';
import { Handle } from '@/entities/Handle';
import { Briefcase, Heart, Download, Eye, EyeOff, Activity, TrendingUp, Crown
} from 'lucide-react';
import { 
    BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
    AreaChart, Area, PieChart, Pie, Cell 
} from 'recharts';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { useSafeAsync, useRequestDeduplication } from '../components/OptimizedComponent';

const generateMockData = () => ({
  profileViews: Array.from({ length: 12 }, (_, i) => ({
    name: new Date(2023, i, 1).toLocaleString('default', { month: 'short' }),
    uv: Math.floor(Math.random() * 3000) + 1000,
  })),
  demographics: [
    { name: '18-24', value: 400 },
    { name: '25-34', value: 300 },
    { name: '35-44', value: 300 },
    { name: '45+', value: 200 },
  ],
  locations: [
    { name: 'New York', value: 25 },
    { name: 'London', value: 18 },
    { name: 'Tokyo', value: 15 },
    { name: 'Singapore', value: 12 },
    { name: 'Dubai', value: 10 },
  ],
  careerInterests: [
    { name: 'Tech', value: 45 },
    { name: 'Finance', value: 25 },
    { name: 'Healthcare', value: 15 },
    { name: 'Creative', value: 10 },
    { name: 'Other', value: 5 },
  ],
  timeline: [
    { date: '2023-01-15', event: 'Joined Nexyou', type: 'milestone' },
    { date: '2023-03-22', event: 'First Premium Connection', type: 'connection' },
    { date: '2023-06-01', event: 'Reached 100 Profile Views', type: 'milestone' },
    { date: '2023-09-10', event: 'Unlocked "Globetrotter" Badge', type: 'achievement' },
  ],
});

const COLORS = ['#00FF9C', '#5A00FF', '#C800FF', '#FFD700'];

const StatsCard = ({ title, value, icon, change, trend }) => (
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-gray-400">{title}</CardTitle>
            {icon}
        </CardHeader>
        <CardContent>
            <div className="text-2xl font-bold text-white">{value}</div>
            <p className="text-xs text-gray-500">{change}</p>
        </CardContent>
    </Card>
);

const CareerTimelineItem = ({ item }) => {
    const icons = {
        milestone: <TrendingUp className="w-4 h-4" />,
        connection: <Heart className="w-4 h-4" />,
        achievement: <Crown className="w-4 h-4" />,
    };
    return (
        <div className="flex gap-4">
            <div className="w-8 h-8 rounded-full bg-white/10 flex items-center justify-center shrink-0">
                {icons[item.type] || <Activity className="w-4 h-4" />}
            </div>
            <div>
                <p className="font-medium text-white">{item.event}</p>
                <p className="text-xs text-gray-500">{new Date(item.date).toLocaleDateString()}</p>
            </div>
        </div>
    );
};


export default function AnalyticsPage() {
  const [userHandle, setUserHandle] = useState(null);
  const [mockData] = useState(generateMockData());
  const [analyticsEnabled, setAnalyticsEnabled] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);

  const safeAsync = useSafeAsync();
  const dedupedRequest = useRequestDeduplication();

  const fetchData = useCallback(async () => {
    setIsLoading(true);
    setError(null);
    const { data, error: apiError } = await safeAsync(async () => {
        const user = await dedupedRequest('user', User.me);
        if (!user) throw new Error("Please log in to view analytics.");
        
        const handles = await dedupedRequest(`handles-${user.email}`, () => Handle.filter({ owner_email: { '$eq': user.email } }));
        if (handles.length === 0) throw new Error("No handle found. Please claim one first.");

        return handles[0];
    });

    if (apiError) {
        setError(apiError.message);
        toast.error(apiError.message);
    } else {
        setUserHandle(data);
    }
    setIsLoading(false);
  }, [safeAsync, dedupedRequest]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const handleExportData = async () => {
    setIsExporting(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 2000));
      toast.success("Analytics data exported successfully!");
    } catch (error) {
      toast.error("Failed to export data");
    } finally {
      setIsExporting(false);
    }
  };
  
    if (isLoading) {
        return <LoadingSpinner centered size="lg" text="Loading Analytics..." />;
    }

    if (error) {
        return (
            <div className="p-6 text-center text-red-500">
                <p>{error}</p>
                <Button onClick={fetchData} variant="outline" className="mt-4">Retry</Button>
            </div>
        );
    }

  return (
    <ErrorBoundary>
        <div className="p-6 max-w-7xl mx-auto space-y-8 text-white">
            <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
                <div className="flex items-center justify-between mb-6">
                    <div>
                        <h1 className="text-3xl font-black text-white">Personal Analytics</h1>
                        <p className="text-gray-400">Insights for @{userHandle?.handle || 'your handle'}</p>
                    </div>
                    <div className="flex items-center gap-4">
                        <Button
                        variant="outline"
                        onClick={() => setAnalyticsEnabled(!analyticsEnabled)}
                        className="border-white/20 text-white bg-transparent hover:bg-white/10"
                        >
                        {analyticsEnabled ? <Eye className="w-4 h-4 mr-2" /> : <EyeOff className="w-4 h-4 mr-2" />}
                        {analyticsEnabled ? 'Analytics On' : 'Analytics Off'}
                        </Button>
                        <Button 
                        onClick={handleExportData}
                        disabled={isExporting}
                        className="bg-[#00FF9C] text-black hover:bg-[#00FF9C]/90"
                        >
                        <Download className="w-4 h-4 mr-2" />
                        {isExporting ? 'Exporting...' : 'Export Data'}
                        </Button>
                    </div>
                </div>

                {!analyticsEnabled && (
                    <Card className="bg-yellow-500/10 border-yellow-500/30">
                        <CardContent className="p-4">
                        <p className="text-yellow-400 text-center">
                            📊 Analytics are disabled. Enable them to see your networking insights.
                        </p>
                        </CardContent>
                    </Card>
                )}
            </motion.div>

            <AnimatePresence>
                {analyticsEnabled && (
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                    >
                         <Tabs defaultValue="overview">
                            <TabsList className="mb-4 bg-transparent border-b border-white/10 rounded-none p-0">
                                <TabsTrigger value="overview">Overview</TabsTrigger>
                                <TabsTrigger value="audience">Audience</TabsTrigger>
                                <TabsTrigger value="career">Career Insights</TabsTrigger>
                            </TabsList>
                            <TabsContent value="overview">
                                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                                    <StatsCard title="Profile Views" value="2,350" icon={<Eye className="w-4 h-4 text-gray-500" />} change="+20.1% from last month" />
                                    <StatsCard title="IRL Connections" value="+573" icon={<Heart className="w-4 h-4 text-gray-500" />} change="+180.1% from last month" />
                                    <StatsCard title="Engagement Rate" value="12.5%" icon={<Activity className="w-4 h-4 text-gray-500" />} change="+2.5% from last month" />
                                    <StatsCard title="Career Opportunities" value="12" icon={<Briefcase className="w-4 h-4 text-gray-500" />} change="+2 since last week" />
                                </div>
                                <div className="mt-6">
                                    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Profile Views</CardTitle>
                                        </CardHeader>
                                        <CardContent className="pl-2">
                                            <ResponsiveContainer width="100%" height={350}>
                                                <AreaChart data={mockData.profileViews}>
                                                    <defs>
                                                        <linearGradient id="colorUv" x1="0" y1="0" x2="0" y2="1">
                                                            <stop offset="5%" stopColor="#00FF9C" stopOpacity={0.8}/>
                                                            <stop offset="95%" stopColor="#00FF9C" stopOpacity={0}/>
                                                        </linearGradient>
                                                    </defs>
                                                    <XAxis dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} />
                                                    <YAxis stroke="#888888" fontSize={12} tickLine={false} axisLine={false} tickFormatter={(value) => `$${value}`} />
                                                    <CartesianGrid strokeDasharray="3 3" className="stroke-white/10" />
                                                    <Tooltip contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)' }} />
                                                    <Area type="monotone" dataKey="uv" stroke="#00FF9C" fillOpacity={1} fill="url(#colorUv)" />
                                                </AreaChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>
                             <TabsContent value="audience">
                                <div className="grid md:grid-cols-2 gap-6">
                                    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Age Demographics</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <ResponsiveContainer width="100%" height={300}>
                                                <PieChart>
                                                    <Pie data={mockData.demographics} cx="50%" cy="50%" labelLine={false} outerRadius={80} fill="#8884d8" dataKey="value" nameKey="name">
                                                        {mockData.demographics.map((entry, index) => (
                                                            <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                                        ))}
                                                    </Pie>
                                                    <Tooltip contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)' }}/>
                                                </PieChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>
                                    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Top Locations</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <ResponsiveContainer width="100%" height={300}>
                                                <BarChart data={mockData.locations} layout="vertical">
                                                    <XAxis type="number" hide />
                                                    <YAxis type="category" dataKey="name" stroke="#888888" fontSize={12} tickLine={false} axisLine={false} width={80} />
                                                    <Tooltip cursor={{fill: 'rgba(255,255,255,0.1)'}} contentStyle={{ backgroundColor: '#1A1A1A', border: '1px solid rgba(255,255,255,0.1)' }}/>
                                                    <Bar dataKey="value" fill="rgba(0, 255, 156, 0.7)" background={{ fill: '#eee', opacity: 0.1 }} />
                                                </BarChart>
                                            </ResponsiveContainer>
                                        </CardContent>
                                    </Card>
                                </div>
                            </TabsContent>
                             <TabsContent value="career">
                                 <div className="grid md:grid-cols-2 gap-6">
                                    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Career Interests of Viewers</CardTitle>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex flex-wrap gap-2">
                                                {mockData.careerInterests.map(interest => (
                                                    <Badge key={interest.name} variant="secondary" className="bg-white/10 text-white">{interest.name} ({interest.value}%)</Badge>
                                                ))}
                                            </div>
                                        </CardContent>
                                    </Card>
                                     <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
                                        <CardHeader>
                                            <CardTitle className="text-white">Career Journey</CardTitle>
                                        </CardHeader>
                                        <CardContent className="space-y-4">
                                            {mockData.timeline.map((item, i) => <CareerTimelineItem key={i} item={item} />)}
                                        </CardContent>
                                    </Card>
                                 </div>
                            </TabsContent>
                        </Tabs>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    </ErrorBoundary>
  );
}