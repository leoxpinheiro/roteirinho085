
import React, { useState } from 'react';
import { MapPin, CheckCircle, Clock, Navigation, MessageCircle } from 'lucide-react';
import { GeneratedItinerary } from '../../types';
import { AiChat } from '../chat/AiChat';

interface Props {
  trip: GeneratedItinerary | null;
  onBack: () => void;
}

export const LiveTrip: React.FC<Props> = ({ trip, onBack }) => {
  const [showChat, setShowChat] = useState(false);

  if (!trip) {
    return (
      <div className="h-full flex flex-col items-center justify-center p-8 text-center pt-20">
         <div className="bg-white/50 p-6 rounded-full mb-4">
            <Navigation size={48} className="text-slate-400" />
         </div>
         <h2 className="text-2xl font-bold text-[var(--text-primary)]">Nenhuma viagem ativa</h2>
         <p className="text-[var(--text-secondary)] mb-6">Planeje um roteiro primeiro para ver o modo ao vivo.</p>
         <button onClick={onBack} className="px-6 py-3 bg-[var(--color-primary-blue)] text-white font-bold rounded-xl shadow-lg">
            Planejar Agora
         </button>
      </div>
    );
  }

  return (
    <div className="h-full p-6 pt-24 md:pt-28 flex flex-col relative">
       
       {/* LIVE CHAT BUTTON (EXCLUSIVE) */}
       <div className="fixed bottom-8 right-8 z-50 animate-in zoom-in-90">
         <button onClick={() => setShowChat(true)} className="w-16 h-16 bg-gradient-to-br from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] rounded-full shadow-[0_8px_30px_rgba(58,123,255,0.5)] flex items-center justify-center text-white hover:scale-110 active:scale-95 transition-all duration-300 group border-2 border-white/20">
            <MessageCircle size={32} className="group-hover:rotate-12 transition-transform" />
         </button>
       </div>
       {showChat && (<AiChat onClose={() => setShowChat(false)} />)}

       <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-3xl font-black text-[var(--text-primary)] leading-tight">Roteiro Vivo</h2>
            <p className="text-[var(--text-secondary)] flex items-center gap-2">
               <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span> 
               Em andamento • {trip.title}
            </p>
          </div>
          <button onClick={onBack} className="text-sm font-bold text-[var(--text-tertiary)] hover:text-[var(--text-primary)]">
             Voltar
          </button>
       </div>

       <div className="flex-1 overflow-y-auto no-scrollbar space-y-6 pb-24">
          {/* Hero Status */}
          <div className="glass-panel p-6 rounded-2xl border-l-4 border-[var(--color-primary-blue)]">
             <div className="flex items-start justify-between">
                <div>
                   <p className="text-xs font-bold text-[var(--color-primary-blue)] uppercase mb-1">Acontecendo Agora</p>
                   <h3 className="text-xl font-bold text-[var(--text-primary)]">Exploração do Centro Histórico</h3>
                   <p className="text-slate-600 mt-1">Chegada prevista: 14:30</p>
                </div>
                <div className="bg-blue-100 p-2 rounded-lg text-[var(--color-primary-blue)]">
                   <Clock size={24} />
                </div>
             </div>
             <div className="mt-4 h-2 bg-slate-200 rounded-full overflow-hidden">
                <div className="h-full bg-[var(--color-primary-blue)] w-[35%]"></div>
             </div>
          </div>

          {/* Timeline */}
          <div className="glass-panel p-6 rounded-2xl">
             <h3 className="font-bold text-[var(--text-primary)] mb-4">Próximos Passos</h3>
             <div className="space-y-6 relative pl-2">
                <div className="absolute left-[11px] top-2 bottom-2 w-[2px] bg-slate-200"></div>
                
                {/* Step 1 */}
                <div className="relative flex items-start gap-4 opacity-50">
                   <div className="w-6 h-6 rounded-full bg-green-500 text-white flex items-center justify-center z-10 shrink-0">
                      <CheckCircle size={14} />
                   </div>
                   <div className="bg-slate-50 p-4 rounded-xl w-full border border-slate-100">
                      <h4 className="font-bold text-slate-700 line-through">Café da Manhã Local</h4>
                      <p className="text-xs text-slate-500">Concluído às 09:00</p>
                   </div>
                </div>

                 {/* Step 2 */}
                 <div className="relative flex items-start gap-4">
                   <div className="w-6 h-6 rounded-full bg-[var(--color-primary-blue)] border-4 border-white shadow-sm z-10 shrink-0 box-content"></div>
                   <div className="glass-panel p-4 rounded-xl w-full border-l-4 border-l-[var(--color-primary-blue)]">
                      <h4 className="font-bold text-[var(--text-primary)]">Almoço Típico</h4>
                      <p className="text-sm text-[var(--text-secondary)] mt-1">Experimente o prato principal da região.</p>
                      <div className="mt-2 flex gap-2">
                         <span className="text-xs font-bold px-2 py-1 bg-blue-100 text-blue-700 rounded">Gastronomia</span>
                         <span className="text-xs font-bold px-2 py-1 bg-orange-100 text-orange-700 rounded">$$</span>
                      </div>
                   </div>
                </div>

                {/* Step 3 */}
                 <div className="relative flex items-start gap-4">
                   <div className="w-6 h-6 rounded-full bg-slate-300 z-10 shrink-0"></div>
                   <div className="bg-white/60 p-4 rounded-xl w-full border border-white/50">
                      <h4 className="font-bold text-slate-600">Passeio de Barco</h4>
                      <p className="text-sm text-slate-500 mt-1">Final de tarde no litoral.</p>
                   </div>
                </div>

             </div>
          </div>
       </div>
    </div>
  );
};
