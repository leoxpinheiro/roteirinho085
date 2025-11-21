
import React, { useEffect, useState } from 'react';
import { TravelerProfileChart } from './TravelerProfileChart';
import { generateContextualTip } from '../../services/geminiService';
import { Map, Zap, Plane, PlusCircle, Calendar, TrendingUp, DollarSign, User, Compass, Star, Lightbulb, ArrowRight, MapPin, Wallet, Trophy, Medal, Crown, Award, Save } from 'lucide-react';
import { ViewState, GeneratedItinerary, UserGlobalProfile, GamificationStats } from '../../types';

interface Props {
  setView: (view: ViewState) => void;
  currentTrip: GeneratedItinerary | null;
  userProfile: UserGlobalProfile;
  onQuickPlan?: (destination: string) => void;
  onOpenTrip?: (trip: GeneratedItinerary) => void;
}

// --- WIDGETS ---
const FinancialHealthWidget = ({ trip }: { trip: GeneratedItinerary }) => {
    const budget = trip.budget;
    if (!budget) return null;
    
    const totalRef = budget.totalPlanned > 0 ? budget.totalPlanned : (budget.totalLimit > 0 ? budget.totalLimit : 1);
    const totalReal = budget.totalReal || 0;
    const percent = Math.min((totalReal / totalRef) * 100, 100);
    
    let statusColor = 'bg-emerald-500';
    let statusText = '✅ Dentro do orçamento';
    
    if (totalReal > totalRef) {
        statusColor = 'bg-red-500';
        statusText = '⚠️ Acima do Limite';
    } else if (percent > 80) {
        statusColor = 'bg-amber-500';
        statusText = '⚠️ Atenção';
    }

    return (
        <div className="bg-white/10 backdrop-blur-md p-4 rounded-xl mb-2 border border-white/20 shadow-sm text-white mt-4">
            <div className="flex justify-between items-center mb-2">
                <h4 className="text-sm font-bold flex items-center gap-2">
                    <Wallet size={14} className="text-emerald-400" /> Saúde Financeira
                </h4>
                <span className="text-xs font-mono opacity-80">
                    {budget.currency} {totalReal.toFixed(0)} / {totalRef.toFixed(0)}
                </span>
            </div>
            <div className="h-2 bg-white/20 rounded-full overflow-hidden">
                <div className={`h-full ${statusColor} transition-all duration-1000`} style={{ width: `${percent}%` }}></div>
            </div>
            <p className="text-xs opacity-60 mt-2 text-right flex justify-end gap-1">
                {statusText}
            </p>
        </div>
    );
};

