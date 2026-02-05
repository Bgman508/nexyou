
import React, { useState, useEffect, useCallback } from 'react';
import { UserNFT } from '@/entities/UserNFT';
import { User } from '@/entities/User';
import { Card, CardContent } from '@/components/ui/card';
import { Layers } from 'lucide-react';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

const NFTCard = ({ nft }) => (
  <Card className="bg-white/5 border-white/10 overflow-hidden group">
    <div className="aspect-square bg-black overflow-hidden">
      <img src={nft.image_url} alt={nft.nft_name} className="w-full h-full object-cover group-hover:scale-110 transition-transform duration-300" />
    </div>
    <CardContent className="p-4">
      <p className="font-bold text-white truncate">{nft.nft_name}</p>
      <p className="text-sm text-gray-400 truncate">{nft.collection_name}</p>
    </CardContent>
  </Card>
);

export default function Collectibles() {
  const [nfts, setNfts] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchNFTs = useCallback(async () => {
    setIsLoading(true);
    try {
      const user = await User.me();
      const userNfts = await UserNFT.filter({ owner_email: { '$eq': user.email } });
      setNfts(userNfts);
    } catch (err) {
      toast.error("Failed to load collectibles.");
    }
    setIsLoading(false);
  }, []);

  useEffect(() => {
    fetchNFTs();
  }, [fetchNFTs]);
  
  if (isLoading) {
    return <LoadingSpinner centered text="Loading Collectibles..." />;
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-4xl mx-auto space-y-6 text-white">
        <h1 className="text-3xl font-black text-center flex items-center justify-center gap-3"><Layers /> My Collectibles</h1>
        {nfts.length === 0 ? (
          <p className="text-center text-gray-500 py-10">You don't own any collectibles yet.</p>
        ) : (
          <motion.div 
            className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
            initial="hidden"
            animate="visible"
            variants={{
              visible: { transition: { staggerChildren: 0.1 } }
            }}
          >
            {nfts.map(nft => (
              <motion.div key={nft.id} variants={{ hidden: { opacity: 0, y: 20 }, visible: { opacity: 1, y: 0 } }}>
                <NFTCard nft={nft} />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </ErrorBoundary>
  );
}
