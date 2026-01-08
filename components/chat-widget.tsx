'use client';

import { useState, useEffect, useRef } from 'react';
import { MessageCircle, X, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';
import { format } from 'date-fns';

interface Message {
  id: string;
  user_id: string;
  text: string;
  created_at: string;
  user_email?: string;
}

export function ChatWidget() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const [canChat, setCanChat] = useState(true);
  const [teamId, setTeamId] = useState<string | null>(null);
  const [userId, setUserId] = useState<string | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const initChat = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        const { data: userData } = await supabase
          .from('users')
          .select('id, team_id, chat_permission')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (!userData) return;

        setUserId(userData.id);
        setTeamId(userData.team_id);
        setCanChat(userData.chat_permission);

        if (userData.team_id) {
          loadMessages(userData.team_id);
          subscribeToMessages(userData.team_id);
        }
      } catch (error) {
        console.error('Failed to initialize chat:', error);
      }
    };

    initChat();
  }, []);

  const loadMessages = async (teamIdParam: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select(`
          id,
          user_id,
          text,
          created_at,
          users (email)
        `)
        .eq('team_id', teamIdParam)
        .order('created_at', { ascending: true })
        .limit(100);

      if (error) throw error;

      const formattedMessages = data.map((msg: any) => ({
        id: msg.id,
        user_id: msg.user_id,
        text: msg.text,
        created_at: msg.created_at,
        user_email: msg.users?.email || 'Unknown',
      }));

      setMessages(formattedMessages);
      scrollToBottom();
    } catch (error) {
      console.error('Failed to load messages:', error);
      toast.error('Failed to load messages', {
        position: 'top-center',
      });
    }
  };

  const subscribeToMessages = (teamIdParam: string) => {
    const channel = supabase
      .channel(`team-chat-${teamIdParam}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `team_id=eq.${teamIdParam}`,
        },
        async (payload) => {
          const { data: userData } = await supabase
            .from('users')
            .select('email')
            .eq('id', payload.new.user_id)
            .maybeSingle();

          const newMsg = {
            id: payload.new.id,
            user_id: payload.new.user_id,
            text: payload.new.text,
            created_at: payload.new.created_at,
            user_email: userData?.email || 'Unknown',
          };

          setMessages((prev) => [...prev, newMsg]);
          scrollToBottom();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const scrollToBottom = () => {
    setTimeout(() => {
      if (scrollRef.current) {
        scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
      }
    }, 100);
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !teamId || !userId) return;

    if (!canChat) {
      toast.error('Chat disabled by CEO', {
        position: 'top-center',
      });
      return;
    }

    setLoading(true);

    try {
      const { error } = await supabase
        .from('messages')
        .insert({
          team_id: teamId,
          user_id: userId,
          text: newMessage.trim(),
        });

      if (error) throw error;

      setNewMessage('');
    } catch (error: any) {
      console.error('Failed to send message:', error);
      toast.error(error.message || 'Failed to send message', {
        position: 'top-center',
      });
    } finally {
      setLoading(false);
    }
  };

  if (!teamId) return null;

  return (
    <>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className={`fixed bottom-6 right-6 w-[50px] h-[50px] rounded-full bg-[#2c12f3] text-white flex items-center justify-center shadow-lg hover:scale-110 transition-transform duration-300 z-50 ${
          isOpen ? 'scale-0' : 'scale-100'
        }`}
        aria-label="Open chat"
      >
        <MessageCircle className="w-6 h-6" />
      </button>

      <div
        className={`fixed bottom-6 right-6 w-[400px] h-[500px] bg-white rounded-lg shadow-2xl flex flex-col overflow-hidden transition-all duration-300 z-50 ${
          isOpen ? 'scale-100 opacity-100' : 'scale-0 opacity-0'
        }`}
        style={{ transformOrigin: 'bottom right' }}
      >
        <div className="bg-[#2c12f3] text-white p-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <MessageCircle className="w-5 h-5" />
            <h3 className="font-semibold">Team Chat</h3>
          </div>
          <button
            onClick={() => setIsOpen(false)}
            className="hover:bg-white/20 p-1 rounded transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <ScrollArea
          className="flex-1 p-4 bg-gray-50"
          ref={scrollRef as any}
        >
          <div className="space-y-4">
            {messages.length === 0 ? (
              <div className="text-center text-gray-400 mt-8">
                <p>No messages yet</p>
                <p className="text-sm">Start the conversation!</p>
              </div>
            ) : (
              messages.map((message) => {
                const isOwn = message.user_id === userId;
                return (
                  <div
                    key={message.id}
                    className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'}`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="text-xs text-gray-500">
                        {message.user_email?.split('@')[0]}
                      </span>
                      <span className="text-xs text-gray-400">
                        {format(new Date(message.created_at), 'HH:mm')}
                      </span>
                    </div>
                    <div
                      className={`max-w-[70%] px-4 py-2 rounded-lg ${
                        isOwn
                          ? 'bg-[#2c12f3] text-white'
                          : 'bg-white text-gray-900 border border-gray-200'
                      }`}
                    >
                      <p className="text-sm break-words">{message.text}</p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </ScrollArea>

        <form onSubmit={handleSendMessage} className="p-4 bg-white border-t">
          {!canChat ? (
            <div className="text-center text-sm text-gray-500 py-2">
              Chat disabled by CEO
            </div>
          ) : (
            <div className="flex gap-2">
              <Input
                value={newMessage}
                onChange={(e) => setNewMessage(e.target.value)}
                placeholder="Type a message..."
                className="flex-1"
                disabled={loading}
              />
              <Button
                type="submit"
                disabled={loading || !newMessage.trim()}
                className="bg-[#2c12f3] hover:bg-[#2c12f3]/90"
              >
                <Send className="w-4 h-4" />
              </Button>
            </div>
          )}
        </form>
      </div>
    </>
  );
}
