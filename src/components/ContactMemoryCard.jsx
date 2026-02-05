import React, { useState, useEffect, useCallback } from 'react';
import { ContactMemory } from '@/entities/ContactMemory';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { 
  X, Brain, Plus, Copy, Clock, Hash
} from 'lucide-react';
import { toast } from 'sonner';
import { generateMemoryInsights } from '@/functions/generateMemoryInsights';
import { formatDistanceToNow } from 'date-fns';

const AILoadingState = () => (
    <div className="flex items-center gap-2 p-3 bg-purple-500/10 rounded-lg border border-purple-500/20">
        <Brain className="w-5 h-5 text-purple-400 animate-pulse" />
        <p className="text-sm text-purple-300">Nexyou AI is analyzing this connection...</p>
    </div>
);

export default function ContactMemoryCard({ connection, currentUser, onClose }) {
  const [memory, setMemory] = useState(null);
  const [newNote, setNewNote] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isGeneratingInsights, setIsGeneratingInsights] = useState(false);

  const contactEmail = connection.initiator_email === currentUser.email ? connection.target_email : connection.initiator_email;
  const contactHandle = connection.initiator_email === currentUser.email ? connection.target_handle : connection.initiator_handle;

  const fetchMemory = useCallback(async (shouldGenerateInsights = false) => {
    if (!shouldGenerateInsights) setIsLoading(true);
    try {
      const memories = await ContactMemory.filter({
        user_email: { '$eq': currentUser.email },
        contact_email: { '$eq': contactEmail }
      });

      let currentMemory;
      if (memories.length > 0) {
        currentMemory = memories[0];
        setMemory(currentMemory);
      } else {
        currentMemory = await ContactMemory.create({
            user_email: currentUser.email,
            contact_email: contactEmail,
            contact_handle: contactHandle,
            memory_data: {
                meeting_location: connection.location?.city,
                meeting_date: connection.created_date,
                context: connection.metadata?.event_name ? `Met at ${connection.metadata.event_name}` : `Met via ${connection.connection_type}`,
            },
            interaction_history: [],
            ai_insights: {}
        });
        setMemory(currentMemory);
      }
      
      const insightsExist = currentMemory.ai_insights && currentMemory.ai_insights.summary;
      if (shouldGenerateInsights || !insightsExist) {
        setIsGeneratingInsights(true);
        const { data } = await generateMemoryInsights({ memory_id: currentMemory.id });
        if (data.success) {
          setMemory(data.memory);
          toast.success("AI insights generated for this contact!");
        } else {
          throw new Error("Failed to generate insights");
        }
      }
    } catch (error) {
      toast.error('Failed to load or enhance contact memory');
    } finally {
      setIsLoading(false);
      setIsGeneratingInsights(false);
    }
  }, [currentUser, contactEmail, contactHandle, connection]);

  useEffect(() => {
    fetchMemory();
  }, [fetchMemory]);

  const handleAddNote = async () => {
    if (!newNote.trim() || !memory) return;
    try {
        const updatedHistory = [...(memory.interaction_history || []), {
            date: new Date().toISOString(),
            type: 'manual_note',
            details: newNote.trim()
        }];
        
        await ContactMemory.update(memory.id, { interaction_history: updatedHistory });
        setNewNote('');
        fetchMemory(true); // Refresh data and regenerate insights
        toast.success("Note added! AI is re-analyzing.");
    } catch (error) {
        toast.error("Failed to add note.");
    }
  };
  
  if (isLoading) return <Card className="bg-[#1A1A1A]"><CardContent className="p-4 text-center">Loading Memory...</CardContent></Card>;

  return (
    <Card className="bg-[#1A1A1A] border-white/10 h-full flex flex-col">
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-white">Memory Vault</CardTitle>
        <Button size="icon" variant="ghost" onClick={onClose}><X className="w-4 h-4"/></Button>
      </CardHeader>
      <CardContent className="flex-1 flex flex-col gap-4 overflow-y-auto">
        <div className="text-center">
            <h3 className="text-lg font-bold text-white">@{contactHandle}</h3>
            {memory?.ai_insights?.summary ? (
                <p className="text-sm text-gray-400 italic">"{memory.ai_insights.summary}"</p>
            ) : (
                <p className="text-sm text-gray-400">{memory?.memory_data?.context}</p>
            )}
        </div>
        
        {isGeneratingInsights && <AILoadingState />}
        
        {/* AI Insights */}
        {memory?.ai_insights && (
          <div className="space-y-4">
             {/* Smart Tags */}
            {memory.ai_insights.smart_tags?.length > 0 && (
                <div>
                    <h4 className="font-semibold text-gray-300 text-sm mb-2">Smart Tags</h4>
                    <div className="flex flex-wrap gap-2">
                        {memory.ai_insights.smart_tags.map(tag => (
                            <Badge key={tag} variant="secondary" className="bg-purple-500/20 text-purple-300">
                                <Hash className="w-3 h-3 mr-1"/>{tag}
                            </Badge>
                        ))}
                    </div>
                </div>
            )}
            
            {/* Follow-Up Suggestions */}
            {memory.ai_insights.follow_up_suggestions?.length > 0 && (
                 <div>
                    <h4 className="font-semibold text-gray-300 text-sm mb-2">Follow-Up AI</h4>
                    {memory.ai_insights.follow_up_suggestions.map((sugg, i) => (
                        <div key={i} className="p-3 bg-blue-500/10 rounded-lg border border-blue-500/20">
                           <p className="text-sm text-blue-300 font-medium flex items-center gap-2">
                               <Clock className="w-4 h-4" />
                               {sugg.suggestion_text} ({formatDistanceToNow(new Date(sugg.send_at), { addSuffix: true })})
                           </p>
                           <div className="mt-2 p-2 bg-black/20 rounded-md text-sm text-gray-300 italic flex justify-between items-start">
                               "{sugg.draft_message}"
                               <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => {
                                   navigator.clipboard.writeText(sugg.draft_message);
                                   toast.success("Message copied!");
                               }}>
                                   <Copy className="w-3 h-3" />
                               </Button>
                           </div>
                        </div>
                    ))}
                </div>
            )}
          </div>
        )}

        {/* Interaction History */}
        <div className="space-y-3">
            <h4 className="font-semibold text-gray-300">History</h4>
            {memory?.interaction_history?.length > 0 ? (
                memory.interaction_history.map((item, index) => (
                    <div key={index} className="p-2 bg-white/5 rounded-lg text-sm">
                        <p className="text-white">{item.details}</p>
                        <p className="text-xs text-gray-500">{new Date(item.date).toLocaleString()}</p>
                    </div>
                ))
            ) : <p className="text-sm text-gray-500 text-center">No notes yet.</p>}
        </div>

        {/* Add Note */}
        <div className="mt-auto space-y-2 pt-4 border-t border-white/10">
            <Textarea 
                value={newNote}
                onChange={e => setNewNote(e.target.value)}
                placeholder="Add a note or memory..."
                className="bg-white/5 border-white/20"
            />
            <Button onClick={handleAddNote} className="w-full bg-[#00FF9C] text-black">
                <Plus className="w-4 h-4 mr-2" /> Add to Vault
            </Button>
        </div>
      </CardContent>
    </Card>
  );
}