import React, { useState, useEffect } from 'react';
import { processP2PPayment } from '@/functions/processP2PPayment';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Loader2, Send } from 'lucide-react';
import { toast } from 'sonner';

export default function SendPaymentModal({ isOpen, onClose, recipientEmail, recipientHandle }) {
  const [amount, setAmount] = useState('');
  const [message, setMessage] = useState('');
  const [paymentMethod, setPaymentMethod] = useState('stripe');
  const [isSending, setIsSending] = useState(false);
  const [email, setEmail] = useState('');

  useEffect(() => {
    if (recipientEmail) {
      setEmail(recipientEmail);
    }
  }, [recipientEmail]);

  const handleSend = async () => {
    if (!email || !amount) {
      toast.error('Recipient email and amount are required.');
      return;
    }

    setIsSending(true);
    try {
      const response = await processP2PPayment({
        recipient_email: email,
        amount: parseFloat(amount),
        message,
        payment_method: paymentMethod
      });

      if (response.data.success) {
        toast.success(`Successfully sent $${amount} to @${response.data.recipient || recipientHandle}`);
        onClose();
        setAmount('');
        setMessage('');
        setEmail('');
      } else {
        throw new Error(response.data.error || 'Payment failed');
      }
    } catch (err) {
      toast.error(`Payment failed: ${err.message}`);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] text-white border-white/10">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Send className="w-5 h-5 text-[#00FF9C]" />
            Send Payment
          </DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Input
            placeholder="Recipient's Email or @handle"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            disabled={!!recipientEmail}
            className="bg-white/5 border-white/20"
          />
          <Input
            type="number"
            placeholder="Amount (USD)"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <Textarea
            placeholder="Message (optional)"
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            className="bg-white/5 border-white/20"
          />
          <Select value={paymentMethod} onValueChange={setPaymentMethod}>
            <SelectTrigger className="bg-white/5 border-white/20">
              <SelectValue placeholder="Payment Method" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="stripe">Stripe (Card)</SelectItem>
              <SelectItem value="venmo">Venmo</SelectItem>
              <SelectItem value="bitcoin">Bitcoin</SelectItem>
            </SelectContent>
          </Select>
          <Button onClick={handleSend} disabled={isSending} className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold">
            {isSending ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Send Now'}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}