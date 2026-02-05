import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Shield, CheckCircle, Fingerprint, Loader2 } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function UniversalLoginDemo({ appName, onComplete }) {
  const [step, setStep] = useState('prompt'); // prompt, authenticating, success

  useEffect(() => {
    if (step === 'prompt') {
      // Automatically start authentication after a short delay
      const timer = setTimeout(() => setStep('authenticating'), 1500);
      return () => clearTimeout(timer);
    }
    if (step === 'authenticating') {
      const timer = setTimeout(() => setStep('success'), 3000);
      return () => clearTimeout(timer);
    }
    if (step === 'success') {
      const timer = setTimeout(onComplete, 2000);
      return () => clearTimeout(timer);
    }
  }, [step, onComplete]);

  return (
    <div className="w-full max-w-sm mx-auto bg-gradient-to-br from-[#0F0F0F] to-[#1A1A1A] rounded-3xl p-8 text-white border border-white/10 shadow-2xl">
      <AnimatePresence mode="wait">
        <motion.div
          key={step}
          initial={{ opacity: 0, y: 20, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -20, scale: 0.95 }}
          transition={{ duration: 0.4 }}
          className="text-center"
        >
          {step === 'prompt' && (
            <div className="space-y-6">
              <div className="w-16 h-16 mx-auto bg-gradient-to-br from-[#5A00FF] to-[#C800FF] rounded-2xl flex items-center justify-center">
                <Shield className="w-8 h-8 text-white" />
              </div>
              <div>
                <h2 className="text-xl font-bold">Sign in to {appName}</h2>
                <p className="text-gray-400">with your Nexyou ID</p>
              </div>
              <Button disabled className="w-full bg-white/10 text-white">
                Authenticating...
              </Button>
            </div>
          )}

          {step === 'authenticating' && (
            <div className="space-y-6">
              <motion.div
                animate={{ scale: [1, 1.2, 1] }}
                transition={{ duration: 1.5, repeat: Infinity }}
                className="w-20 h-20 mx-auto rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] flex items-center justify-center"
              >
                <Fingerprint className="w-10 h-10 text-black" />
              </motion.div>
              <div>
                <h2 className="text-xl font-bold">Verifying Your Identity</h2>
                <p className="text-gray-400">Using secure biometrics</p>
              </div>
              <Loader2 className="w-6 h-6 mx-auto animate-spin text-gray-500" />
            </div>
          )}

          {step === 'success' && (
            <div className="space-y-6">
              <motion.div
                initial={{ scale: 0 }}
                animate={{ scale: 1 }}
                transition={{ type: 'spring' }}
                className="w-20 h-20 mx-auto rounded-full bg-green-500 flex items-center justify-center"
              >
                <CheckCircle className="w-10 h-10 text-black" />
              </motion.div>
              <div>
                <h2 className="text-xl font-bold">Authenticated!</h2>
                <p className="text-gray-400">Redirecting you to {appName}...</p>
              </div>
            </div>
          )}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}