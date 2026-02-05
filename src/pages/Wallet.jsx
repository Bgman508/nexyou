
import React, { useState, useEffect, useCallback } from 'react';
import { CurrencyWallet } from '@/entities/CurrencyWallet';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Link } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { Plus, Send, Repeat, History } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';
import SendPaymentModal from '../components/SendPaymentModal';

const currencyIcons = {
  USD: <span className="font-bold">$</span>,
  EUR: <span className="font-bold">€</span>,
  GBP: <span className="font-bold">£</span>,
  JPY: <span className="font-bold">¥</span>,
  BTC: <span className="font-bold">₿</span>,
  ETH: <span className="font-bold">Ξ</span>,
  USDC: <span className="font-bold">稳定</span>,
};

const CurrencyCard = ({ currency, balance }) => (
  <Card className="bg-white/5 border-white/10">
    <CardContent className="p-4 flex items-center justify-between">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-full bg-white/10 flex items-center justify-center text-[#00FF9C]">
          {currencyIcons[currency] || <span>?</span>}
        </div>
        <div>
          <p className="font-bold text-lg text-white">{(balance / 100).toFixed(2)}</p>
          <p className="text-sm text-gray-400">{currency}</p>
        </div>
      </div>
    </CardContent>
  </Card>
);

export default function GlobalWallet() {
  const [wallet, setWallet] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSendModalOpen, setIsSendModalOpen] = useState(false);

  const fetchWalletData = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      let userWallets = await CurrencyWallet.filter({ user_email: { '$eq': user.email } });
      if (userWallets.length === 0) {
        const newWallet = await CurrencyWallet.create({ user_email: user.email, balances: { USD: 5000 } }); // Start with $50
        setWallet(newWallet);
      } else {
        setWallet(userWallets[0]);
      }
    } catch (err) {
      toast.error("Failed to load wallet data.");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchWalletData();
  }, [fetchWalletData]);

  if (isLoading) return <LoadingSpinner centered text="Loading Global Wallet..." />;
  
  const totalBalanceUSD = Object.entries(wallet?.balances || {}).reduce((acc, [curr, bal]) => {
      // In a real app, you'd use wallet.exchange_rates to convert
      if (curr === 'USD') return acc + (bal / 100);
      return acc; // Simplified for now
  }, 0);

  return (
    <ErrorBoundary>
      <SendPaymentModal 
        isOpen={isSendModalOpen}
        onClose={() => setIsSendModalOpen(false)}
      />
      <div className="p-6 max-w-md mx-auto space-y-6 text-white">
        <Card className="bg-gradient-to-br from-[#5A00FF] to-[#C800FF] text-white">
          <CardHeader>
            <CardTitle>Total Balance</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-4xl font-bold">${totalBalanceUSD.toFixed(2)}</p>
            <p className="text-sm opacity-80">Across all currencies</p>
          </CardContent>
        </Card>

        <div className="grid grid-cols-3 gap-2">
          <Button variant="outline" className="flex-col h-20" onClick={() => toast.info('Adding funds will be available soon!')}>
            <Plus /><span className="text-xs mt-1">Add Funds</span>
          </Button>
          <Button variant="outline" className="flex-col h-20" onClick={() => setIsSendModalOpen(true)}>
            <Send /><span className="text-xs mt-1">Send</span>
          </Button>
          <Button variant="outline" className="flex-col h-20" onClick={() => toast.info('Currency exchange is coming soon!')}>
            <Repeat /><span className="text-xs mt-1">Exchange</span>
          </Button>
        </div>

        <div>
          <div className="flex justify-between items-center mb-3">
            <h2 className="text-lg font-bold">Your Currencies</h2>
            <Link to={createPageUrl('PaymentHistory')}>
              <Button variant="ghost" size="sm" className="text-gray-400 hover:text-white">
                <History className="w-4 h-4 mr-2" />
                History
              </Button>
            </Link>
          </div>
          <div className="space-y-3">
            {wallet && Object.entries(wallet.balances).map(([currency, balance]) => (
                balance > 0 && <CurrencyCard key={currency} currency={currency} balance={balance} />
            ))}
          </div>
        </div>
      </div>
    </ErrorBoundary>
  );
}
