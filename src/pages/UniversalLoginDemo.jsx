import React, { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Key, ShieldCheck, User as UserIcon } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

export default function UniversalLoginDemo() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  const handleLogin = () => {
    setIsLoading(true);
    setTimeout(() => {
      setIsLoading(false);
      setIsLoggedIn(true);
    }, 1500);
  };

  const handleLogout = () => {
    setIsLoggedIn(false);
  };

  return (
    <div className="p-6 min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-800 via-gray-900 to-black">
      <Card className="max-w-md w-full bg-gradient-to-br from-[#1A1A1A]/80 to-[#2A2A2A]/80 border-white/10 text-white backdrop-blur-xl">
        <CardHeader>
          <CardTitle className="text-center text-2xl font-bold">
            <span className="text-transparent bg-gradient-to-r from-blue-400 to-cyan-300 bg-clip-text">
              Welcome to "The Sample App"
            </span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <AnimatePresence mode="wait">
            {!isLoggedIn ? (
              <motion.div
                key="login"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center space-y-6"
              >
                <p className="text-gray-400">A demo third-party application.</p>
                <Button 
                  onClick={handleLogin} 
                  disabled={isLoading}
                  className="w-full bg-gradient-to-r from-[#00FF9C] to-[#5A00FF] text-black font-bold h-12 text-lg"
                >
                  {isLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                      className="w-5 h-5 border-2 border-black border-t-transparent rounded-full"
                    />
                  ) : (
                    <>
                      <Key className="w-5 h-5 mr-2" />
                      Sign in with Nexyou
                    </>
                  )}
                </Button>
                <p className="text-xs text-gray-500 flex items-center justify-center gap-2">
                  <ShieldCheck className="w-3 h-3 text-green-500" />
                  Secure and private login
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="loggedin"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                className="text-center space-y-6"
              >
                <div className="w-20 h-20 rounded-full bg-gradient-to-br from-[#00FF9C] to-[#5A00FF] mx-auto flex items-center justify-center">
                  <UserIcon className="w-10 h-10 text-black" />
                </div>
                <h3 className="text-xl font-bold">Login Successful!</h3>
                <p className="text-gray-300">
                  Welcome, <span className="font-bold text-white">@demo_user</span>.
                </p>
                <p className="text-sm text-gray-400">
                  You have successfully logged into "The Sample App" using your Nexyou ID. No password was required.
                </p>
                <Button onClick={handleLogout} variant="outline" className="w-full">
                  Log Out
                </Button>
              </motion.div>
            )}
          </AnimatePresence>
        </CardContent>
      </Card>
    </div>
  );
}