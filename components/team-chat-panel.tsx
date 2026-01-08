'use client';

import { useState, useEffect, useRef } from 'react';
import { MessageCircle, Send, X, ChevronRight, Smile, MoreVertical } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

interface Message {
  id: string;
  user_id: string;
  message: string;
  created_at: string;
  users: {
    email: string;
  };
}

interface TypingUser {
  user_id: string;
  email: string;
}

export function TeamChatPanel() {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [newMessage, setNewMessage] = useState('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [currentUserEmail, setCurrentUserEmail] = useState('');
  const [teamId, setTeamId] = useState<string | null>(null);
  const [typingUsers, setTypingUsers] = useState<TypingUser[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const typingTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    const initialize = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        setCurrentUserEmail(user.email || '');

        const { data: userData } = await supabase
          .from('users')
          .select('id, team_id')
          .eq('auth_id', user.id)
          .maybeSingle();

        if (userData) {
          setCurrentUserId(userData.id);
          setTeamId(userData.team_id);
          loadMessages(userData.team_id);
        }
      } catch (error) {
        console.error('Failed to initialize chat:', error);
      }
    };

    initialize();
  }, []);

  useEffect(() => {
    if (!teamId) return;

    const messagesChannel = supabase
      .channel('team-messages')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'messages',
          filter: `team_id=eq.${teamId}`,
        },
        (payload) => {
          const newMsg = payload.new as any;
          if (newMsg.user_id !== currentUserId) {
            setMessages((prev) => [...prev, newMsg]);
            if (!isOpen) {
              setUnreadCount((prev) => prev + 1);
            }
          }
        }
      )
      .subscribe();

    const typingChannel = supabase
      .channel('typing-indicators')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'typing_indicators',
          filter: `team_id=eq.${teamId}`,
        },
        () => {
          loadTypingUsers();
        }
      )
      .subscribe();

    return () => {
      messagesChannel.unsubscribe();
      typingChannel.unsubscribe();
    };
  }, [teamId, currentUserId, isOpen]);

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  useEffect(() => {
    if (isOpen) {
      setUnreadCount(0);
    }
  }, [isOpen]);

  const loadMessages = async (teamId: string) => {
    try {
      const { data, error } = await supabase
        .from('messages')
        .select('*, users(email)')
        .eq('team_id', teamId)
        .is('deleted_at', null)
        .order('created_at', { ascending: true })
        .limit(50);

      if (error) throw error;
      setMessages(data || []);
    } catch (error) {
      console.error('Failed to load messages:', error);
    }
  };

  const loadTypingUsers = async () => {
    if (!teamId || !currentUserId) return;

    try {
      const { data, error } = await supabase
        .from('typing_indicators')
        .select('user_id, users(email)')
        .eq('team_id', teamId)
        .eq('is_typing', true)
        .neq('user_id', currentUserId);

      if (error) throw error;

      const typingList = (data || []).map((item: any) => ({
        user_id: item.user_id,
        email: item.users.email,
      }));

      setTypingUsers(typingList);
    } catch (error) {
      console.error('Failed to load typing users:', error);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!newMessage.trim() || !currentUserId || !teamId) return;

    try {
      const { error } = await supabase.from('messages').insert({
        team_id: teamId,
        user_id: currentUserId,
        message: newMessage.trim(),
      });

      if (error) throw error;

      setNewMessage('');
      updateTypingStatus(false);
      scrollToBottom();
    } catch (error) {
      console.error('Failed to send message:', error);
      toast.error('Failed to send message');
    }
  };

  const updateTypingStatus = async (isTyping: boolean) => {
    if (!currentUserId || !teamId) return;

    try {
      const { error } = await supabase
        .from('typing_indicators')
        .upsert(
          {
            team_id: teamId,
            user_id: currentUserId,
            is_typing: isTyping,
            updated_at: new Date().toISOString(),
          },
          {
            onConflict: 'team_id,user_id',
          }
        );

      if (error) throw error;
    } catch (error) {
      console.error('Failed to update typing status:', error);
    }
  };

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNewMessage(e.target.value);

    if (typingTimeoutRef.current) {
      clearTimeout(typingTimeoutRef.current);
    }

    updateTypingStatus(true);

    typingTimeoutRef.current = setTimeout(() => {
      updateTypingStatus(false);
    }, 2000);
  };

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const getUserInitials = (email: string) => {
    return email.substring(0, 2).toUpperCase();
  };

  const formatTime = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true });
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    }
  };

  const groupMessagesByDate = () => {
    const groups: { [key: string]: Message[] } = {};

    messages.forEach((msg) => {
      const dateKey = formatDate(msg.created_at);
      if (!groups[dateKey]) {
        groups[dateKey] = [];
      }
      groups[dateKey].push(msg);
    });

    return groups;
  };

  return (
    <>
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="fixed right-4 bottom-4 lg:right-6 lg:bottom-6 z-50 bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] text-white p-4 rounded-full shadow-xl hover:shadow-2xl hover:scale-110 transition-all duration-200"
        >
          <MessageCircle className="w-6 h-6" />
          {unreadCount > 0 && (
            <Badge className="absolute -top-1 -right-1 h-6 min-w-[24px] flex items-center justify-center bg-red-500 hover:bg-red-500 text-white text-xs px-2">
              {unreadCount > 9 ? '9+' : unreadCount}
            </Badge>
          )}
        </button>
      )}

      <aside
        className={`
          fixed right-0 top-0 h-full bg-[#1a1f2e] border-l border-[#3a3f4b]
          flex flex-col z-50 transition-all duration-300 ease-in-out shadow-2xl
          ${isOpen ? 'w-full sm:w-96 translate-x-0' : 'w-0 translate-x-full'}
        `}
      >
        {isOpen && (
          <>
            <div className="p-4 border-b border-[#3a3f4b] flex items-center justify-between bg-gradient-to-r from-[#4169E1]/10 to-[#5B8DEF]/10">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-[#4169E1]" />
                <h2 className="text-lg font-semibold text-white">Team Chat</h2>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="text-gray-400 hover:text-white hover:bg-[#2a2e3a]"
                onClick={() => setIsOpen(false)}
              >
                <ChevronRight className="w-5 h-5" />
              </Button>
            </div>

            <ScrollArea className="flex-1 p-4">
              <div className="space-y-4">
                {Object.entries(groupMessagesByDate()).map(([date, msgs]) => (
                  <div key={date}>
                    <div className="flex items-center justify-center mb-4">
                      <span className="text-xs text-gray-500 bg-[#2a2e3a] px-3 py-1 rounded-full">
                        {date}
                      </span>
                    </div>
                    {msgs.map((msg) => {
                      const isOwn = msg.user_id === currentUserId;
                      return (
                        <div
                          key={msg.id}
                          className={`flex gap-2 mb-3 ${isOwn ? 'flex-row-reverse' : 'flex-row'}`}
                        >
                          {!isOwn && (
                            <Avatar className="w-8 h-8 flex-shrink-0">
                              <AvatarFallback className="bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] text-white text-xs">
                                {getUserInitials(msg.users.email)}
                              </AvatarFallback>
                            </Avatar>
                          )}
                          <div className={`flex flex-col ${isOwn ? 'items-end' : 'items-start'} flex-1 min-w-0`}>
                            {!isOwn && (
                              <span className="text-xs text-gray-400 mb-1">
                                {msg.users.email.split('@')[0]}
                              </span>
                            )}
                            <div
                              className={`px-3 py-2 rounded-2xl max-w-[80%] break-words ${
                                isOwn
                                  ? 'bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] text-white rounded-br-sm'
                                  : 'bg-[#2a2e3a] text-white rounded-bl-sm'
                              }`}
                            >
                              <p className="text-sm">{msg.message}</p>
                            </div>
                            <span className="text-xs text-gray-500 mt-1">
                              {formatTime(msg.created_at)}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ))}

                {typingUsers.length > 0 && (
                  <div className="flex items-center gap-2 text-sm text-gray-400">
                    <div className="flex gap-1">
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></span>
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></span>
                      <span className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></span>
                    </div>
                    <span>
                      {typingUsers[0].email.split('@')[0]} is typing...
                    </span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>
            </ScrollArea>

            <div className="p-4 border-t border-[#3a3f4b] bg-[#1a1f2e]">
              <form onSubmit={handleSendMessage} className="flex items-center gap-2">
                <Input
                  type="text"
                  placeholder="Type a message..."
                  value={newMessage}
                  onChange={handleInputChange}
                  className="flex-1 bg-[#2a2e3a] border-[#3a3f4b] text-white placeholder:text-gray-500 focus:border-[#4169E1] focus:ring-[#4169E1]/20"
                />
                <Button
                  type="submit"
                  size="sm"
                  disabled={!newMessage.trim()}
                  className="bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] hover:from-[#3557c7] hover:to-[#4a7cd5] text-white disabled:opacity-50"
                >
                  <Send className="w-4 h-4" />
                </Button>
              </form>
            </div>
          </>
        )}
      </aside>
    </>
  );
}
