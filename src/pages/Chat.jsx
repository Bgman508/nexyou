import React, { useState, useEffect, useRef } from 'react';
import { Conversation } from '@/entities/Conversation';
import { Message } from '@/entities/Message';
import { User } from '@/entities/User';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ArrowLeft, Send, MoreVertical, Phone, Video, Languages } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { createPageUrl } from '@/utils';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

const MessageBubble = React.memo(({ message, isCurrentUser }) => (
  <motion.div
    initial={{ opacity: 0, y: 20 }}
    animate={{ opacity: 1, y: 0 }}
    className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
  >
    <div
      className={`max-w-[80%] px-4 py-2 rounded-2xl ${
        isCurrentUser
          ? 'bg-gradient-to-r from-[#5A00FF] to-[#C800FF] text-white'
          : 'bg-white/10 text-white'
      }`}
    >
      <p className="text-sm leading-relaxed">{message.content}</p>
      <p className={`text-xs mt-1 ${isCurrentUser ? 'text-white/70' : 'text-gray-500'}`}>
        {formatDistanceToNow(new Date(message.created_date), { addSuffix: true })}
      </p>
    </div>
  </motion.div>
));

const TranslationToggle = ({ isEnabled, onToggle }) => (
  <Button 
    variant="ghost" 
    size="icon" 
    className={`${isEnabled ? 'text-blue-400 bg-blue-500/20' : 'text-gray-400'} hover:text-white transition-colors`}
    onClick={onToggle}
    title="Universal Translator"
  >
    <Languages className="w-4 h-4" />
  </Button>
);