const GamificationWidget = ({ stats }: { stats: GamificationStats }) => {
    const progress = (stats.xp / stats.nextLevelXp) * 100;
    
    return (
        <div className="glass-panel p-6 rounded-2xl bg-gradient-to-br from-slate-800 to-slate-900 border border-slate-700 relative overflow-hidden group shadow-xl">
            <div className="absolute top-0 right-0 p-4 opacity-10"><Trophy size={80} className="text-yellow-400"/></div>
            
            <div className="relative z-10">
                <div className="flex justify-between items-start mb-4">
                    <div>
                         <div className="flex items-center gap-2 mb-1">
                            <Crown size={18} className="text-yellow-400" fill="currentColor" />
                            <span className="text-yellow-400 font-black uppercase text-xs tracking-widest">Nível {stats.level}</span>
                         </div>
                         <h3 className="text-2xl font-black text-white leading-none">{stats.title}</h3>
                    </div>
                    <div className="text-right">
                        <span className="text-white font-bold text-lg">{stats.xp}</span>
                        <span className="text-slate-400 text-xs block">Milhas XP</span>
                    </div>
                </div>

                {/* XP Bar */}
                <div className="mb-6">
                    <div className="flex justify-between text-[10px] text-slate-400 font-bold mb-1 uppercase">
                        <span>Progresso</span>
                        <span>{stats.nextLevelXp} XP para subir</span>
                    </div>
                    <div className="h-3 bg-slate-700/50 rounded-full overflow-hidden border border-slate-600">
                        <div 
                          className="h-full bg-gradient-to-r from-blue-500 via-purple-500 to-pink-500 shadow-[0_0_10px_rgba(168,85,247,0.5)] relative" 
                          style={{ width: `${progress}%` }}
                        >
                            <div className="absolute inset-0 bg-white/30 animate-[shimmer_2s_infinite] skew-x-12"></div>
                        </div>
                    </div>
                </div>

                {/* Badges Grid */}
                <div className="mb-5">
                    <h4 className="text-xs font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                        <Medal size={12} /> Conquistas Recentes
                    </h4>
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {stats.badges.slice(0,4).map(badge => (
                            <div key={badge.id} className={`shrink-0 w-12 h-12 rounded-xl flex items-center justify-center text-xl border-2 transition-all cursor-help group/badge relative ${badge.unlocked ? 'bg-white/10 border-yellow-500/50 text-white' : 'bg-slate-800/50 border-slate-700 grayscale opacity-50'}`}>
                                {badge.icon}
                                {/* Tooltip */}
                                <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-black text-white text-[10px] rounded whitespace-nowrap opacity-0 group-hover/badge:opacity-100 transition-opacity pointer-events-none z-20">
                                    {badge.name}
                                </div>
                            </div>
                        ))}
                        <div className="shrink-0 w-12 h-12 rounded-xl flex items-center justify-center bg-slate-800/30 border-2 border-slate-700 border-dashed text-slate-500 text-xs font-bold">
                            +2
                        </div>
                    </div>
                </div>

                {/* HOW TO EARN XP (INSTRUCTIONS) */}
                <div className="pt-4 border-t border-white/10">
                    <p className="text-[10px] font-bold text-slate-500 uppercase mb-2">Missões para subir de nível:</p>
                    <div className="space-y-1.5">
                        <div className="flex justify-between items-center text-xs text-slate-300 bg-white/5 p-1.5 rounded-lg">
                            <span className="flex items-center gap-1.5"><PlusCircle size={12} className="text-blue-400"/> Criar Roteiro</span>
                            <span className="font-mono text-yellow-400 font-bold">+100 XP</span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-slate-300 bg-white/5 p-1.5 rounded-lg">
                            <span className="flex items-center gap-1.5"><Save size={12} className="text-emerald-400"/> Salvar Viagem</span>
                            <span className="font-mono text-yellow-400 font-bold">+50 XP</span>
                        </div>
                        <div className="flex justify-between items-center text-xs text-slate-300 bg-white/5 p-1.5 rounded-lg">
                            <span className="flex items-center gap-1.5"><Zap size={12} className="text-orange-400"/> Usar Modo Turbo</span>
                            <span className="font-mono text-yellow-400 font-bold">+20 XP</span>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export const Dashboard: React.FC<Props> = ({ setView, currentTrip, userProfile, onQuickPlan, onOpenTrip }) => {
  const [tip, setTip] = useState("Carregando dica...");
  const [quickDest, setQuickDest] = useState("");

  useEffect(() => {
      const fetchTip = async () => {
          if (currentTrip) {
             const t = await generateContextualTip(currentTrip.title.replace('Roteiro para ', ''));
             setTip(t);
          } else {
             setTip("💡 Planeje com antecedência para economizar até 30% em passagens!");
          }
      };
      fetchTip();
  }, [currentTrip]);

  const handleQuickSearch = () => {
      if(quickDest.trim() && onQuickPlan) {
          onQuickPlan(quickDest);
      } else if (quickDest.trim()) {
          setView('planner');
      }
  };

  // Default Gamification if missing (migration fallback)
  const gameStats = userProfile.gamification || { xp: 0, level: 1, title: 'Iniciante', nextLevelXp: 100, badges: [] };

  return (
    <div className="h-full overflow-y-auto no-scrollbar p-6 pb-32 space-y-6 pt-32 md:pt-40">
      
      {/* HEADER - GLASS IDENTITY */}
      <div className="glass-panel p-0 rounded-3xl shadow-2xl relative overflow-hidden group bg-white/90 border border-white/50 animate-in fade-in slide-in-from-top-4">
        <div className="absolute top-0 right-0 w-96 h-96 bg-gradient-to-bl from-[var(--color-primary-blue)] to-purple-500 opacity-10 rounded-full blur-3xl -translate-y-1/2 translate-x-1/2 pointer-events-none"></div>
        
        <div className="relative z-10 p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-6 w-full md:w-auto">
                <div className="relative shrink-0 cursor-pointer" onClick={() => setView('profile')}>
                    <div className="w-20 h-20 md:w-24 md:h-24 rounded-full bg-gradient-to-tr from-[var(--color-primary-blue)] to-purple-500 p-[3px] shadow-lg hover:scale-105 transition-transform">
                        <div className="w-full h-full rounded-full bg-white flex items-center justify-center overflow-hidden">
                             <User size={40} className="text-slate-300" />
                        </div>
                    </div>
                    <div className="absolute -bottom-2 -right-2 bg-amber-400 text-white text-[10px] font-bold px-2 py-1 rounded-full shadow-sm border-2 border-white flex items-center gap-1">
                        <Star size={10} fill="white" /> Lvl {gameStats.level}
                    </div>
                </div>
                
                <div className="flex-1">
                    <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">
                        Olá, {userProfile.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-slate-500 font-medium text-sm mt-1">
                        <Map size={14} /> 
                        <span>Base: {userProfile.baseCity}</span>
                        <span className="bg-slate-100 px-2 py-0.5 rounded text-xs font-bold text-slate-600 uppercase tracking-wider">{gameStats.title}</span>
                    </div>
                </div>
            </div>

            <div className="w-full md:w-auto bg-white/50 backdrop-blur-md border border-white/60 p-4 rounded-2xl flex items-center justify-between gap-6 shadow-sm hover:shadow-md transition-all cursor-pointer group/pass" onClick={() => setView('planner')}>
                <div className="flex flex-col">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Novo Sonho</span>
                    <span className="text-lg font-bold text-[var(--color-primary-blue)] flex items-center gap-2 group-hover/pass:translate-x-1 transition-transform">
                        Planejar Agora <Compass size={18} />
                    </span>
                </div>
                <div className="h-10 w-[1px] bg-slate-200 dashed hidden md:block"></div>
                <div className="w-10 h-10 rounded-full bg-[var(--color-primary-blue)] text-white flex items-center justify-center group-hover/pass:scale-110 transition-transform shadow-lg shrink-0">
                    <PlusCircle size={20} />
                </div>
            </div>
        </div>
      </div>

      {/* SMART TIP WIDGET V12 */}
      <div className="bg-gradient-to-r from-amber-50 to-orange-50 p-4 rounded-2xl border border-amber-100 flex items-center gap-4 shadow-sm animate-in fade-in slide-in-from-bottom-4">
         <div className="p-3 bg-white rounded-full shadow-sm text-amber-500 shrink-0">
            <Lightbulb size={24} className="fill-current" />
         </div>
         <div>
            <h4 className="text-xs font-bold text-amber-600 uppercase tracking-wide mb-1">Dica Inteligente v12</h4>
            <p className="text-slate-700 font-medium text-sm leading-tight">{tip}</p>
         </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Column 1: Next Trip OR Onboarding Hero */}
        <div className="lg:col-span-2 glass-panel p-0 rounded-3xl flex flex-col justify-between min-h-[400px] relative overflow-hidden border border-white/60 shadow-xl group">
           
           {currentTrip ? (
             /* EXISTE VIAGEM: CARD PREMIUM */
             <>
               {currentTrip.destinationImage && (
                 <div className="absolute inset-0 z-0">
                    <img src={currentTrip.destinationImage} className="w-full h-full object-cover transition-transform duration-1000 group-hover:scale-105" alt="Destino" />
                    <div className="absolute inset-0 bg-gradient-to-t from-black via-black/40 to-black/40"></div>
                 </div>
               )}

               <div className="relative z-10 p-6 flex items-center gap-3 mb-4">
                 <div className="p-3 bg-white/10 backdrop-blur-md text-white rounded-xl border border-white/20 shadow-lg"><Plane size={24}/></div>
                 <h3 className="font-bold text-white text-xl drop-shadow-md">Próximo Embarque</h3>
               </div>
               
               <div className="relative z-10 flex-1 flex flex-col justify-center px-6">
                 <div className="w-full">
                     <h4 className="text-4xl md:text-5xl font-black text-white mb-2 break-words leading-tight drop-shadow-lg tracking-tight">
                       {currentTrip.title.replace('Roteiro para ', '')}
                     </h4>
                     <div className="flex gap-2 mb-4">
                         <span className={`inline-block px-3 py-1 text-white font-bold rounded-lg text-xs border border-white/20 shadow-sm uppercase tracking-wider ${currentTrip.status === 'Em Andamento' ? 'bg-green-500 animate-pulse' : 'bg-white/20 backdrop-blur-md'}`}>
                            {currentTrip.status || 'Confirmado'}
                         </span>
                         {currentTrip.dates && (
                            <span className="inline-block px-3 py-1 bg-white/20 backdrop-blur-md text-white font-bold rounded-lg text-xs border border-white/20">
                               {currentTrip.dates}
                            </span>
                         )}
                     </div>
                     
                     {/* Financial Health Widget integrated here */}
                     <FinancialHealthWidget trip={currentTrip} />
                 </div>
               </div>

               <div className="relative z-10 p-6 pt-0">
                   <button 
                     onClick={() => onOpenTrip ? onOpenTrip(currentTrip) : setView('live')} 
                     className="w-full py-4 bg-white text-slate-900 rounded-xl font-bold shadow-lg transition-all active:scale-95 flex items-center justify-center gap-2 hover:bg-slate-50 border-2 border-transparent hover:border-[var(--color-primary-blue)]"
                   >
                     Abrir Painel <Zap size={18} className="text-[var(--color-primary-blue)]"/>
                   </button>
               </div>
             </>
           ) : (
             /* SEM VIAGEM: ONBOARDING HERO */
             <div className="absolute inset-0 bg-slate-900">
                <img src="https://images.unsplash.com/photo-1501785888041-af3ef285b470?q=80&w=2070&auto=format&fit=crop" className="absolute inset-0 w-full h-full object-cover opacity-60" alt="World" />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/60 to-transparent"></div>
                
                <div className="relative z-10 h-full flex flex-col items-center justify-center p-8 text-center">
                   <h2 className="text-3xl md:text-4xl font-black text-white mb-2 drop-shadow-xl">Para onde vamos?</h2>
                   <p className="text-slate-300 mb-8 max-w-md font-medium">Digite o destino e deixe o Roteirinho criar a mágica.</p>
                   
                   {/* HERO INPUT */}
                   <div className="w-full max-w-md bg-white p-2 rounded-2xl shadow-2xl flex items-center gap-2 mb-6 transform transition-all focus-within:scale-105">
                      <div className="pl-3 text-[var(--color-primary-blue)]">
                         <MapPin size={24} />
                      </div>
                      <input 
                        className="flex-1 p-3 text-lg font-bold text-slate-800 placeholder:text-slate-400 outline-none bg-transparent"
                        placeholder="Ex: Noronha, PE"
                        value={quickDest}
                        onChange={(e) => setQuickDest(e.target.value)}
                        onKeyDown={(e) => e.key === 'Enter' && handleQuickSearch()}
                      />
                      <button 
                        onClick={handleQuickSearch}
                        className="bg-[var(--color-primary-blue)] hover:bg-blue-600 text-white p-3 rounded-xl transition-colors shadow-md"
                      >
                         <ArrowRight size={24} />
                      </button>
                   </div>

                   {/* QUICK CHIPS */}
                   <div className="flex flex-wrap justify-center gap-2 mb-8">
                      {['Nordeste', 'Europa', 'Chile', 'Disney'].map(place => (
                          <button 
                            key={place}
                            onClick={() => onQuickPlan ? onQuickPlan(place) : setView('planner')}
                            className="px-4 py-2 bg-white/10 hover:bg-white/20 backdrop-blur-md text-white text-xs font-bold rounded-lg border border-white/10 transition-all"
                          >
                             {place}
                          </button>
                      ))}
                   </div>

                   <button 
                    onClick={() => setView('ready')}
                    className="text-white/70 hover:text-white font-bold text-sm flex items-center gap-2 transition-colors group"
                   >
                     Ver sugestões prontas <ArrowRight size={14} className="group-hover:translate-x-1 transition-transform"/>
                   </button>
                </div>
             </div>
           )}
        </div>

        {/* Column 2: Gamification & Actions (Right Side) */}
        <div className="flex flex-col gap-6">
            {/* GAMIFICATION WIDGET (NOVO) */}
            <GamificationWidget stats={gameStats} />

            <div className="grid grid-rows-2 gap-4 flex-1">
              <div 
                onClick={() => setView('turbo')} 
                className="glass-panel p-6 rounded-2xl cursor-pointer hover:bg-white hover:scale-[1.02] transition-all flex items-center gap-4 group border-l-[6px] border-amber-400 relative overflow-hidden bg-white/90 shadow-lg"
              >
                  <div className="absolute right-0 top-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity"><Zap size={80} /></div>
                  <div className="p-4 bg-amber-100 text-amber-600 rounded-full shadow-inner group-hover:bg-amber-500 group-hover:text-white transition-colors z-10">
                    <Zap size={28} />
                  </div>
                  <div className="z-10">
                    <h4 className="font-bold text-slate-800 text-lg">Modo Turbo</h4>
                    <p className="text-xs text-slate-500 font-medium">Roteiro em 5 segundos</p>
                  </div>
              </div>

              <div 
                onClick={() => setView('scheduled')} 
                className="glass-panel p-6 rounded-2xl cursor-pointer hover:bg-white hover:scale-[1.02] transition-all flex items-center gap-4 group border-l-[6px] border-emerald-400 relative overflow-hidden bg-white/90 shadow-lg"
              >
                  <div className="absolute right-0 top-0 p-2 opacity-10 group-hover:opacity-20 transition-opacity"><Calendar size={80} /></div>
                  <div className="p-4 bg-emerald-100 text-emerald-600 rounded-full shadow-inner group-hover:bg-emerald-500 group-hover:text-white transition-colors z-10">
                    <Calendar size={28} />
                  </div>
                  <div className="z-10">
                    <h4 className="font-bold text-slate-800 text-lg">Agendados</h4>
                    <p className="text-xs text-slate-500 font-medium">Gerenciar suas viagens</p>
                  </div>
              </div>
            </div>
        </div>
      </div>
    </div>
  );
};
