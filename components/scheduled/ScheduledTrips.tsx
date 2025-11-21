
import React, { useState, useEffect } from 'react';
import { Calendar, Trash2, Plus, CheckCircle, Home, Wallet, Share2, MapPin, BedDouble, Plane, Utensils, Calculator, Receipt, X, Globe, Pencil } from 'lucide-react';
import { Expense, FinancialSetup, ScheduledTrip } from '../../types';

interface Props {
    trips: ScheduledTrip[];
    setTrips: React.Dispatch<React.SetStateAction<ScheduledTrip[]>>;
    onStartLive?: (tripId: number) => void;
    onCreateItinerary?: (trip: ScheduledTrip) => void;
    isLiveActive?: boolean;
}

const DEFAULT_FINANCIAL_SETUP: FinancialSetup = {
    accommodation: { type: 'Hotel', name: '', totalCost: 0, payingGuests: 1, isBooked: false },
    transport: { type: 'Aviao', details: '', totalCost: 0, payingGuests: 1, isBooked: false },
    food: { dailyBudgetPerPerson: 150, includeBreakfast: true },
    extras: { totalBudget: 500 }
};

// --- HELPERS & SUB-COMPONENTS (MOVED OUTSIDE) ---
const getTripStatus = (start: string, end: string, dateDisplay: string) => {
    // Correção v13: Se não tiver data definida, é sempre Planejando
    if (!start || !end || dateDisplay === 'Datas a definir') return 'Planejando';

    const now = new Date();
    now.setHours(0,0,0,0);
    const s = new Date(start);
    const e = new Date(end);
    s.setMinutes(s.getMinutes() + s.getTimezoneOffset());
    e.setMinutes(e.getMinutes() + e.getTimezoneOffset());

    if (e < now) return 'Concluído';
    if (s <= now && e >= now) return 'Em Andamento';
    return 'Confirmado';
};

const getStatusColor = (status: string) => {
    switch(status) {
        case 'Concluído': return 'bg-slate-100 text-slate-500 border-slate-200';
        case 'Em Andamento': return 'bg-blue-100 text-blue-700 border-blue-200 animate-pulse';
        case 'Confirmado': return 'bg-green-50 text-green-600 border-green-200';
        default: return 'bg-slate-50 text-slate-500';
    }
};

