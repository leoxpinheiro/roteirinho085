import React, { useState } from 'react';
import { User, Plus, Trash2, Sparkles, Check, MapPin } from 'lucide-react';
import { UserGlobalProfile, TravelPersona, TravelStyle, BudgetLevel, TripType, TripPace } from '../../types';
import { generateProfileName } from '../../services/geminiService';

const DEFAULT_STATS = { adventurous: 50, cultural: 50, luxury: 50, relaxation: 50, nightlife: 50 };

const MOCK_STYLES: Record<string, typeof DEFAULT_STATS> = {
  'Aventura': { adventurous: 90, cultural: 30, luxury: 20, relaxation: 20, nightlife: 40 },
  'Relax': { adventurous: 10, cultural: 30, luxury: 80, relaxation: 100, nightlife: 20 },
  'Cultural': { adventurous: 40, cultural: 95, luxury: 40, relaxation: 40, nightlife: 30 },
  'Gastronômico': { adventurous: 20, cultural: 70, luxury: 60, relaxation: 50, nightlife: 60 },
  'Festa': { adventurous: 50, cultural: 20, luxury: 40, relaxation: 30, nightlife: 95 },
  'Romântico': { adventurous: 20, cultural: 50, luxury: 80, relaxation: 70, nightlife: 40 },
};

interface Props {
    profile: UserGlobalProfile;
    setProfile: React.Dispatch<React.SetStateAction<UserGlobalProfile>>;
}

