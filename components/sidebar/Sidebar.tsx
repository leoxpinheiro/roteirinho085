
import React from 'react';
import { Home, Map, Zap, User, Bookmark, Calendar, Navigation, Package, Info, MessageCircle } from 'lucide-react';
import { ViewState, GeneratedItinerary } from '../../types';

interface Props {
  view: ViewState;
  setView: (view: ViewState) => void;
  activeLiveTrip: GeneratedItinerary | null; 
}

const NavBtn = ({ id, icon: Icon, label, view, setView }: { id: string, icon: any, label: string, view: ViewState, setView: (v: ViewState) => void }) => (
  <button 
    onClick={() => setView(id as ViewState)}
    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-300 group relative overflow-hidden mb-1
    ${view === id 
      ? 'bg-gradient-to-r from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] text-white shadow-lg' 
      : 'text-slate-400 hover:bg-white/10 hover:text-white'}`}
  >
    <Icon size={20} className={view === id ? 'animate-pulse' : ''} />
    <span className="font-medium hidden md:block">{label}</span>
    {view === id && <div className="absolute inset-0 bg-white opacity-20 blur-lg"></div>}
  </button>
);

export const Sidebar: React.FC<Props> = ({ view, setView, activeLiveTrip }) => {
  return (
      <aside className="w-20 md:w-64 glass-sidebar flex flex-col p-4 z-40 transition-all duration-300 border-r border-white/10 shadow-2xl h-full">
        <div className="mb-10 flex items-center gap-3 px-2 pt-2">
           <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] shadow-[0_0_15px_rgba(139,77,255,0.5)] flex-shrink-0 flex items-center justify-center">
             <span className="text-white font-bold text-xs">085</span>
           </div>
           <div className="hidden md:block">
             <h1 className="text-lg font-bold text-white leading-tight">Roteirinho</h1>
             <p className="text-xs text-slate-400 font-mono tracking-widest">v11.0 FINAL</p>
           </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto no-scrollbar">
          <NavBtn id="dashboard" icon={Home} label="Dashboard" view={view} setView={setView} />
          <NavBtn id="planner" icon={Map} label="Roteiro Sob Medida" view={view} setView={setView} />
          <NavBtn id="chat" icon={MessageCircle} label="Consultor IA" view={view} setView={setView} />
          <NavBtn id="turbo" icon={Zap} label="Modo Turbo" view={view} setView={setView} />
          <NavBtn id="ready" icon={Package} label="Roteiros Prontos" view={view} setView={setView} />
          
          {activeLiveTrip && (
             <div className="my-2 border-t border-b border-white/10 py-2">
                <NavBtn id="live" icon={Navigation} label="Roteiro Vivo" view={view} setView={setView} />
             </div>
          )}
          
          <div className="my-4 border-t border-white/10"></div>
          
          <NavBtn id="saved" icon={Bookmark} label="Salvos" view={view} setView={setView} />
          <NavBtn id="scheduled" icon={Calendar} label="Agendados" view={view} setView={setView} />
        </nav>

        <div className="mt-auto pt-4 border-t border-white/10">
          <NavBtn id="changelog" icon={Info} label="Histórico" view={view} setView={setView} />
          <NavBtn id="profile" icon={User} label="Perfil" view={view} setView={setView} />
        </div>
      </aside>
  );
};
