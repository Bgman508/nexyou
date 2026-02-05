import React, { useState, useCallback } from 'react';
import { loadStripe } from '@stripe/stripe-js';
import { Elements, CardElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { createPaymentIntent } from '@/functions/createPaymentIntent';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Crown, CreditCard, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import { useSafeAsync } from './OptimizedComponent';

const stripePromise = loadStripe(import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_default');

const PaymentForm = ({ handle, amount, onSuccess, onError }) => {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState(null);
  const safeAsync = useSafeAsync();

  const handleSubmit = useCallback(async (event) => {
    event.preventDefault();

    if (!stripe || !elements) {
      toast.error('Stripe is not loaded. Please refresh and try again.');
      return;
    }

    const cardElement = elements.getElement(CardElement);
    if (!cardElement) {
      toast.error('Payment form not loaded properly.');
      return;
    }

    setIsProcessing(true);
    setPaymentStatus(null);

    try {
      // Create payment intent
      const { data: intentData, error: intentError } = await safeAsync(async () => {
        const response = await createPaymentIntent({
          handle,
          amount: amount || 9900 // $99 default for premium handles
        });
        
        if (!response.data?.clientSecret) {
          throw new Error('Failed to create payment intent');
        }
        
        return response.data;
      });

      if (intentError) {
        throw new Error(intentError.message || 'Failed to initialize payment');
      }

      // Confirm payment
      const { data: confirmData, error: confirmError } = await safeAsync(async () => {
        return await stripe.confirmCardPayment(intentData.clientSecret, {
          payment_method: {
            card: cardElement,
            billing_details: {
              name: `Premium Handle: @${handle}`,
            },
          },
        });
      });

      if (confirmError) {
        throw new Error(confirmError.message || 'Payment failed');
      }

      if (confirmData.paymentIntent?.status === 'succeeded') {
        setPaymentStatus('success');
        toast.success('Payment successful! Your premium handle is being activated.');
        setTimeout(() => {
          onSuccess(confirmData.paymentIntent);
        }, 1500);
      } else {
        throw new Error('Payment was not completed successfully');
      }

    } catch (error) {
      console.error('Payment error:', error);
      setPaymentStatus('error');
      const errorMessage = error.message || 'An unexpected error occurred during payment';
      toast.error(errorMessage);
      onError(error);
    } finally {
      setIsProcessing(false);
    }
  }, [stripe, elements, handle, amount, onSuccess, onError, safeAsync]);

  if (paymentStatus === 'success') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-white mb-2">Payment Successful!</h3>
        <p className="text-gray-400">Your premium handle is being activated...</p>
      </motion.div>
    );
  }

  if (paymentStatus === 'error') {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        className="text-center py-8"
      >
        <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-white mb-2">Payment Failed</h3>
        <p className="text-gray-400 mb-4">Please check your card details and try again.</p>
        <Button 
          onClick={() => setPaymentStatus(null)} 
          variant="outline"
        >
          Try Again
        </Button>
      </motion.div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <Card className="bg-white/5 border-white/10">
        <CardContent className="p-4">
          <div className="flex items-center gap-2 mb-4">
            <CreditCard className="w-5 h-5 text-gray-400" />
            <span className="text-white font-medium">Card Details</span>
          </div>
          <div className="bg-white/10 rounded-lg p-4">
            <CardElement
              options={{
                style: {
                  base: {
                    fontSize: '16px',
                    color: '#ffffff',
                    '::placeholder': {
                      color: '#9ca3af',
                    },
                  },
                  invalid: {
                    color: '#ef4444',
                  },
                },
              }}
            />
          </div>
        </CardContent>
      </Card>

      <div className="flex gap-3">
        <Button 
          type="button" 
          variant="outline" 
          onClick={() => onError(new Error('Payment cancelled'))}
          className="flex-1"
          disabled={isProcessing}
        >
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={!stripe || isProcessing}
          className="flex-1 bg-gradient-to-r from-[#FFD700] to-[#FFA500] text-black font-bold"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              Processing...
            </>
          ) : (
            <>
              <Crown className="w-4 h-4 mr-2" />
              Pay ${((amount || 9900) / 100).toFixed(2)}
            </>
          )}
        </Button>
      </div>
    </form>
  );
};

const PaymentModal = ({ isOpen, onClose, handle, onSuccess }) => {
  const handleSuccess = useCallback((paymentIntent) => {
    onSuccess(paymentIntent);
    onClose();
  }, [onSuccess, onClose]);

  const handleError = useCallback((error) => {
    console.error('Payment modal error:', error);
    // Don't auto-close on error, let user try again
  }, []);

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="bg-[#1A1A1A] border-white/20 text-white max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-xl">
            <Crown className="w-6 h-6 text-[#FFD700]" />
            Claim Premium Handle
          </DialogTitle>
        </DialogHeader>

        <div className="py-4">
          <div className="text-center mb-6">
            <h3 className="text-2xl font-bold text-[#FFD700]">@{handle}</h3>
            <p className="text-gray-400 text-sm">Premium 3-character handle</p>
          </div>

          <div className="bg-[#FFD700]/10 border border-[#FFD700]/20 rounded-lg p-4 mb-6">
            <h4 className="font-bold text-[#FFD700] mb-2">Premium Benefits:</h4>
            <ul className="text-sm text-gray-300 space-y-1">
              <li>• Exclusive 3-character handle</li>
              <li>• Priority support</li>
              <li>• Enhanced profile features</li>
              <li>• Lifetime ownership</li>
            </ul>
          </div>

          <Elements stripe={stripePromise}>
            <PaymentForm
              handle={handle}
              amount={9900}
              onSuccess={handleSuccess}
              onError={handleError}
            />
          </Elements>
        </div>
      </DialogContent>
    </Dialog>
  );
};

export default PaymentModal;