
import React, { useState, useRef, useEffect } from 'react';
import { Send, User, Bot, Loader2, Paperclip, ArrowRight, Sparkles } from 'lucide-react';
import { chatWithAi } from '../../services/geminiService';
import { ChatMessage, GeneratedItinerary } from '../../types';

interface Props {
  onPlan?: (trip: GeneratedItinerary) => void;
}

export const ChatPlanner: React.FC<Props> = ({ onPlan }) => {
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: '1',
      role: 'model',
      text: 'Olá! Sou o assistente inteligente do Roteirinho. 🌍\n\nVamos planejar sua próxima viagem juntos? Me conte: para onde você quer ir, quantos dias tem e qual seu orçamento aproximado?',
      timestamp: Date.now()
    }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim()) return;

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      text: input,
      timestamp: Date.now()
    };

    setMessages(prev => [...prev, userMsg]);
    setInput('');
    setLoading(true);

    try {
      const responseText = await chatWithAi(messages, input);
      
      const aiMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'model',
        text: responseText,
        timestamp: Date.now()
      };
      
      setMessages(prev => [...prev, aiMsg]);
    } catch (error) {
      console.error(error);
    } finally {
      setLoading(false);
    }
  };

  // Detecta se a IA enviou a tag de ação oculta
  const hasAction = (text: string) => text.includes('[ACTION:OFFER_PLAN]');

  // Helper para limpar a tag oculta e formatação Markdown
  const cleanDisplay = (text: string) => {
      return text
        .replace(/\[ACTION:OFFER_PLAN\]/g, '') // Remove tag oculta
        .replace(/\*\*/g, '') 
        .replace(/##/g, '')   
        .replace(/__/g, ''); 
  };

  const handleGenerateFromChat = () => {
      if (onPlan) {
         // Pega o histórico recente para criar um contexto
         const context = messages.map(m => `${m.role}: ${m.text}`).join('\n');
         const trip: GeneratedItinerary = {
             title: 'Roteiro via Chat',
             summary: `Roteiro gerado a partir da conversa com o consultor.\n\nContexto:\n${context}`,
             steps: [],
             status: 'Planejando',
             budget: { currency: 'BRL', totalLimit: 0, totalPlanned: 0, totalReal: 0, perDayLimit: 0, expenses: [] }
         };
         onPlan(trip);
      }
  };

  return (
    <div className="h-full w-full p-4 md:p-8 pt-32 md:pt-40 flex flex-col justify-center max-h-screen box-border">
        <div className="flex-1 flex flex-col bg-white/90 backdrop-blur-xl rounded-3xl shadow-2xl border border-white/50 overflow-hidden relative h-full max-h-full">
          
          {/* Header */}
          <div className="p-4 flex items-center gap-4 border-b border-slate-100 bg-white/80 z-10 shrink-0">
             <div className="w-12 h-12 rounded-full bg-gradient-to-br from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] flex items-center justify-center text-white shadow-md shrink-0">
                <Bot size={24} />
             </div>
             <div>
                <h2 className="font-bold text-lg text-[var(--text-primary)]">Consultor IA</h2>
                <p className="text-xs text-green-600 font-medium flex items-center gap-1">
                   <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span> Online • Roteirinho 085
                </p>
             </div>
          </div>

          {/* Chat Area */}
          <div className="flex-1 overflow-y-auto p-6 space-y-6 no-scrollbar bg-slate-50/50">
             {messages.map((msg) => (
                <div key={msg.id} className="w-full flex flex-col gap-2">
                    <div 
                      className={`flex w-full ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                       <div className={`flex max-w-[85%] md:max-w-[75%] gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : 'flex-row'}`}>
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center shrink-0 mt-1 shadow-sm ${msg.role === 'user' ? 'bg-slate-700 text-white' : 'bg-white text-[var(--color-primary-blue)]'}`}>
                             {msg.role === 'user' ? <User size={14} /> : <Bot size={14} />}
                          </div>
                          
                          <div className={`p-4 rounded-2xl shadow-sm text-sm leading-relaxed whitespace-pre-wrap ${
                             msg.role === 'user' 
                               ? 'bg-gradient-to-br from-slate-800 to-slate-700 text-white rounded-tr-none' 
                               : 'bg-white text-slate-700 rounded-tl-none border border-slate-100'
                          }`}>
                             {cleanDisplay(msg.text)}
                             <div className={`text-[10px] mt-2 text-right opacity-70 ${msg.role === 'user' ? 'text-slate-300' : 'text-slate-400'}`}>
                                {new Date(msg.timestamp).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                             </div>
                          </div>
                       </div>
                    </div>

                    {/* ACTION CARD: Renderiza SE a mensagem tiver a tag e for do modelo */}
                    {msg.role === 'model' && hasAction(msg.text) && (
                        <div className="w-full flex justify-start pl-11 animate-in fade-in slide-in-from-bottom-4">
                            <div className="max-w-xs w-full bg-gradient-to-br from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] p-5 rounded-2xl shadow-xl text-white relative overflow-hidden group cursor-pointer hover:scale-105 transition-transform">
                                <div className="absolute top-0 right-0 p-2 opacity-20"><Sparkles size={40} /></div>
                                <h3 className="font-bold text-lg mb-1">Tudo Pronto!</h3>
                                <p className="text-white/80 text-xs mb-4">Tenho informações suficientes para criar seu roteiro.</p>
                                <button 
                                  onClick={handleGenerateFromChat}
                                  className="w-full py-2 bg-white text-[var(--color-primary-blue)] font-bold rounded-lg flex items-center justify-center gap-2 hover:bg-blue-50 shadow-md"
                                >
                                    Ver Roteiro Completo <ArrowRight size={16} />
                                </button>
                            </div>
                        </div>
                    )}
                </div>
             ))}
             {loading && (
                <div className="flex justify-start w-full">
                   <div className="flex items-center gap-2 bg-white px-4 py-3 rounded-2xl rounded-tl-none border border-slate-100 shadow-sm ml-11">
                      <div className="flex gap-1">
                         <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce"></div>
                         <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-75"></div>
                         <div className="w-2 h-2 bg-slate-400 rounded-full animate-bounce delay-150"></div>
                      </div>
                      <span className="text-xs text-slate-400 font-medium">Digitando...</span>
                   </div>
                </div>
             )}
             <div ref={messagesEndRef} />
          </div>

          {/* Input Area */}
          <div className="p-4 bg-white border-t border-slate-100 shrink-0">
             <div className="relative flex items-center gap-2">
                <button className="p-3 text-slate-400 hover:text-[var(--color-primary-blue)] hover:bg-blue-50 rounded-full transition-colors hidden md:block">
                   <Paperclip size={20} />
                </button>
                <div className="flex-1 relative">
                   <input 
                     className="w-full bg-slate-50 border border-slate-200 rounded-full pl-5 pr-12 py-4 text-slate-700 placeholder-slate-400 focus:outline-none focus:border-[var(--color-primary-blue)] focus:ring-2 focus:ring-blue-100 transition-all shadow-inner"
                     placeholder="Digite sua mensagem..."
                     value={input}
                     onChange={e => setInput(e.target.value)}
                     onKeyDown={e => e.key === 'Enter' && handleSend()}
                     disabled={loading}
                     autoFocus
                   />
                   <button 
                     onClick={handleSend}
                     disabled={loading || !input.trim()}
                     className="absolute right-2 top-1/2 -translate-y-1/2 p-2.5 bg-[var(--color-primary-blue)] text-white rounded-full hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:hover:scale-100 shadow-md"
                   >
                     {loading ? <Loader2 size={20} className="animate-spin" /> : <Send size={20} />}
                   </button>
                </div>
             </div>
          </div>
      </div>
    </div>
  );
};
