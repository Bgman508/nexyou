
import React, { useState, useEffect } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { PaymentMethod } from '@/entities/PaymentMethod';
import { processPayment } from '@/functions/processPayment';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { DollarSign, Send, Loader2, CheckCircle, AlertCircle, Bitcoin, Wallet, CreditCard as CashApp } from 'lucide-react';

const PaymentMethodIcon = ({ type, selected }) => {
  const Icon = {
    venmo: Send, cashapp: CashApp, paypal: Wallet, bitcoin: Bitcoin
  }[type] || DollarSign;
  
  return (
    <div className={`w-12 h-12 rounded-full flex items-center justify-center transition-all ${
      selected ? 'bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black' : 'bg-white/10 text-white'
    }`}>
      <Icon className="w-6 h-6" />
    </div>
  );
};

export default function OneClickPay({ isOpen, onClose, recipientHandle, recipientEmail }) {
  const [step, setStep] = useState('loading'); // loading, selection, processing, success, error
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [paymentMethods, setPaymentMethods] = useState([]);
  const [selectedMethod, setSelectedMethod] = useState(null);

  useEffect(() => {
    if (!isOpen) {
      // Reset state on close
      setTimeout(() => {
        setStep('loading');
        setAmount('');
        setMessage('');
        setPaymentMethods([]);
        setSelectedMethod(null);
      }, 300);
      return;
    }

    const fetchRecipientData = async () => {
      try {
        const methods = await PaymentMethod.filter({ user_email: { '$eq': recipientEmail }, is_active: { '$eq': true }});
        if (methods.length > 0) {
          setPaymentMethods(methods);
          setSelectedMethod(methods[0]);
          setStep('selection');
        } else {
          setStep('error');
        }
      } catch (error) {
        console.error("Error fetching payment methods:", error);
        setStep('error');
      }
    };
    
    fetchRecipientData();
  }, [isOpen, recipientEmail]);

  const handlePay = async () => {
    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      toast.error('Please enter a valid amount.');
      return;
    }
    if (!selectedMethod) {
      toast.error('Please select a payment method.');
      return;
    }

    setStep('processing');
    try {
      const response = await processPayment({
        recipient_email: recipientEmail,
        recipient_handle: recipientHandle,
        amount: Math.round(numAmount * 100), // convert to cents
        payment_method: selectedMethod.type,
        payment_address: selectedMethod.address,
        message: message,
      });

      if (response.data.success) {
        setStep('success');
        setTimeout(() => onClose(), 2000);
      } else {
        toast.error(response.data.message || 'Payment failed.');
        setStep('error');
      }
    } catch (error) {
      console.error('Payment processing error:', error);
      toast.error('An unexpected error occurred.');
      setStep('error');
    }
  };
  
  const renderContent = () => {
    switch(step) {
      case 'loading':
        return <div className="flex justify-center items-center h-48"><Loader2 className="w-8 h-8 animate-spin text-[#00FF9C]" /></div>;
      case 'error':
        return (
          <div className="text-center space-y-4">
            <AlertCircle className="w-12 h-12 text-red-500 mx-auto"/>
            <p className="font-bold text-lg">Payment Unavailable</p>
            <p className="text-gray-400">@{recipientHandle} has not set up any payment methods.</p>
          </div>
        );
      case 'success':
        return (
          <div className="text-center space-y-4">
            <CheckCircle className="w-12 h-12 text-green-500 mx-auto"/>
            <p className="font-bold text-lg">Payment Sent!</p>
            <p className="text-gray-400">Your payment to @{recipientHandle} was successful.</p>
          </div>
        );
      case 'processing':
        return (
          <div className="text-center space-y-4">
            <Loader2 className="w-12 h-12 animate-spin text-[#00FF9C] mx-auto"/>
            <p className="font-bold text-lg">Processing Payment...</p>
          </div>
        );
      case 'selection':
        return (
          <div className="space-y-6">
            <div>
              <label className="text-sm font-medium text-gray-400">Amount (USD)</label>
              <div className="relative mt-1">
                <DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
                <Input
                  type="number"
                  placeholder="10.00"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                  className="pl-10 h-12 text-lg font-bold bg-white/5 border-white/10"
                />
              </div>
            </div>
            
            <div>
              <label className="text-sm font-medium text-gray-400">Payment Method</label>
              <div className="flex gap-3 mt-2">
                {paymentMethods.map(method => (
                  <button key={method.id} onClick={() => setSelectedMethod(method)}>
                    <PaymentMethodIcon type={method.type} selected={selectedMethod?.id === method.id} />
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-sm font-medium text-gray-400">Message (Optional)</label>
              <Textarea 
                placeholder="For the great advice!"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                className="mt-1 bg-white/5 border-white/10"
              />
            </div>
            
            <Button onClick={handlePay} className="w-full h-12 bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
              <Send className="w-5 h-5 mr-2" />
              Send Payment
            </Button>
          </div>
        );
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10 rounded-3xl">
        <DialogHeader>
          <DialogTitle className="text-center text-2xl font-black">
            Send to @{recipientHandle}
          </DialogTitle>
        </DialogHeader>
        <motion.div 
          key={step}
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className="py-6"
        >
          {renderContent()}
        </motion.div>
      </DialogContent>
    </Dialog>
  );
}