const TranslatedMessage = React.memo(({ originalMessage, isCurrentUser }) => {
  const [showOriginal, setShowOriginal] = useState(false);
  const [translatedText, setTranslatedText] = useState('');
  const [detectedLanguage, setDetectedLanguage] = useState('');

  useEffect(() => {
    // Simulate real-time translation
    const simulateTranslation = () => {
      const translations = {
        'Hola, ¿cómo estás?': { translated: 'Hello, how are you?', language: 'Spanish' },
        'Bonjour, comment allez-vous?': { translated: 'Hello, how are you?', language: 'French' },
        'こんにちは、元気ですか？': { translated: 'Hello, how are you?', language: 'Japanese' },
        'Guten Tag, wie geht es Ihnen?': { translated: 'Hello, how are you?', language: 'German' },
        'Привет, как дела?': { translated: 'Hello, how are you?', language: 'Russian' },
        // Add more simulated translations here
      };
      
      const result = translations[originalMessage.content];
      if (result) {
        setTranslatedText(result.translated);
        setDetectedLanguage(result.language);
      } else {
        // If not a predefined translation, assume English or keep original
        setTranslatedText(originalMessage.content);
        setDetectedLanguage('English'); // Or try to detect based on content if more sophisticated
      }
    };

    const timer = setTimeout(simulateTranslation, 300); // Simulate network delay for translation
    return () => clearTimeout(timer);
  }, [originalMessage.content]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className={`flex ${isCurrentUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      <div className={`max-w-[80%] rounded-2xl ${
        isCurrentUser
          ? 'bg-gradient-to-r from-[#5A00FF] to-[#C800FF] text-white'
          : 'bg-white/10 text-white'
      }`}>
        <div className="px-4 py-2">
          <p className="text-sm leading-relaxed">
            {showOriginal ? originalMessage.content : translatedText}
          </p>
          {detectedLanguage !== 'English' && originalMessage.content !== translatedText && (
            <button
              onClick={() => setShowOriginal(!showOriginal)}
              className={`text-xs mt-1 underline ${
                isCurrentUser ? 'text-white/70 hover:text-white' : 'text-gray-400 hover:text-gray-300'
              }`}
            >
              {showOriginal ? 'Show translation' : `Show original (${detectedLanguage})`}
            </button>
          )}
        </div>
        <div className={`px-4 py-1 text-xs ${isCurrentUser ? 'text-white/70' : 'text-gray-500'} border-t ${isCurrentUser ? 'border-white/20' : 'border-white/10'}`}>
          <div className="flex items-center justify-between">
            <span>{formatDistanceToNow(new Date(originalMessage.created_date), { addSuffix: true })}</span>
            {detectedLanguage !== 'English' && originalMessage.content !== translatedText && (
              <div className="flex items-center gap-1">
                <Languages className="w-3 h-3" />
                <span>Auto-translated</span>
              </div>
            )}
          </div>
        </div>
      </div>
    </motion.div>
  );
});

export default function Chat() {
  const [conversation, setConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUser, setCurrentUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [isTranslatorEnabled, setIsTranslatorEnabled] = useState(false);
  const messagesEndRef = useRef(null);
  const navigate = useNavigate();

  const urlParams = new URLSearchParams(window.location.search);
  const conversationId = urlParams.get('id');

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    const fetchData = async () => {
      if (!conversationId) {
        navigate(createPageUrl('Inbox'));
        return;
      }

      try {
        const user = await User.me();
        setCurrentUser(user);

        const convos = await Conversation.filter({ id: { '$eq': conversationId } });
        if (convos.length === 0) {
          toast.error('Conversation not found');
          navigate(createPageUrl('Inbox'));
          return;
        }

        const convo = convos[0];
        if (!convo.participant_emails.includes(user.email)) {
          toast.error('You are not a participant in this conversation');
          navigate(createPageUrl('Inbox'));
          return;
        }

        setConversation(convo);

        const conversationMessages = await Message.filter({
          conversation_id: { '$eq': conversationId }
        }, 'created_date');

        setMessages(conversationMessages);

        // Mark as read by clearing unread_by
        if (convo.unread_by === user.email) {
          await Conversation.update(conversationId, { unread_by: null });
        }

      } catch (error) {
        console.error('Error fetching chat data:', error);
        toast.error('Failed to load conversation');
        navigate(createPageUrl('Inbox'));
      } finally {
        setIsLoading(false);
      }
    };

    fetchData();
  }, [conversationId, navigate]);

  const sendMessage = async (e) => {
    e.preventDefault();
    if (!newMessage.trim() || !currentUser || !conversation || isSending) return;

    setIsSending(true);
    const messageContent = newMessage.trim();
    setNewMessage(''); // Clear input immediately

    try {
      const message = await Message.create({
        conversation_id: conversationId,
        sender_email: currentUser.email,
        content: messageContent
      });

      setMessages(prev => [...prev, message]);

      // Update conversation with last message info
      const otherParticipantEmail = conversation.participant_emails.find(
        email => email !== currentUser.email
      );

      await Conversation.update(conversationId, {
        last_message_content: messageContent.substring(0, 100),
        last_message_timestamp: new Date().toISOString(),
        unread_by: otherParticipantEmail
      });

    } catch (error) {
      console.error('Error sending message:', error);
      toast.error('Failed to send message');
      setNewMessage(messageContent); // Restore message on error
    } finally {
      setIsSending(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] flex items-center justify-center">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
          className="w-8 h-8 border-4 border-[#00FF9C] border-t-transparent rounded-full"
        />
      </div>
    );
  }

  if (!conversation || !currentUser) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] flex items-center justify-center">
        <p className="text-white">Conversation not found</p>
      </div>
    );
  }

  const otherParticipantIndex = conversation.participant_emails.findIndex(
    email => email !== currentUser.email
  );
  const otherParticipantHandle = conversation.participant_handles[otherParticipantIndex];
  const otherParticipantAvatar = conversation.participant_avatars?.[otherParticipantIndex];

  return (
    <div className="min-h-screen bg-gradient-to-br from-[#0A0A0A] via-[#0F0F0F] to-[#1A1A1A] text-white flex flex-col">
      {/* Chat Header */}
      <div className="bg-black/20 backdrop-blur-sm border-b border-white/10 p-4">
        <div className="flex items-center justify-between max-w-md mx-auto">
          <div className="flex items-center gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => navigate(createPageUrl('Inbox'))}
              className="text-gray-400 hover:text-white"
            >
              <ArrowLeft className="w-5 h-5" />
            </Button>
            
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center font-bold">
                {otherParticipantAvatar ? (
                  <img 
                    src={otherParticipantAvatar} 
                    alt={otherParticipantHandle}
                    className="w-full h-full rounded-full object-cover"
                  />
                ) : (
                  <span>{otherParticipantHandle.substring(0, 2).toUpperCase()}</span>
                )}
              </div>
              <div>
                <h1 className="font-bold">@{otherParticipantHandle}</h1>
                <div className="flex items-center gap-2 text-xs text-gray-500">
                  <span>Online</span>
                  {isTranslatorEnabled && (
                    <>
                      <span>•</span>
                      <div className="flex items-center gap-1 text-blue-400">
                        <Languages className="w-3 h-3" />
                        <span>Translator On</span>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          </div>

          <div className="flex gap-2">
            <TranslationToggle 
              isEnabled={isTranslatorEnabled} 
              onToggle={() => setIsTranslatorEnabled(!isTranslatorEnabled)} 
            />
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
              <Phone className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
              <Video className="w-4 h-4" />
            </Button>
            <Button variant="ghost" size="icon" className="text-gray-400 hover:text-white">
              <MoreVertical className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </div>

      {/* Translation Status */}
      {isTranslatorEnabled && (
        <motion.div
          initial={{ opacity: 0, y: -10 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-gradient-to-r from-blue-600/20 to-purple-600/20 border-b border-blue-500/30 p-3"
        >
          <div className="max-w-md mx-auto text-center">
            <div className="flex items-center justify-center gap-2 text-blue-400 text-sm">
              <Languages className="w-4 h-4" />
              <span className="font-medium">Universal Translator Active</span>
            </div>
            <p className="text-xs text-blue-300 mt-1">
              Messages are automatically translated in real-time. Tap any message to see the original.
            </p>
          </div>
        </motion.div>
      )}

      {/* Messages */}
      <div className="flex-1 overflow-y-auto p-4 max-w-md mx-auto w-full">
        <AnimatePresence>
          {messages.length === 0 ? (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="text-center py-20"
            >
              <div className="w-16 h-16 rounded-full bg-gradient-to-br from-[#5A00FF] to-[#C800FF] flex items-center justify-center mx-auto mb-4">
                <span className="text-2xl font-bold">
                  {otherParticipantHandle.substring(0, 2).toUpperCase()}
                </span>
              </div>
              <h3 className="text-xl font-bold mb-2">Start a conversation</h3>
              <p className="text-gray-400">Say hello to @{otherParticipantHandle}</p>
              {isTranslatorEnabled && (
                <p className="text-blue-400 text-sm mt-2">✨ Messages will be auto-translated</p>
              )}
            </motion.div>
          ) : (
            messages.map((message) => (
              isTranslatorEnabled ? (
                <TranslatedMessage
                  key={message.id}
                  originalMessage={message}
                  isCurrentUser={message.sender_email === currentUser.email}
                />
              ) : (
                <MessageBubble
                  key={message.id}
                  message={message}
                  isCurrentUser={message.sender_email === currentUser.email}
                />
              )
            ))
          )}
        </AnimatePresence>
        <div ref={messagesEndRef} />
      </div>

      {/* Message Input */}
      <div className="bg-black/20 backdrop-blur-sm border-t border-white/10 p-4">
        <form onSubmit={sendMessage} className="max-w-md mx-auto">
          <div className="flex gap-3">
            <Input
              value={newMessage}
              onChange={(e) => setNewMessage(e.target.value)}
              placeholder={`Message @${otherParticipantHandle}...`}
              className="flex-1 bg-white/5 border-white/20 rounded-full px-4 py-3"
              disabled={isSending}
            />
            <Button
              type="submit"
              disabled={!newMessage.trim() || isSending}
              className="bg-gradient-to-r from-[#5A00FF] to-[#C800FF] hover:shadow-lg hover:shadow-[#5A00FF]/30 rounded-full px-6"
            >
              <Send className="w-4 h-4" />
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}