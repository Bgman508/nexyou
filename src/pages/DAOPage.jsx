import React, { useState, useEffect, useCallback } from 'react';
import { DAO } from '@/entities/DAO';
import { DAOProposal } from '@/entities/DAOProposal';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { 
  Users, Check, X
} from 'lucide-react';
import { motion } from 'framer-motion';
import { toast } from 'sonner';
import LoadingSpinner from '../components/LoadingSpinner';
import ErrorBoundary from '../components/ErrorBoundary';

const DAOCard = ({ dao, onSelect }) => (
  <Card 
    className="bg-gradient-to-br from-[#1A1A1A] to-[#2A2A2A] border-white/10 hover:border-[#00FF9C]/50 transition-all cursor-pointer"
    onClick={() => onSelect(dao)}
  >
    <CardHeader>
      <div className="flex items-center gap-4">
        <img src={dao.logo_url} alt={`${dao.name} logo`} className="w-12 h-12 rounded-lg bg-white/10 p-1" />
        <div>
          <CardTitle className="text-white text-xl">{dao.name}</CardTitle>
          <p className="text-sm text-gray-400">{dao.members.length} members</p>
        </div>
      </div>
    </CardHeader>
    <CardContent>
      <p className="text-sm text-gray-400 mb-4 h-10 overflow-hidden">{dao.description}</p>
      <div className="flex items-center justify-between text-sm">
        <span className="text-gray-400">Treasury</span>
        <span className="font-bold text-white">${dao.treasury_mock.toLocaleString()}</span>
      </div>
    </CardContent>
  </Card>
);

const ProposalCard = ({ proposal, onVote }) => {
  const totalVotes = proposal.votes.length;
  const forVotes = proposal.votes.filter(v => v.choice === 'for').length;
  const againstVotes = proposal.votes.filter(v => v.choice === 'against').length;
  const forPercentage = totalVotes > 0 ? (forVotes / totalVotes) * 100 : 0;

  return (
    <Card className="bg-white/5 border-white/10">
      <CardHeader>
        <div className="flex justify-between items-start">
          <CardTitle className="text-white text-lg">{proposal.title}</CardTitle>
          <Badge className="bg-blue-500/20 text-blue-400">{proposal.status}</Badge>
        </div>
        <p className="text-xs text-gray-500">Proposed by {proposal.proposer_email}</p>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-gray-400 mb-4">{proposal.description}</p>
        <div className="mb-4">
          <Progress value={forPercentage} className="h-2 [&>*]:bg-gradient-to-r [&>*]:from-[#00FF9C] [&>*]:to-blue-500" />
          <div className="flex justify-between text-xs mt-1 text-gray-400">
            <span>{forVotes} For</span>
            <span>{againstVotes} Against</span>
          </div>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => onVote(proposal.id, 'for')} size="sm" className="bg-green-600 hover:bg-green-700 flex-1">
            <Check className="w-4 h-4 mr-2" /> For
          </Button>
          <Button onClick={() => onVote(proposal.id, 'against')} size="sm" className="bg-red-600 hover:bg-red-700 flex-1">
            <X className="w-4 h-4 mr-2" /> Against
          </Button>
        </div>
      </CardContent>
    </Card>
  );
};

export default function DAOPage() {
  const [daos, setDaos] = useState([]);
  const [selectedDao, setSelectedDao] = useState(null);
  const [proposals, setProposals] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const fetchDaos = useCallback(async () => {
    setIsLoading(true);
    try {
      const daoList = await DAO.list();
      setDaos(daoList);
    } catch (err) {
      toast.error('Failed to load DAOs.');
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchDaos();
  }, [fetchDaos]);

  const fetchProposals = useCallback(async (daoId) => {
    try {
      const proposalList = await DAOProposal.filter({ dao_id: { '$eq': daoId } });
      setProposals(proposalList);
    } catch (err) {
      toast.error('Failed to load proposals.');
    }
  }, []);

  const handleSelectDao = (dao) => {
    setSelectedDao(dao);
    fetchProposals(dao.id);
  };
  
  const handleVote = async (proposalId, choice) => {
     try {
       const user = await User.me();
       const proposal = proposals.find(p => p.id === proposalId);
       
       // Prevent double-voting
       if (proposal.votes.some(v => v.voter_email === user.email)) {
         toast.warning("You have already voted on this proposal.");
         return;
       }

       const newVote = { voter_email: user.email, choice, voting_power: 1 };
       const updatedVotes = [...proposal.votes, newVote];
       
       await DAOProposal.update(proposalId, { votes: updatedVotes });
       toast.success(`You voted '${choice}' successfully.`);
       fetchProposals(selectedDao.id);
     } catch (err) {
       toast.error('Failed to cast vote.');
     }
  };

  if (isLoading) {
    return <LoadingSpinner centered text="Loading DAOs..." />;
  }

  if (selectedDao) {
    return (
      <div className="p-6 max-w-4xl mx-auto space-y-8">
        <Button onClick={() => setSelectedDao(null)} variant="outline">
          &larr; Back to All DAOs
        </Button>
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <div className="flex items-center gap-4 mb-4">
            <img src={selectedDao.logo_url} alt="" className="w-20 h-20 rounded-lg bg-white/10 p-2" />
            <div>
              <h1 className="text-3xl font-black text-white">{selectedDao.name}</h1>
              <p className="text-gray-400">{selectedDao.description}</p>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <Card className="bg-white/5 border-white/10 text-center">
              <CardContent className="p-4">
                <p className="text-3xl font-bold text-white">{selectedDao.members.length}</p>
                <p className="text-sm text-gray-400">Members</p>
              </CardContent>
            </Card>
            <Card className="bg-white/5 border-white/10 text-center">
              <CardContent className="p-4">
                <p className="text-3xl font-bold text-white">${selectedDao.treasury_mock.toLocaleString()}</p>
                <p className="text-sm text-gray-400">Treasury</p>
              </CardContent>
            </Card>
          </div>
        </motion.div>
        
        <section>
          <h2 className="text-xl font-bold text-white mb-4">Active Proposals</h2>
          <div className="space-y-4">
            {proposals.map(p => <ProposalCard key={p.id} proposal={p} onVote={handleVote} />)}
            {proposals.length === 0 && <p className="text-gray-500 text-center py-8">No active proposals.</p>}
          </div>
        </section>
      </div>
    )
  }

  return (
    <ErrorBoundary>
      <div className="p-6 max-w-5xl mx-auto space-y-8">
        <motion.div initial={{ opacity: 0, y: -20 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-3xl font-black text-white flex items-center gap-3">
            <Users className="text-[#00FF9C]" />
            DAO Governance
          </h1>
          <p className="text-gray-400 mt-2">Participate in the future of Nexyou and its communities.</p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {daos.map(dao => (
            <DAOCard key={dao.id} dao={dao} onSelect={handleSelectDao} />
          ))}
        </div>
      </div>
    </ErrorBoundary>
  );
}