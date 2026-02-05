import React, { useState, useEffect } from 'react';
import { Merchant } from '@/entities/Merchant';
import { Transaction } from '@/entities/Transaction';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import {
  Store, QrCode, CreditCard, TrendingUp, Users, 
  Settings, Plus, Receipt
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const StatsCard = ({ icon: Icon, title, value, change, color = 'text-white' }) => (
  <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
    <CardContent className="p-4">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm">{title}</p>
          <p className={`text-2xl font-bold ${color}`}>{value}</p>
          {change && (
            <p className="text-green-400 text-xs">+{change}% this month</p>
          )}
        </div>
        <Icon className="w-8 h-8 text-gray-400" />
      </div>
    </CardContent>
  </Card>
);

export default function MerchantHub() {
  const [user, setUser] = useState(null);
  const [merchant, setMerchant] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [showSetup, setShowSetup] = useState(false);
  const [setupData, setSetupData] = useState({
    business_name: '',
    business_type: 'restaurant',
    address: '',
    phone: ''
  });

  useEffect(() => {
    const fetchData = async () => {
      try {
        const currentUser = await User.me();
        setUser(currentUser);

        // Check if user has a merchant profile
        const merchants = await Merchant.filter({ owner_email: { '$eq': currentUser.email } });
        if (merchants.length > 0) {
          setMerchant(merchants[0]);
          
          // Fetch recent transactions
          const recentTransactions = await Transaction.filter({
            merchant_id: { '$eq': merchants[0].id }
          }, '-created_date', 10);
          setTransactions(recentTransactions);
        } else {
          setShowSetup(true);
        }
      } catch (error) {
        console.error('Error fetching merchant data:', error);
        toast.error('Failed to load merchant data');
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, []);

  const setupMerchant = async () => {
    try {
      const merchantData = {
        ...setupData,
        owner_email: user.email,
        merchant_qr: `NX_${Date.now()}`, // Generate unique QR ID
        verification_status: 'pending',
        payment_settings: {
          accepted_currencies: ['USD', 'EUR', 'BTC'],
          crypto_enabled: true,
          instant_settlement: true
        }
      };

      const newMerchant = await Merchant.create(merchantData);
      setMerchant(newMerchant);
      setShowSetup(false);
      toast.success('Business profile created successfully!');
    } catch (error) {
      console.error('Error creating merchant:', error);
      toast.error('Failed to create business profile');
    }
  };

  if (isLoading) {
    return (
      <div className="p-6 max-w-4xl mx-auto">
        <div className="text-center py-20">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-4 border-[#00FF9C] border-t-transparent rounded-full mx-auto mb-4"
          />
          <p className="text-gray-400">Loading merchant dashboard...</p>
        </div>
      </div>
    );
  }

  if (showSetup) {
    return (
      <div className="p-6 max-w-md mx-auto">
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <Store className="w-6 h-6" />
              Setup Your Business
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <Input
              placeholder="Business Name"
              value={setupData.business_name}
              onChange={(e) => setSetupData({...setupData, business_name: e.target.value})}
              className="bg-white/5 border-white/20"
            />
            
            <Select
              value={setupData.business_type}
              onValueChange={(value) => setSetupData({...setupData, business_type: value})}
            >
              <SelectTrigger className="bg-white/5 border-white/20">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="restaurant">Restaurant</SelectItem>
                <SelectItem value="retail">Retail Store</SelectItem>
                <SelectItem value="service">Service Business</SelectItem>
                <SelectItem value="entertainment">Entertainment</SelectItem>
              </SelectContent>
            </Select>

            <Input
              placeholder="Business Address"
              value={setupData.address}
              onChange={(e) => setSetupData({...setupData, address: e.target.value})}
              className="bg-white/5 border-white/20"
            />

            <Input
              placeholder="Phone Number"
              value={setupData.phone}
              onChange={(e) => setSetupData({...setupData, phone: e.target.value})}
              className="bg-white/5 border-white/20"
            />

            <Button 
              onClick={setupMerchant}
              disabled={!setupData.business_name}
              className="w-full bg-[#00FF9C] text-black"
            >
              <Plus className="w-4 h-4 mr-2" />
              Create Business Profile
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-4 max-w-4xl mx-auto space-y-6">
      <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-black text-white">{merchant?.business_name}</h1>
            <div className="flex items-center gap-2">
              <Badge className={`${
                merchant?.verification_status === 'verified' ? 'bg-green-500/20 text-green-400' : 'bg-yellow-500/20 text-yellow-400'
              }`}>
                {merchant?.verification_status}
              </Badge>
              <span className="text-gray-400 text-sm capitalize">{merchant?.business_type}</span>
            </div>
          </div>
          <Button className="bg-white/10 hover:bg-white/20">
            <Settings className="w-4 h-4 mr-2" />
            Settings
          </Button>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <StatsCard
            icon={CreditCard}
            title="Today's Sales"
            value="$1,247"
            change={12}
            color="text-green-400"
          />
          <StatsCard
            icon={TrendingUp}
            title="Total Revenue"
            value={`$${((merchant?.total_revenue || 0) / 100).toLocaleString()}`}
          />
          <StatsCard
            icon={Users}
            title="Customers"
            value="89"
            change={8}
          />
          <StatsCard
            icon={Receipt}
            title="Transactions"
            value={merchant?.total_transactions || 0}
          />
        </div>

        {/* QR Code Section */}
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 mb-6">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-2">
              <QrCode className="w-5 h-5" />
              Your Payment QR Code
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-300 mb-2">Customers scan this to pay</p>
                <p className="text-sm text-gray-500 font-mono">ID: {merchant?.merchant_qr}</p>
              </div>
              <div className="w-24 h-24 bg-white rounded-lg flex items-center justify-center">
                <QrCode className="w-16 h-16 text-black" />
              </div>
            </div>
            <div className="flex gap-2 mt-4">
              <Button size="sm" className="bg-[#00FF9C] text-black">
                Download QR
              </Button>
              <Button size="sm" variant="outline">
                Print QR
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Recent Transactions */}
        <Card className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10">
          <CardHeader>
            <CardTitle className="text-white">Recent Transactions</CardTitle>
          </CardHeader>
          <CardContent>
            {transactions.length > 0 ? (
              <div className="space-y-3">
                {transactions.slice(0, 5).map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-3 bg-white/5 rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] flex items-center justify-center">
                        <span className="text-black text-xs font-bold">
                          {transaction.customer_handle?.substring(0, 2).toUpperCase()}
                        </span>
                      </div>
                      <div>
                        <p className="font-medium text-white">@{transaction.customer_handle}</p>
                        <p className="text-xs text-gray-500">
                          {new Date(transaction.created_date).toLocaleDateString()}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-green-400">
                        +${(transaction.amount / 100).toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-500 capitalize">
                        {transaction.payment_method?.replace('_', ' ')}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8">
                <Receipt className="w-12 h-12 text-gray-500 mx-auto mb-4" />
                <p className="text-gray-400">No transactions yet</p>
                <p className="text-gray-500 text-sm">Share your QR code to start accepting payments</p>
              </div>
            )}
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}