export const UserProfile: React.FC<Props> = ({ profile, setProfile }) => {
  const [isEditing, setIsEditing] = useState(false);
  const [newPersona, setNewPersona] = useState<Partial<TravelPersona>>({
    style: 'Aventura',
    budget: 'Moderado',
    type: 'Solo',
    duration: 5,
    pace: 'Moderado'
  });

  const [aiNaming, setAiNaming] = useState(false);

  const handleGenerateName = async () => {
    if (!newPersona.style || !newPersona.type || !newPersona.budget) return;
    setAiNaming(true);
    try {
      const name = await generateProfileName(newPersona.style, newPersona.type, newPersona.budget);
      setNewPersona(prev => ({ ...prev, name }));
    } catch (e) {
      console.error(e);
    } finally {
      setAiNaming(false);
    }
  };

  const addPersona = () => {
    if (!newPersona.name) return;
    const stats = MOCK_STYLES[newPersona.style || 'Aventura'] || DEFAULT_STATS;
    const persona: TravelPersona = {
      id: Date.now().toString(),
      name: newPersona.name,
      style: newPersona.style as TravelStyle,
      budget: newPersona.budget as BudgetLevel,
      type: newPersona.type as TripType,
      duration: newPersona.duration || 3,
      pace: newPersona.pace as TripPace,
      stats
    };

    setProfile(prev => ({
      ...prev,
      personas: [...prev.personas, persona],
      activePersonaId: persona.id
    }));
    setIsEditing(false);
    setNewPersona({ style: 'Aventura', budget: 'Moderado', type: 'Solo', duration: 5, pace: 'Moderado', name: '' });
  };

  const removePersona = (id: string) => {
    setProfile(prev => ({
      ...prev,
      personas: prev.personas.filter(p => p.id !== id),
      activePersonaId: prev.activePersonaId === id ? null : prev.activePersonaId
    }));
  };

  const activePersona = profile.personas.find(p => p.id === profile.activePersonaId);

  return (
    <div className="h-full p-6 pt-24 md:pt-28 overflow-y-auto no-scrollbar text-slate-800">
      <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6 pb-20">
        
        {/* LEFT: GLOBAL INFO */}
        <div className="space-y-6">
           <div className="glass-panel p-6 rounded-3xl text-center relative overflow-hidden bg-white/90">
              <div className="w-32 h-32 bg-gradient-to-br from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] rounded-full mx-auto mb-4 p-1 shadow-xl">
                <div className="w-full h-full bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center text-white">
                   <User size={48} />
                </div>
              </div>
              <h2 className="text-2xl font-black text-[var(--text-primary)] mb-1">{profile.name}</h2>
              <p className="text-[var(--text-secondary)] font-medium flex items-center justify-center gap-2">
                <MapPin size={16} /> {profile.baseCity}
              </p>
              
              <div className="mt-6 grid grid-cols-2 gap-4">
                 <div className="bg-white/50 p-3 rounded-xl border border-white/40">
                    <span className="block text-xs font-bold text-slate-500 uppercase">Frequência</span>
                    <span className="text-slate-800 font-bold">{profile.frequency}</span>
                 </div>
                 <div className="bg-white/50 p-3 rounded-xl border border-white/40">
                    <span className="block text-xs font-bold text-slate-500 uppercase">Perfis</span>
                    <span className="text-slate-800 font-bold">{profile.personas.length}/3</span>
                 </div>
              </div>
           </div>

           {/* AI PROACTIVITY BANNER */}
           {activePersona && (
             <div className="glass-panel p-6 rounded-3xl bg-gradient-to-br from-indigo-600/90 to-purple-700/90 border-none text-white shadow-xl animate-in fade-in">
                <div className="flex items-start gap-3">
                   <div className="p-2 bg-white/20 rounded-lg shrink-0">
                      <Sparkles size={20} className="text-yellow-300" />
                   </div>
                   <div>
                      <p className="font-bold text-sm opacity-90 uppercase mb-1">Sugestão v12</p>
                      <p className="text-lg font-medium leading-tight">
                         "Modo <strong>{activePersona.name}</strong> ativo. Preferências calibradas."
                      </p>
                   </div>
                </div>
             </div>
           )}
        </div>

        {/* RIGHT: PERSONA MANAGER */}
        <div className="lg:col-span-2 space-y-6">
           <div className="glass-panel p-6 rounded-3xl bg-white/90">
              <div className="flex justify-between items-center mb-6">
                 <h3 className="text-xl font-black text-[var(--text-primary)]">Perfis de Viagem</h3>
                 {profile.personas.length < 3 && !isEditing && (
                   <button 
                     onClick={() => setIsEditing(true)}
                     className="px-4 py-2 bg-[var(--color-primary-blue)] text-white rounded-xl font-bold hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
                   >
                     <Plus size={18} /> Novo Perfil
                   </button>
                 )}
              </div>

              {/* EDIT MODE */}
              {isEditing ? (
                <div className="bg-white/60 p-6 rounded-2xl border border-white/50 animate-in zoom-in-95">
                   <h4 className="font-bold text-slate-700 mb-4">Criar Novo Perfil</h4>
                   <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Estilo</label>
                        <select 
                          className="w-full p-3 rounded-xl border border-slate-200 bg-white"
                          value={newPersona.style}
                          onChange={e => setNewPersona({...newPersona, style: e.target.value as any})}
                        >
                          {Object.keys(MOCK_STYLES).map(s => <option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Orçamento</label>
                        <select 
                          className="w-full p-3 rounded-xl border border-slate-200 bg-white"
                          value={newPersona.budget}
                          onChange={e => setNewPersona({...newPersona, budget: e.target.value as any})}
                        >
                           <option>Econômico</option><option>Moderado</option><option>Conforto</option><option>Luxo</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Companhia</label>
                        <select 
                          className="w-full p-3 rounded-xl border border-slate-200 bg-white"
                          value={newPersona.type}
                          onChange={e => setNewPersona({...newPersona, type: e.target.value as any})}
                        >
                           <option>Solo</option><option>Casal</option><option>Família</option><option>Amigos</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-500 uppercase ml-1">Nome do Perfil</label>
                        <div className="flex gap-2">
                           <input 
                             className="flex-1 p-3 rounded-xl border border-slate-200 bg-white"
                             placeholder="Ex: Mochilão Solo"
                             value={newPersona.name}
                             onChange={e => setNewPersona({...newPersona, name: e.target.value})}
                           />
                           <button 
                             onClick={handleGenerateName}
                             disabled={aiNaming}
                             className="p-3 bg-purple-100 text-purple-600 rounded-xl hover:bg-purple-200 transition-colors"
                             title="Gerar nome com IA"
                           >
                             {aiNaming ? <Sparkles className="animate-spin" size={20} /> : <Sparkles size={20} />}
                           </button>
                        </div>
                      </div>
                   </div>
                   <div className="flex gap-2 justify-end">
                      <button onClick={() => setIsEditing(false)} className="px-4 py-2 text-slate-500 font-bold hover:bg-slate-100 rounded-lg">Cancelar</button>
                      <button onClick={addPersona} className="px-6 py-2 bg-[var(--color-primary-blue)] text-white font-bold rounded-lg shadow-md">Salvar Perfil</button>
                   </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                   {profile.personas.map(p => (
                     <div 
                       key={p.id} 
                       onClick={() => setProfile({...profile, activePersonaId: p.id})}
                       className={`relative p-4 rounded-2xl cursor-pointer transition-all border-2 ${profile.activePersonaId === p.id ? 'bg-white border-[var(--color-primary-blue)] shadow-lg scale-[1.02]' : 'bg-white/40 border-transparent hover:bg-white/60'}`}
                     >
                        <div className="flex justify-between items-start mb-2">
                           <div className={`w-10 h-10 rounded-full flex items-center justify-center text-white shadow-md ${profile.activePersonaId === p.id ? 'bg-[var(--color-primary-blue)]' : 'bg-slate-300'}`}>
                              <User size={20} />
                           </div>
                           {profile.activePersonaId === p.id && <Check size={20} className="text-[var(--color-primary-blue)]" />}
                        </div>
                        <h4 className="font-bold text-slate-800 truncate">{p.name}</h4>
                        <p className="text-xs text-slate-500 mb-3">{p.style} • {p.budget}</p>
                        <button 
                          onClick={(e) => {e.stopPropagation(); removePersona(p.id);}} 
                          className="absolute top-2 right-2 p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                        >
                           <Trash2 size={14} />
                        </button>
                     </div>
                   ))}
                   
                   {profile.personas.length === 0 && (
                     <div className="col-span-full py-8 text-center text-slate-500 bg-white/30 rounded-2xl border-2 border-dashed border-slate-300">
                        <p>Nenhum perfil criado.</p>
                        <button onClick={() => setIsEditing(true)} className="text-[var(--color-primary-blue)] font-bold hover:underline">Criar o primeiro agora</button>
                     </div>
                   )}
                </div>
              )}
           </div>
        </div>
      </div>
    </div>
  );
};