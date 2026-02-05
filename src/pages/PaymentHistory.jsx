
import React, { useState, useEffect, useCallback } from 'react';
import { Payment } from '@/entities/Payment';
import { User } from '@/entities/User';
import { Card, CardContent } from '@/components/ui/card';
import { ArrowUpRight, ArrowDownLeft } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { toast } from 'sonner';

const TransactionItem = ({ transaction, currentUserEmail }) => {
  const isSent = transaction.sender_email === currentUserEmail;
  const counterparty = isSent ? transaction.recipient_handle : transaction.sender_handle;
  const amount = (transaction.amount / 100).toFixed(2);

  return (
    <Card className="bg-white/5 border-white/10">
      <CardContent className="p-3 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className={`w-10 h-10 rounded-full flex items-center justify-center ${isSent ? 'bg-red-500/20 text-red-400' : 'bg-green-500/20 text-green-400'}`}>
            {isSent ? <ArrowUpRight /> : <ArrowDownLeft />}
          </div>
          <div>
            <p className="font-bold text-white">{isSent ? 'Sent to' : 'Received from'} @{counterparty}</p>
            <p className="text-xs text-gray-400">{new Date(transaction.created_date).toLocaleString()}</p>
          </div>
        </div>
        <p className={`font-bold text-lg ${isSent ? 'text-white' : 'text-green-400'}`}>
          {isSent ? '-' : '+'}${amount}
        </p>
      </CardContent>
    </Card>
  );
};

export default function PaymentHistory() {
  const [transactions, setTransactions] = useState([]);
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchHistory = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      setCurrentUser(user);
      const userTransactions = await Payment.filter({
        '$or': [
          { sender_email: { '$eq': user.email } },
          { recipient_email: { '$eq': user.email } }
        ]
      }, '-created_date', 50);
      setTransactions(userTransactions);
    } catch (err) {
      toast.error("Failed to load payment history.");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchHistory();
  }, [fetchHistory]);

  if (isLoading) {
    return <LoadingSpinner centered text="Loading History..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-md mx-auto space-y-6 text-white">
        <h1 className="text-2xl font-bold text-center">Transaction History</h1>
        {transactions.length === 0 ? (
          <p className="text-center text-gray-500">No transactions yet.</p>
        ) : (
          <div className="space-y-3">
            {transactions.map(tx => (
              <TransactionItem key={tx.id} transaction={tx} currentUserEmail={currentUser.email} />
            ))}
          </div>
        )}
      </div>
    </ErrorBoundary>
  );
}
