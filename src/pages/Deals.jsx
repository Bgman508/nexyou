
import React, { useState, useEffect, useCallback } from 'react';
import { SmartContract } from '@/entities/SmartContract';
import { User } from '@/entities/User';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Handshake, FileText, CircleDot, CheckCircle2, AlertCircle } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';

const DealCard = ({ deal }) => {
  const statusConfig = {
    draft: { icon: <FileText />, color: 'bg-gray-500' },
    pending_signatures: { icon: <CircleDot />, color: 'bg-yellow-500' },
    active: { icon: <CheckCircle2 />, color: 'bg-green-500' },
    voided: { icon: <AlertCircle />, color: 'bg-red-500' },
  };
  const { icon, color } = statusConfig[deal.status] || statusConfig.draft;

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-white">{deal.title}</CardTitle>
          <Badge className={color}>{deal.status}</Badge>
        </div>
      </CardHeader>
      <CardContent>
        <p className="text-gray-400 mb-4">{deal.terms.description}</p>
        <div className="flex justify-between items-center">
          <div className="text-sm">
            <p className="text-gray-500">Participants</p>
            <p className="font-medium text-white">{deal.participants.map(p => `@${p.handle}`).join(', ')}</p>
          </div>
          <Button variant="outline" size="sm">View Deal</Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default function Deals() {
  const [deals, setDeals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDeals = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const userDeals = await SmartContract.filter({ 'participants.email': { '$in': [user.email] } });
      setDeals(userDeals);
    } catch (err) {
      toast.error("Failed to load deals.");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchDeals();
  }, [fetchDeals]);

  if (isLoading) {
    return <LoadingSpinner centered text="Loading Deals..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-2xl mx-auto space-y-6 text-white">
        <h1 className="text-3xl font-black text-center flex items-center justify-center gap-3"><Handshake /> Deals</h1>
        <div className="space-y-4">
          {deals.length > 0 ? (
            deals.map(deal => <DealCard key={deal.id} deal={deal} />)
          ) : (
            <p className="text-center text-gray-500">You have no active deals.</p>
          )}
        </div>
      </div>
    </ErrorBoundary>
  );
}
