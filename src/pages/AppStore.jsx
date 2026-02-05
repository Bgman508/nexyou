import React, { useState, useEffect, useCallback } from 'react';
import { MiniApp } from '@/entities/MiniApp';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { 
  Smartphone, Download, Star, Search, Code, Gamepad2, ShoppingCart,
  Utensils, Plane, Heart, Briefcase, Music
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const CategoryIcon = ({ category }) => {
  const icons = {
    games: <Gamepad2 className="w-5 h-5" />,
    productivity: <Briefcase className="w-5 h-5" />,
    shopping: <ShoppingCart className="w-5 h-5" />,
    food: <Utensils className="w-5 h-5" />,
    travel: <Plane className="w-5 h-5" />,
    entertainment: <Music className="w-5 h-5" />,
    business: <Briefcase className="w-5 h-5" />,
    health: <Heart className="w-5 h-5" />
  };
  return icons[category] || <Smartphone className="w-5 h-5" />;
};

const AppCard = ({ app, onInstall, isInstalled }) => (
  <motion.div
    layout
    initial={{ opacity: 0, scale: 0.9 }}
    animate={{ opacity: 1, scale: 1 }}
    exit={{ opacity: 0, scale: 0.9 }}
    whileHover={{ y: -4 }}
  >
    <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-[#00FF9C]/50 transition-all h-full">
      <CardContent className="p-4">
        <div className="flex items-start gap-3 mb-4">
          <div className="w-12 h-12 bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-xl flex items-center justify-center font-bold text-white">
            {app.app_name.substring(0, 2)}
          </div>
          <div className="flex-1 min-w-0">
            <h3 className="font-bold text-white truncate">{app.app_name}</h3>
            <p className="text-xs text-gray-400 flex items-center gap-1">
              <CategoryIcon category={app.category} />
              {app.category}
            </p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 text-yellow-400">
              <Star className="w-3 h-3 fill-current" />
              <span className="text-xs">{app.rating.toFixed(1)}</span>
            </div>
            <p className="text-xs text-gray-500">{app.installs.toLocaleString()}</p>
          </div>
        </div>

        <p className="text-sm text-gray-300 mb-4 line-clamp-2">
          {app.description}
        </p>

        <div className="flex items-center justify-between mb-4">
          <div className="flex gap-1">
            {app.tags.slice(0, 2).map((tag) => (
              <Badge key={tag} variant="outline" className="text-xs">
                {tag}
              </Badge>
            ))}
          </div>
          <Badge className={
            app.revenue_model === 'free' ? 'bg-green-500/20 text-green-400' :
            app.revenue_model === 'paid' ? 'bg-blue-500/20 text-blue-400' :
            'bg-yellow-500/20 text-yellow-400'
          }>
            {app.revenue_model === 'free' ? 'Free' : `$${(app.price / 100).toFixed(2)}`}
          </Badge>
        </div>

        <Button
          onClick={() => onInstall(app)}
          className={`w-full ${
            isInstalled 
              ? 'bg-gray-600 text-gray-300' 
              : 'bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold'
          }`}
          disabled={isInstalled}
        >
          <Download className="w-4 h-4 mr-2" />
          {isInstalled ? 'Installed' : 'Install'}
        </Button>
      </CardContent>
    </Card>
  </motion.div>
);

const PublishAppDialog = ({ isOpen, onClose, onPublish }) => {
  const [appData, setAppData] = useState({
    app_name: '',
    category: 'productivity',
    description: '',
    app_url: '',
    revenue_model: 'free',
    price: 0
  });

  const handleSubmit = () => {
    if (!appData.app_name.trim() || !appData.description.trim() || !appData.app_url.trim()) {
      toast.error('Please fill in all required fields');
      return;
    }
    onPublish(appData);
    setAppData({
      app_name: '', category: 'productivity', description: '',
      app_url: '', revenue_model: 'free', price: 0
    });
    onClose();
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10 max-w-md">
        <DialogHeader>
          <DialogTitle>Publish Mini App</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="App Name"
            value={appData.app_name}
            onChange={(e) => setAppData({...appData, app_name: e.target.value})}
          />
          <select
            value={appData.category}
            onChange={(e) => setAppData({...appData, category: e.target.value})}
            className="w-full p-2 bg-white/5 border border-white/20 rounded text-white"
          >
            <option value="productivity">Productivity</option>
            <option value="games">Games</option>
            <option value="shopping">Shopping</option>
            <option value="food">Food & Drink</option>
            <option value="travel">Travel</option>
            <option value="entertainment">Entertainment</option>
            <option value="business">Business</option>
            <option value="health">Health</option>
          </select>
          <textarea
            placeholder="App Description"
            value={appData.description}
            onChange={(e) => setAppData({...appData, description: e.target.value})}
            className="w-full p-2 bg-white/5 border border-white/20 rounded text-white h-20"
          />
          <Input
            placeholder="App URL"
            value={appData.app_url}
            onChange={(e) => setAppData({...appData, app_url: e.target.value})}
          />
          <div className="flex gap-3">
            <Button variant="outline" onClick={onClose}>Cancel</Button>
            <Button onClick={handleSubmit} className="bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black">
              Publish App
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default function AppStore() {
  const [apps, setApps] = useState([]);
  const [installedApps, setInstalledApps] = useState(new Set());
  const [filteredApps, setFilteredApps] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isPublishDialogOpen, setIsPublishDialogOpen] = useState(false);
  const [currentUser, setCurrentUser] = useState(null);

  const categories = [
    { id: 'all', name: 'All Apps', icon: <Smartphone /> },
    { id: 'games', name: 'Games', icon: <Gamepad2 /> },
    { id: 'productivity', name: 'Productivity', icon: <Briefcase /> },
    { id: 'shopping', name: 'Shopping', icon: <ShoppingCart /> },
    { id: 'food', name: 'Food', icon: <Utensils /> },
    { id: 'travel', name: 'Travel', icon: <Plane /> },
    { id: 'entertainment', name: 'Entertainment', icon: <Music /> },
    { id: 'health', name: 'Health', icon: <Heart /> }
  ];

  const fetchApps = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);

      const allApps = await MiniApp.filter({ status: { '$eq': 'approved' } }, '-installs');
      setApps(allApps);
      setFilteredApps(allApps);

      // Create sample apps if none exist
      if (allApps.length === 0) {
        const sampleApps = [
          {
            app_name: 'Quick Notes',
            developer_email: 'dev@example.com',
            category: 'productivity',
            description: 'Simple note-taking app with sync across devices',
            app_url: 'https://notes.nexyou.app',
            icon_url: 'https://api.dicebear.com/8.x/shapes/svg?seed=notes',
            revenue_model: 'free',
            price: 0,
            rating: 4.5,
            installs: 1200,
            tags: ['notes', 'productivity', 'sync']
          },
          {
            app_name: 'Food Finder',
            developer_email: 'chef@example.com',
            category: 'food',
            description: 'Discover great restaurants and food trucks near you',
            app_url: 'https://food.nexyou.app',
            icon_url: 'https://api.dicebear.com/8.x/shapes/svg?seed=food',
            revenue_model: 'freemium',
            price: 299,
            rating: 4.2,
            installs: 850,
            tags: ['food', 'restaurants', 'location']
          },
          {
            app_name: 'Crypto Tracker',
            developer_email: 'crypto@example.com',
            category: 'business',
            description: 'Track cryptocurrency prices and portfolio performance',
            app_url: 'https://crypto.nexyou.app',
            icon_url: 'https://api.dicebear.com/8.x/shapes/svg?seed=crypto',
            revenue_model: 'paid',
            price: 199,
            rating: 4.7,
            installs: 650,
            tags: ['crypto', 'finance', 'portfolio']
          }
        ];

        for (const app of sampleApps) {
          await MiniApp.create(app);
        }
        setApps(sampleApps);
        setFilteredApps(sampleApps);
      }
    } catch (err) {
      toast.error("Failed to load apps.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchApps();
  }, [fetchApps]);

  useEffect(() => {
    let filtered = apps;

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(app => app.category === selectedCategory);
    }

    if (searchQuery) {
      filtered = filtered.filter(app => 
        app.app_name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
        app.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()))
      );
    }

    setFilteredApps(filtered);
  }, [apps, selectedCategory, searchQuery]);

  const handleInstall = async (app) => {
    try {
      // Simulate installation
      await MiniApp.update(app.id, { installs: app.installs + 1 });
      setInstalledApps(new Set([...installedApps, app.id]));
      toast.success(`${app.app_name} installed successfully!`);
      
      // Update local state
      setApps(apps.map(a => a.id === app.id ? {...a, installs: a.installs + 1} : a));
    } catch (error) {
      toast.error('Installation failed. Please try again.');
    }
  };

  const handlePublishApp = async (appData) => {
    if (!currentUser) return;
    
    try {
      const newApp = await MiniApp.create({
        ...appData,
        developer_email: currentUser.email,
        status: 'review',
        price: appData.price * 100, // Convert to cents
        rating: 0,
        installs: 0,
        tags: [],
        icon_url: `https://api.dicebear.com/8.x/shapes/svg?seed=${appData.app_name}`
      });
      
      toast.success('App submitted for review!');
      fetchApps(); // Refresh apps list
    } catch (error) {
      toast.error('Failed to publish app. Please try again.');
    }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading App Store..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <PublishAppDialog
          isOpen={isPublishDialogOpen}
          onClose={() => setIsPublishDialogOpen(false)}
          onPublish={handlePublishApp}
        />

        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-black text-white flex items-center gap-3">
              <Smartphone /> App Store
            </h1>
            <p className="text-gray-400">Discover and install mini apps for Nexyou.</p>
          </div>
          <Button onClick={() => setIsPublishDialogOpen(true)} className="bg-gradient-to-r from-[#5A00FF] to-[#C800FF] text-white">
            <Code className="w-4 h-4 mr-2" />
            Publish App
          </Button>
        </div>

        {/* Search and Categories */}
        <div className="space-y-4">
          <div className="relative">
            <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
            <Input
              placeholder="Search apps..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 bg-white/5 border-white/20"
            />
          </div>

          <div className="flex gap-2 overflow-x-auto">
            {categories.map((category) => (
              <Button
                key={category.id}
                variant={selectedCategory === category.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory(category.id)}
                className="flex items-center gap-2 whitespace-nowrap"
              >
                {category.icon}
                {category.name}
              </Button>
            ))}
          </div>
        </div>

        {/* Apps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          <AnimatePresence layout>
            {filteredApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                onInstall={handleInstall}
                isInstalled={installedApps.has(app.id)}
              />
            ))}
          </AnimatePresence>
        </div>

        {filteredApps.length === 0 && (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-12 text-center">
            <Smartphone className="w-16 h-16 text-gray-500 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-white mb-2">No Apps Found</h3>
            <p className="text-gray-400 mb-6">
              {searchQuery ? 
                `No apps match "${searchQuery}"` : 
                `No apps in ${categories.find(c => c.id === selectedCategory)?.name} category`
              }
            </p>
            <Button onClick={() => { setSearchQuery(''); setSelectedCategory('all'); }}>
              Browse All Apps
            </Button>
          </Card>
        )}
      </div>
    </ErrorBoundary>
  );
}