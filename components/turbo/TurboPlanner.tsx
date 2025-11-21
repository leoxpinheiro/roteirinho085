
import React, { useState } from 'react';
import { generateTurboItinerary } from '../../services/geminiService';
import { Zap, Send, MapPin, Calendar, DollarSign, Compass, ArrowRight } from 'lucide-react';
import { GeneratedItinerary } from '../../types';

interface Props {
  onPlan?: (trip: GeneratedItinerary) => void;
}

export const TurboPlanner: React.FC<Props> = ({ onPlan }) => {
  const [form, setForm] = useState({
    destination: '',
    days: '',
    budget: 'Econômico',
    style: 'Aventura'
  });
  const [output, setOutput] = useState('');
  const [loading, setLoading] = useState(false);

  const handle = async () => {
    if (!form.destination || !form.days) return;
    setLoading(true);
    try {
      // Construct a structured prompt for the service
      const promptInput = `${form.days} dias em ${form.destination}, orçamento ${form.budget}`;
      const res = await generateTurboItinerary(promptInput, form.style);
      setOutput(res.summary);
    } catch(e) { console.error(e); }
    finally { setLoading(false); }
  };

  const handleTransferToPlanner = () => {
      if (onPlan && output) {
          const trip: GeneratedItinerary = {
              title: `Roteiro Turbo: ${form.destination}`,
              summary: output,
              steps: [],
              status: 'Planejando',
              budget: { currency: 'BRL', totalLimit: 0, totalPlanned: 0, totalReal: 0, perDayLimit: 0, expenses: [] }
          };
          onPlan(trip);
      }
  };

  return (
    <div className="h-full pt-32 md:pt-40 pb-20 px-6 flex flex-col overflow-y-auto no-scrollbar">
      <div className="max-w-3xl mx-auto w-full">
          <div className="text-center mb-10 mt-4">
            <div className="w-16 h-16 bg-gradient-to-br from-amber-400 to-orange-500 rounded-2xl flex items-center justify-center mx-auto mb-4 shadow-lg shadow-orange-500/30 animate-pulse">
              <Zap className="text-white" size={32} fill="currentColor" />
            </div>
            <h2 className="text-4xl font-black text-white drop-shadow-lg mb-2 tracking-tight">Modo Turbo</h2>
            <p className="text-white/80 font-medium text-lg">Preenchimento rápido. Resultado imediato.</p>
          </div>

          {/* Quick Form Card */}
          <div className="glass-panel p-8 rounded-3xl bg-white/95 backdrop-blur-xl shadow-2xl border border-white/50 mb-8">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Destination */}
                <div className="col-span-full">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Para onde vamos?</label>
                    <div className="relative group">
                        <MapPin className="absolute left-4 top-3.5 text-orange-500" size={20} />
                        <input 
                            className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all"
                            placeholder="Ex: Recife, PE"
                            value={form.destination}
                            onChange={e => setForm({...form, destination: e.target.value})}
                        />
                    </div>
                </div>

                {/* Days */}
                <div>
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Duração</label>
                    <div className="relative">
                        <Calendar className="absolute left-4 top-3.5 text-orange-500" size={20} />
                        <input 
                            type="number"
                            className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all"
                            placeholder="Dias"
                            value={form.days}
                            onChange={e => setForm({...form, days: e.target.value})}
                        />
                    </div>
                </div>

                {/* Budget */}
                <div>
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Orçamento</label>
                    <div className="relative">
                        <DollarSign className="absolute left-4 top-3.5 text-orange-500" size={20} />
                        <select 
                            className="w-full pl-12 p-4 bg-slate-50 border border-slate-200 rounded-xl font-bold text-slate-800 focus:outline-none focus:ring-2 focus:ring-orange-400 transition-all appearance-none cursor-pointer"
                            value={form.budget}
                            onChange={e => setForm({...form, budget: e.target.value})}
                        >
                            <option>Econômico</option>
                            <option>Moderado</option>
                            <option>Conforto</option>
                            <option>Luxo</option>
                        </select>
                    </div>
                </div>

                {/* Style */}
                <div className="col-span-full">
                    <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Vibe da Viagem</label>
                    <div className="flex gap-2 overflow-x-auto pb-2 no-scrollbar">
                        {['Aventura', 'Relax', 'Romântico', 'Festa', 'Gastronomia'].map(s => (
                            <button
                                key={s}
                                onClick={() => setForm({...form, style: s})}
                                className={`px-4 py-2 rounded-lg font-bold text-sm transition-all border-2 ${form.style === s ? 'bg-orange-100 text-orange-700 border-orange-400' : 'bg-white text-slate-500 border-slate-100 hover:border-orange-200'}`}
                            >
                                {s}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            <button 
                onClick={handle}
                disabled={loading || !form.destination || !form.days}
                className="w-full mt-6 p-4 bg-gradient-to-r from-amber-500 to-orange-600 text-white text-lg font-bold rounded-xl hover:scale-[1.02] hover:shadow-xl transition-all disabled:opacity-50 disabled:scale-100 flex items-center justify-center gap-2"
            >
                {loading ? <div className="w-6 h-6 border-2 border-white/30 border-t-white rounded-full animate-spin" /> : <><Zap fill="currentColor" /> Gerar Roteiro Turbo</>}
            </button>
          </div>

          {output && (
            <div className="glass-panel p-8 rounded-3xl animate-in slide-in-from-bottom-10 fade-in duration-500 bg-white/90 mb-10">
              <div className="flex justify-between items-center mb-4 border-b border-slate-100 pb-4">
                 <h3 className="font-bold text-xl text-slate-800">Roteiro Gerado</h3>
                 <span className="text-xs font-bold px-2 py-1 bg-orange-100 text-orange-700 rounded uppercase">Turbo</span>
              </div>
              <div className="whitespace-pre-wrap font-medium text-slate-700 leading-relaxed mb-6">{output}</div>
              
              {/* Action Button to move to Planner */}
              <button 
                 onClick={handleTransferToPlanner}
                 className="w-full py-3 bg-[var(--color-primary-blue)] text-white font-bold rounded-xl flex items-center justify-center gap-2 hover:shadow-lg transition-all"
              >
                 <Compass size={20} /> Transformar em Viagem Real <ArrowRight size={16}/>
              </button>
            </div>
          )}
      </div>
    </div>
  );
};