const calculateDays = (start: string, end: string) => {
    const s = new Date(start);
    const e = new Date(end);
    const diffTime = Math.abs(e.getTime() - s.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1; 
};

const TripImage = ({ src, alt }: { src: string, alt: string }) => {
    const [error, setError] = useState(false);
    if (error) return (
        <div className="w-full h-full bg-slate-100 flex flex-col items-center justify-center text-slate-400 rounded-xl">
          <MapPin size={20} />
        </div>
    );
    return <img src={src} alt={alt} className="w-full h-full object-cover rounded-xl" onError={() => setError(true)} />;
};

// --- MAIN COMPONENT ---
export const ScheduledTrips: React.FC<Props> = ({ trips, setTrips, onStartLive, onCreateItinerary, isLiveActive }) => {
  
  // States for Modals
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingTrip, setEditingTrip] = useState<ScheduledTrip | null>(null);
  const [expandedTripId, setExpandedTripId] = useState<number | null>(null);
  
  // Financial Modals
  const [financialModal, setFinancialModal] = useState<'Accommodation' | 'Transport' | 'Food' | null>(null);
  const [expenseModalOpen, setExpenseModalOpen] = useState(false);
  
  // Temp states
  const [tempFinancial, setTempFinancial] = useState<FinancialSetup>(DEFAULT_FINANCIAL_SETUP);
  const [newExpense, setNewExpense] = useState<Partial<Expense>>({ category: 'Alimentação', description: '', plannedAmount: 0, realAmount: 0 });

  // Trip Form State
  const [newTrip, setNewTrip] = useState({
      dest: '', startDate: '', endDate: '', accommodation: '', cost: '', guests: '',
  });

  useEffect(() => {
      if (editingTrip) {
          setNewTrip({
              dest: editingTrip.dest,
              startDate: editingTrip.startDate,
              endDate: editingTrip.endDate,
              accommodation: editingTrip.accommodation || '',
              cost: editingTrip.cost || '',
              guests: editingTrip.guests || ''
          });
      }
  }, [editingTrip]);

  const handleRemove = (id: number, e: React.MouseEvent) => {
    e.stopPropagation(); 
    if (window.confirm("Tem certeza que deseja remover esta viagem?")) {
        setTrips(prev => prev.filter(t => t.id !== id));
    }
  };

  const handleEdit = (trip: ScheduledTrip, e: React.MouseEvent) => {
      e.stopPropagation();
      setEditingTrip(trip);
      setIsModalOpen(true);
  };

  const toggleExpand = (id: number) => {
      setExpandedTripId(expandedTripId === id ? null : id);
  };

  const saveTrip = () => {
      if (!newTrip.dest) return;
      
      let dateDisplay = 'Datas a definir';
      let sDate = '';
      let eDate = '';

      if (newTrip.startDate && newTrip.endDate) {
          sDate = newTrip.startDate;
          eDate = newTrip.endDate;
          dateDisplay = `${new Date(sDate).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})} - ${new Date(eDate).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})}`;
      } else {
          // Mock dates far in future if not set, to avoid breaking logic
          const farFuture = new Date();
          farFuture.setFullYear(farFuture.getFullYear() + 1);
          sDate = farFuture.toISOString().split('T')[0];
          eDate = new Date(farFuture.getTime() + 86400000 * 5).toISOString().split('T')[0];
      }

      if (editingTrip) {
          setTrips(prev => prev.map(t => t.id === editingTrip.id ? {
              ...t,
              dest: newTrip.dest,
              startDate: sDate,
              endDate: eDate,
              dateDisplay,
              accommodation: newTrip.accommodation,
              cost: newTrip.cost,
              guests: newTrip.guests
          } : t));
          setEditingTrip(null);
      } else {
          const trip: ScheduledTrip = {
              id: Date.now(),
              dest: newTrip.dest,
              startDate: sDate,
              endDate: eDate,
              dateDisplay,
              img: 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=400&q=80',
              guests: newTrip.guests,
              accommodation: newTrip.accommodation,
              cost: newTrip.cost,
              fixedEvents: [],
              expenses: [],
              financialSetup: DEFAULT_FINANCIAL_SETUP
          };
          setTrips([trip, ...trips]);
      }
      setIsModalOpen(false);
      setNewTrip({ dest: '', startDate: '', endDate: '', accommodation: '', cost: '', guests: '' });
  };

  const openFinancialModal = (type: 'Accommodation' | 'Transport' | 'Food', trip: ScheduledTrip) => {
      setEditingTrip(trip);
      setTempFinancial(trip.financialSetup || DEFAULT_FINANCIAL_SETUP);
      setFinancialModal(type);
  };

  const saveFinancial = () => {
      if (editingTrip) {
          setTrips(prev => prev.map(t => t.id === editingTrip.id ? { ...t, financialSetup: tempFinancial } : t));
      }
      setFinancialModal(null);
      setEditingTrip(null);
  };

  // Real Expenses Management
  const openExpenseModal = (trip: ScheduledTrip) => {
      setEditingTrip(trip);
      setExpenseModalOpen(true);
      setNewExpense({ category: 'Alimentação', description: '', realAmount: 0 });
  };

  const addExpense = () => {
      if (editingTrip && newExpense.realAmount) {
          const expenseItem: Expense = {
              id: Date.now().toString(),
              category: newExpense.category as any,
              description: newExpense.description || newExpense.category as string,
              plannedAmount: 0,
              realAmount: newExpense.realAmount,
              date: new Date().toISOString()
          };
          
          setTrips(prev => prev.map(t => t.id === editingTrip.id ? {
              ...t,
              expenses: [...(t.expenses || []), expenseItem]
          } : t));
          
          setExpenseModalOpen(false);
          setEditingTrip(null);
      }
  };

  return (
    <div className="h-full w-full p-6 pt-32 md:pt-40 overflow-y-auto no-scrollbar">
      <div className="w-full max-w-2xl mx-auto pb-32">
        
        <div className="mb-6 glass-panel p-6 rounded-2xl bg-gradient-to-r from-slate-900 to-slate-800 border-l-4 border-l-[var(--color-primary-blue)] shadow-xl flex items-center justify-between">
            <div className="flex items-center gap-4">
                <div className="p-2 bg-[var(--color-primary-blue)] rounded-xl text-white shadow-lg">
                    <Calendar size={24} />
                </div>
                <div>
                    <h2 className="text-2xl font-black text-white tracking-tight leading-none">Viagens Agendadas</h2>
                    <p className="text-slate-300 text-sm mt-1">Gerenciamento Financeiro & Logística v12.</p>
                </div>
            </div>
            <button 
                onClick={() => setIsModalOpen(true)}
                className="p-3 bg-white/10 hover:bg-white/20 text-white rounded-xl transition-all border border-white/10 backdrop-blur-md"
                title="Adicionar Viagem Manual"
            >
                <Plus size={20} />
            </button>
        </div>
        
        <div className="flex flex-col gap-4">
            {trips.length === 0 && (
                <div className="text-center py-10 opacity-50 text-white">
                    Nenhuma viagem agendada. Clique em + para começar.
                </div>
            )}
            {trips.map((t) => {
                const status = getTripStatus(t.startDate, t.endDate, t.dateDisplay);
                
                // Financial Calcs
                const fin = t.financialSetup || DEFAULT_FINANCIAL_SETUP;
                const days = calculateDays(t.startDate, t.endDate);
                
                const accPerPerson = fin.accommodation.totalCost / (fin.accommodation.payingGuests || 1);
                const transPerPerson = fin.transport.totalCost / (fin.transport.payingGuests || 1);
                const foodTotal = fin.food.dailyBudgetPerPerson * days; 
                const budgetTotal = accPerPerson + transPerPerson + foodTotal + fin.extras.totalBudget;
                
                const realSpent = t.expenses?.reduce((acc, curr) => acc + (curr.realAmount || 0), 0) || 0;
                const budgetPercent = budgetTotal > 0 ? Math.min((realSpent / budgetTotal) * 100, 100) : 0;

                return (
                <div key={t.id} onClick={() => toggleExpand(t.id)} className={`glass-panel p-3 rounded-2xl bg-white border border-white/60 shadow-sm hover:shadow-md transition-all group cursor-pointer`}>
                    <div className="flex items-center gap-4">
                        <div className="w-20 h-20 shrink-0">
                            <TripImage src={t.img} alt={t.dest} />
                        </div>
                        <div className="flex-1 min-w-0 py-1">
                            <div className="flex justify-between items-start">
                                <div>
                                    <h3 className="font-black text-slate-800 text-lg truncate leading-tight">{t.dest}</h3>
                                    <div className="flex items-center gap-2 text-slate-500 font-bold text-xs mt-1">
                                        <Calendar size={12} className="text-[var(--color-primary-blue)]" />
                                        {t.dateDisplay} • {days} dias
                                    </div>
                                </div>
                                <div className="flex items-center gap-2">
                                    <span className={`hidden md:inline-block px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${getStatusColor(status)}`}>
                                        {status}
                                    </span>
                                    <button 
                                        onClick={(e) => handleRemove(t.id, e)}
                                        className="p-1.5 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                                    >
                                        <Trash2 size={14} />
                                    </button>
                                </div>
                            </div>
                            {!expandedTripId && (
                                <div className="flex items-center gap-3 mt-2">
                                    <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-full flex items-center gap-1">
                                        <Wallet size={10} /> Orçado: R$ {budgetTotal.toFixed(0)}
                                    </span>
                                    {realSpent > 0 && (
                                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${realSpent > budgetTotal ? 'bg-red-100 text-red-600' : 'bg-green-100 text-green-600'}`}>
                                           <Receipt size={10} /> Gasto: R$ {realSpent.toFixed(0)}
                                        </span>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Expanded Details */}
                    {expandedTripId === t.id && (
                        <div className="mt-4 pt-4 border-t border-slate-100 pl-1 animate-in slide-in-from-top-2">
                            
                            {/* BUTTON TO RE-OPEN PLANNER (THE FIX) */}
                            <div className="mb-4">
                                <button 
                                    onClick={(e) => { e.stopPropagation(); if(onCreateItinerary) onCreateItinerary(t); }}
                                    className="w-full py-3 bg-gradient-to-r from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] text-white font-bold rounded-xl shadow-lg hover:scale-[1.01] transition-all flex items-center justify-center gap-2"
                                >
                                    <Pencil size={18} /> 
                                    {t.summary ? 'Abrir Roteiro Completo' : 'Criar Roteiro com IA'}
                                </button>
                            </div>

                            {/* Financial Status Bar */}
                            <div className="mb-4">
                                <div className="flex justify-between text-[10px] font-bold text-slate-400 uppercase mb-1">
                                    <span>Consumido</span>
                                    <span>{budgetPercent.toFixed(0)}%</span>
                                </div>
                                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                                    <div className={`h-full ${realSpent > budgetTotal ? 'bg-red-500' : 'bg-green-500'}`} style={{ width: `${budgetPercent}%` }}></div>
                                </div>
                            </div>

                            <h4 className="text-sm font-black text-slate-700 mb-3 flex items-center gap-2">
                                <Calculator size={16} className="text-[var(--color-primary-blue)]"/> Planejamento (Antes)
                            </h4>

                            <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-4">
                                {/* Card Hospedagem */}
                                <div onClick={(e) => {e.stopPropagation(); openFinancialModal('Accommodation', t)}} className="bg-slate-50 hover:bg-blue-50 p-3 rounded-xl border border-slate-200 hover:border-blue-200 cursor-pointer transition-all">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><BedDouble size={12}/> Hospedagem</span>
                                    </div>
                                    <div className="font-bold text-slate-800">R$ {fin.accommodation.totalCost}</div>
                                </div>

                                {/* Card Transporte */}
                                <div onClick={(e) => {e.stopPropagation(); openFinancialModal('Transport', t)}} className="bg-slate-50 hover:bg-blue-50 p-3 rounded-xl border border-slate-200 hover:border-blue-200 cursor-pointer transition-all">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><Plane size={12}/> Transporte</span>
                                    </div>
                                    <div className="font-bold text-slate-800">R$ {fin.transport.totalCost}</div>
                                </div>

                                {/* Card Alimentação */}
                                <div onClick={(e) => {e.stopPropagation(); openFinancialModal('Food', t)}} className="bg-slate-50 hover:bg-blue-50 p-3 rounded-xl border border-slate-200 hover:border-blue-200 cursor-pointer transition-all">
                                    <div className="flex justify-between items-center mb-1">
                                        <span className="text-[10px] font-bold text-slate-400 uppercase flex items-center gap-1"><Utensils size={12}/> Alimentação</span>
                                    </div>
                                    <div className="font-bold text-slate-800">R$ {foodTotal}</div>
                                </div>
                            </div>
                            
                            <h4 className="text-sm font-black text-slate-700 mb-3 flex items-center justify-between">
                                <span className="flex items-center gap-2"><Wallet size={16} className="text-green-600"/> Gastos Reais (Durante)</span>
                                <button 
                                    onClick={(e) => { e.stopPropagation(); openExpenseModal(t); }}
                                    className="text-[10px] bg-green-100 text-green-700 px-2 py-1 rounded font-bold hover:bg-green-200 transition-colors"
                                >
                                    + Lançar Gasto
                                </button>
                            </h4>
                            
                            <div className="mb-4 space-y-2">
                                {t.expenses && t.expenses.length > 0 ? (
                                    t.expenses.map((exp, i) => (
                                        <div key={i} className="flex justify-between items-center text-sm bg-slate-50 p-2 rounded-lg border border-slate-100">
                                            <span className="text-slate-600">{exp.description} <span className="text-slate-400 text-xs">({exp.category})</span></span>
                                            <span className="font-bold text-slate-800">R$ {exp.realAmount?.toFixed(2)}</span>
                                        </div>
                                    ))
                                ) : (
                                    <p className="text-xs text-slate-400 italic pl-1">Nenhum gasto lançado ainda.</p>
                                )}
                            </div>
                        </div>
                    )}
                </div>
                );
            })}
        </div>
      </div>

      {financialModal && (
           <div className="fixed inset-0 z-[110] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
               <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                   <div className="p-5 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                       <h3 className="text-lg font-black text-slate-800 flex items-center gap-2">
                           {financialModal === 'Accommodation' && <><BedDouble size={20}/> Detalhes da Hospedagem</>}
                           {financialModal === 'Transport' && <><Plane size={20}/> Detalhes do Transporte</>}
                           {financialModal === 'Food' && <><Utensils size={20}/> Meta de Alimentação</>}
                       </h3>
                       <button onClick={() => setFinancialModal(null)}><X size={24} className="text-slate-400" /></button>
                   </div>
                   
                   <div className="p-6 space-y-5 text-slate-800">
                       {financialModal === 'Accommodation' && (
                           <>
                               <div>
                                   <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Valor TOTAL (R$)</label>
                                   <input type="number" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg" value={tempFinancial.accommodation.totalCost} onChange={e => setTempFinancial({...tempFinancial, accommodation: {...tempFinancial.accommodation, totalCost: parseFloat(e.target.value) || 0}})} />
                               </div>
                               <div>
                                   <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Dividir entre quantas pessoas?</label>
                                   <div className="flex items-center gap-4">
                                      <input type="number" className="w-20 p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-center" value={tempFinancial.accommodation.payingGuests} onChange={e => setTempFinancial({...tempFinancial, accommodation: {...tempFinancial.accommodation, payingGuests: parseInt(e.target.value) || 1}})} />
                                   </div>
                               </div>
                           </>
                       )}

                       {financialModal === 'Transport' && (
                           <>
                               <div>
                                   <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Custo Total (Passagem/Gasolina)</label>
                                   <input type="number" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-lg" value={tempFinancial.transport.totalCost} onChange={e => setTempFinancial({...tempFinancial, transport: {...tempFinancial.transport, totalCost: parseFloat(e.target.value) || 0}})} />
                               </div>
                           </>
                       )}

                       {financialModal === 'Food' && (
                           <>
                               <div>
                                   <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Meta por dia (por pessoa)</label>
                                   <input type="number" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold text-xl" value={tempFinancial.food.dailyBudgetPerPerson} onChange={e => setTempFinancial({...tempFinancial, food: {...tempFinancial.food, dailyBudgetPerPerson: parseFloat(e.target.value) || 0}})} />
                               </div>
                           </>
                       )}
                   </div>

                   <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                       <button onClick={() => setFinancialModal(null)} className="px-4 py-2 font-bold text-slate-500 hover:bg-slate-200 rounded-lg">Cancelar</button>
                       <button onClick={saveFinancial} className="px-6 py-2 bg-[var(--color-primary-blue)] text-white font-bold rounded-lg hover:shadow-lg">
                           Salvar Planejamento
                       </button>
                   </div>
               </div>
           </div>
      )}

      {expenseModalOpen && (
           <div className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
               <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col">
                   <div className="p-5 bg-green-50 border-b border-green-100 flex justify-between items-center text-green-800">
                       <h3 className="text-lg font-black flex items-center gap-2"><Receipt size={20}/> Novo Gasto</h3>
                       <button onClick={() => setExpenseModalOpen(false)}><X size={24} className="opacity-50 hover:opacity-100" /></button>
                   </div>
                   <div className="p-6 space-y-4 text-slate-800">
                       <div>
                           <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Valor (R$)</label>
                           <input type="number" autoFocus className="w-full p-4 bg-slate-50 border border-slate-200 rounded-xl font-black text-2xl text-slate-800 text-center" placeholder="0.00" value={newExpense.realAmount || ''} onChange={e => setNewExpense({...newExpense, realAmount: parseFloat(e.target.value)})} />
                       </div>
                       <div>
                           <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Descrição</label>
                           <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" placeholder="Ex: Almoço" value={newExpense.description} onChange={e => setNewExpense({...newExpense, description: e.target.value})} />
                       </div>
                       <div>
                           <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Categoria</label>
                           <select className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" value={newExpense.category} onChange={e => setNewExpense({...newExpense, category: e.target.value as any})}>
                               <option>Alimentação</option>
                               <option>Transporte</option>
                               <option>Passeios</option>
                               <option>Compras</option>
                               <option>Outros</option>
                           </select>
                       </div>
                       <button onClick={addExpense} className="w-full py-3 bg-green-500 text-white font-bold rounded-xl shadow-lg hover:bg-green-600 transition-all">
                           Confirmar Despesa
                       </button>
                   </div>
               </div>
           </div>
      )}

      {isModalOpen && (
          <div className="fixed inset-0 z-[100] bg-black/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
              <div className="w-full max-w-lg bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col border border-white/20">
                  <div className="p-6 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                      <h3 className="text-xl font-black text-slate-800">Nova Viagem</h3>
                      <button onClick={() => setIsModalOpen(false)}><X size={24} className="text-slate-400" /></button>
                  </div>
                  <div className="p-6 space-y-4 text-slate-800">
                      <div>
                          <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Destino</label>
                          <input className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" value={newTrip.dest} onChange={e => setNewTrip({...newTrip, dest: e.target.value})} placeholder="Ex: Paris" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                          <div className="flex flex-col">
                             <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Início (Opcional)</label>
                             <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" value={newTrip.startDate} onChange={e => setNewTrip({...newTrip, startDate: e.target.value})} />
                          </div>
                          <div className="flex flex-col">
                             <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">Fim (Opcional)</label>
                             <input type="date" className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl font-bold" value={newTrip.endDate} onChange={e => setNewTrip({...newTrip, endDate: e.target.value})} />
                          </div>
                      </div>
                      <p className="text-[10px] text-slate-400 italic">* Se deixar as datas em branco, a viagem ficará como "Planejando".</p>
                  </div>
                  <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end gap-3">
                      <button onClick={saveTrip} className="px-6 py-2 bg-[var(--color-primary-blue)] text-white font-bold rounded-lg hover:shadow-lg transition-all">
                          Confirmar
                      </button>
                  </div>
              </div>
          </div>
      )}
    </div>
  );
};
