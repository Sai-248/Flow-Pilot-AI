import { useEffect, useRef, useState } from 'react';
import { supabase } from '@/lib/supabase';
import { useAuth } from '@/context/AuthContext';
import { Button } from '@/components/ui/Button';
import { Sparkles, Send, Trash2, User as UserIcon, Bot } from 'lucide-react';
import type { Task, Workflow, ChatMessage } from '@/lib/types';
import { generateAIResponse } from '@/lib/aiEngine';

const QUICK_PROMPTS = [
  'Plan my day',
  'What should I prioritize?',
  'How is my productivity?',
  'Analyze my workflows',
  'Give me a focus tip',
];

export function ChatPage() {
  const { user } = useAuth();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [tasks, setTasks] = useState<Task[]>([]);
  const [workflows, setWorkflows] = useState<Workflow[]>([]);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    async function load() {
      if (!user) return;
      const [chatRes, tasksRes, wfRes] = await Promise.all([
        supabase.from('chat_history').select('*').eq('user_id', user.id).order('created_at', { ascending: true }),
        supabase.from('tasks').select('*').eq('user_id', user.id),
        supabase.from('workflows').select('*').eq('user_id', user.id),
      ]);
      setMessages((chatRes.data as ChatMessage[]) ?? []);
      setTasks((tasksRes.data as Task[]) ?? []);
      setWorkflows((wfRes.data as Workflow[]) ?? []);
      setLoading(false);
    }
    load();
  }, [user]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text: string) => {
    if (!text.trim() || !user || sending) return;
    setSending(true);
    setInput('');

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      user_id: user.id,
      role: 'user',
      content: text,
      created_at: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);

    await supabase.from('chat_history').insert({ role: 'user', content: text });

    const aiText = generateAIResponse(text, { tasks, workflows });

    const aiMsg: ChatMessage = {
      id: crypto.randomUUID(),
      user_id: user.id,
      role: 'assistant',
      content: aiText,
      created_at: new Date().toISOString(),
    };

    await new Promise((r) => setTimeout(r, 400));
    setMessages((prev) => [...prev, aiMsg]);
    await supabase.from('chat_history').insert({ role: 'assistant', content: aiText });
    setSending(false);
  };

  const clearHistory = async () => {
    if (!user) return;
    await supabase.from('chat_history').delete().eq('user_id', user.id);
    setMessages([]);
  };

  if (loading) {
    return <div className="flex h-full items-center justify-center text-gray-400">Loading chat...</div>;
  }

  return (
    <div className="flex h-full flex-col animate-fade-in">
      {/* Header */}
      <div className="mb-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-lg">
            <Sparkles className="h-5 w-5 text-white" />
          </div>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">FlowPilot AI Assistant</h2>
            <p className="text-xs text-gray-500 dark:text-slate-400">Your personal productivity copilot</p>
          </div>
        </div>
        {messages.length > 0 && (
          <Button variant="ghost" size="sm" onClick={clearHistory}>
            <Trash2 className="h-4 w-4" />
            Clear
          </Button>
        )}
      </div>

      {/* Messages */}
      <div ref={scrollRef} className="flex-1 overflow-y-auto rounded-2xl border border-gray-200 bg-white p-4 dark:border-slate-700/60 dark:bg-slate-800/60">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-accent-500 shadow-lg">
              <Sparkles className="h-8 w-8 text-white" />
            </div>
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">How can I help you today?</h3>
            <p className="mt-1 max-w-md text-sm text-gray-500 dark:text-slate-400">
              I can plan your day, prioritize tasks, analyze workflows, and give productivity tips.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  onClick={() => sendMessage(prompt)}
                  className="rounded-full border border-gray-200 bg-gray-50 px-4 py-2 text-sm text-gray-700 transition-colors hover:border-brand-300 hover:bg-brand-50 hover:text-brand-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:border-brand-600 dark:hover:bg-slate-700"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            {messages.map((msg) => (
              <div key={msg.id} className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
                <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg ${msg.role === 'user' ? 'bg-gray-200 dark:bg-slate-700' : 'bg-gradient-to-br from-brand-500 to-accent-500'}`}>
                  {msg.role === 'user' ? <UserIcon className="h-5 w-5 text-gray-600 dark:text-slate-300" /> : <Bot className="h-5 w-5 text-white" />}
                </div>
                <div className={`max-w-[75%] rounded-2xl px-4 py-3 text-sm ${msg.role === 'user' ? 'bg-brand-600 text-white' : 'bg-gray-100 text-gray-800 dark:bg-slate-700 dark:text-slate-100'}`}>
                  <div className="whitespace-pre-wrap">{msg.content.replace(/\*\*/g, '')}</div>
                </div>
              </div>
            ))}
            {sending && (
              <div className="flex gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-accent-500">
                  <Bot className="h-5 w-5 text-white" />
                </div>
                <div className="rounded-2xl bg-gray-100 px-4 py-3 dark:bg-slate-700">
                  <div className="flex gap-1">
                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.3s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400 [animation-delay:-0.15s]" />
                    <span className="h-2 w-2 animate-bounce rounded-full bg-gray-400" />
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(input);
        }}
        className="mt-4 flex gap-2"
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask me anything about your productivity..."
          className="flex-1 rounded-xl border border-gray-300 bg-white px-4 py-3 text-sm text-gray-900 placeholder-gray-400 transition-colors focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/20 dark:border-slate-600 dark:bg-slate-800 dark:text-white dark:placeholder-slate-500"
        />
        <Button type="submit" size="lg" disabled={!input.trim() || sending}>
          <Send className="h-5 w-5" />
        </Button>
      </form>
    </div>
  );
}
