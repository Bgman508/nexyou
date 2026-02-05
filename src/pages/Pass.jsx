import React, { useState, useEffect, useCallback } from 'react';
import { TransitPass } from '@/entities/TransitPass';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Bus, TramFront, Train, Car, Plus, Repeat, History } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';

const PassTypeIcon = ({ type }) => {
  const icons = {
    subway: <Train />,
    bus: <Bus />,
    scooter: <TramFront />,
    bike: <Train />, // Using Train for bike as placeholder
    toll: <Car />,
    parking: <Car />,
    universal: <Train />,
  };
  return icons[type] || <Bus />;
};

export default function Pass() {
  const [passes, setPasses] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchPasses = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const userPasses = await TransitPass.filter({ user_email: { '$eq': user.email } });
      setPasses(userPasses);
      
      // If no passes exist, create a default one for demo purposes
      if (userPasses.length === 0) {
        const defaultPass = await TransitPass.create({
          user_email: user.email,
          city: "New York",
          country: "USA",
          pass_type: "universal",
          pass_id: `NEXYOU-${user.id.slice(0, 8)}`,
          balance: 2550, // $25.50
        });
        setPasses([defaultPass]);
      }
    } catch (err) {
      toast.error("Failed to load your transit passes.");
      console.error(err);
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchPasses();
  }, [fetchPasses]);

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Your Pass..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-md mx-auto space-y-6">
        <h1 className="text-3xl font-black text-white text-center">Nexyou Pass</h1>
        <p className="text-gray-400 text-center">Your global pass for transit, tolls, and more.</p>

        {passes.length === 0 ? (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 p-8 text-center">
            <h3 className="text-xl font-bold text-white mb-2">No Passes Found</h3>
            <p className="text-gray-400 mb-4">Add a new pass to get started.</p>
            <Button><Plus className="w-4 h-4 mr-2" />Add Pass</Button>
          </Card>
        ) : (
          passes.map(pass => (
            <Card key={pass.id} className="bg-gradient-to-br from-[#5A00FF] to-[#C800FF] text-white overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                <CardTitle>{pass.city}, {pass.country}</CardTitle>
                <Badge variant="secondary" className="capitalize bg-white/20 text-white">
                  {pass.pass_type}
                </Badge>
              </CardHeader>
              <CardContent>
                <div className="text-center mb-6">
                  <p className="text-sm opacity-80">Current Balance</p>
                  <p className="text-5xl font-bold">${(pass.balance / 100).toFixed(2)}</p>
                </div>
                <div className="flex justify-around items-center bg-black/20 p-3 rounded-lg">
                  <Button variant="ghost" className="flex-col h-16"><Plus className="w-5 h-5 mb-1" /><span className="text-xs">Add Funds</span></Button>
                  <Button variant="ghost" className="flex-col h-16"><Repeat className="w-5 h-5 mb-1" /><span className="text-xs">Auto-Reload</span></Button>
                  <Button variant="ghost" className="flex-col h-16"><History className="w-5 h-5 mb-1" /><span className="text-xs">History</span></Button>
                </div>
              </CardContent>
            </Card>
          ))
        )}

        {passes[0] && (
          <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
            <CardHeader>
              <CardTitle className="text-white">Recent Trips</CardTitle>
            </CardHeader>
            <CardContent>
              {passes[0].recent_trips.length > 0 ? (
                <ul className="space-y-3">
                  {passes[0].recent_trips.slice(0, 5).map((trip, i) => (
                    <li key={i} className="flex items-center justify-between text-sm">
                      <div className="flex items-center gap-3">
                        <PassTypeIcon type={trip.trip_type} />
                        <div>
                          <p className="font-medium text-white">{trip.location}</p>
                          <p className="text-xs text-gray-400">{new Date(trip.timestamp).toLocaleString()}</p>
                        </div>
                      </div>
                      <p className="font-bold text-white">-${(trip.amount / 100).toFixed(2)}</p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-gray-500 text-center py-4">No recent trips.</p>
              )}
            </CardContent>
          </Card>
        )}
      </div>
    </ErrorBoundary>
  );
}