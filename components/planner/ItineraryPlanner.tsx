
import React, { useState, useEffect, useMemo } from 'react';
import { generateItinerary, regenerateTripDay, smartEditItinerary } from '../../services/geminiService';
import { Search, MapPin, Calendar, Loader2, ExternalLink, CheckCircle, Route, TrendingUp, Car, Train, Plane, DollarSign, PieChart, ChevronRight, ChevronLeft, Users, Star, Clock, Coffee, Utensils, AlertCircle, Zap, Wrench, Backpack, CloudSun, FileText, Home, BedDouble, Pencil, Map as MapIcon, Sparkles, Share2, ChevronDown, ChevronUp, Sun, Moon, Cloud, Briefcase, Camera, Music, Heart, Bus, User, Ticket, Fuel, Wand2, Save, X, PlusCircle, ShoppingBag, Info, Store, Beer, Pill, AlertTriangle, Key, MessageSquarePlus, ArrowRight, Divide, Calculator, RefreshCw, Trash, Landmark, Palmtree, Waves, Beer as BeerIcon, Music2 } from 'lucide-react';
import { GeneratedItinerary, BudgetSummary, FinancialSetup, UserGlobalProfile, Expense } from '../../types';
import { PieChart as RePieChart, Pie, Cell, ResponsiveContainer, Tooltip as ReTooltip } from 'recharts';

interface Props {
  onSaveTrip: (trip: GeneratedItinerary) => void;
  template?: GeneratedItinerary | null;
  userProfile?: UserGlobalProfile;
}

// --- CONSTANTS ---
const DRAFT_KEY = 'roteirinho_planner_draft_v15';

const DEFAULT_FINANCIAL_SETUP: FinancialSetup = {
    accommodation: { type: 'Hotel', name: '', totalCost: 0, payingGuests: 1, isBooked: false },
    transport: { type: 'Aviao', details: '', totalCost: 0, payingGuests: 1, isBooked: false },
    food: { dailyBudgetPerPerson: 150, includeBreakfast: true },
    extras: { totalBudget: 500 }
};

// --- HELPERS ---
const cleanText = (text: string) => {
  return text
    .replace(/\*\*/g, '') 
    .replace(/\*/g, '')   
    .replace(/#/g, '')    
    .replace(/-/g, '•');
};

// Helper Inteligente para processar cada linha do roteiro (v14.3)
const processItineraryLine = (line: string) => {
    let content = cleanText(line).replace(/•/g, '').trim();
    
    // 1. Extrair Custo
    const costMatch = content.match(/\(Custo.*?:.*?R\$\s*([\d,.]+)\)/i) || content.match(/R\$\s*([\d,.]+)/i);
    let cost = null;
    if (costMatch) {
        cost = costMatch[0].replace('(', '').replace(')', '');
        // Remove o custo do texto principal para limpar
        content = content.replace(costMatch[0], '').replace('()', '').trim();
        // Limpa pontuação extra no final
        if (content.endsWith('.') || content.endsWith(',')) content = content.slice(0, -1);
    }

    // 2. Extrair Hora (se houver no inicio)
    const timeMatch = content.match(/^(\d{1,2}[:h]\d{2})/);
    let time = null;
    if (timeMatch) {
        time = timeMatch[0];
    }

    // 3. Detectar Tipo/Ícone
    const lower = content.toLowerCase();
    let type = 'neutral';
    let icon = MapPin;
    
    if (lower.includes('manhã') || line.includes('🌅')) { type = 'morning'; icon = Sun; }
    else if (lower.includes('tarde') || line.includes('☀️')) { type = 'afternoon'; icon = CloudSun; }
    else if (lower.includes('noite') || line.includes('🌙')) { type = 'evening'; icon = Moon; }
    
    // Sub-categorias baseadas em palavras-chave
    if (lower.includes('uber') || lower.includes('táxi') || lower.includes('transfer') || lower.includes('carro')) icon = Car;
    if (lower.includes('voo') || lower.includes('aeroporto') || lower.includes('embarque')) icon = Plane;
    if (lower.includes('praia') || lower.includes('mar') || lower.includes('areia')) icon = Waves;
    if (lower.includes('almoço') || lower.includes('jantar') || lower.includes('restaurante') || lower.includes('comer')) icon = Utensils;
    if (lower.includes('museu') || lower.includes('históric') || lower.includes('igreja')) icon = Landmark;
    if (lower.includes('hotel') || lower.includes('check-in') || lower.includes('hospedagem')) icon = BedDouble;
    if (lower.includes('bar') || lower.includes('festa') || lower.includes('pub')) icon = BeerIcon;

    return { content, cost, time, type, icon };
};

const parseItineraryToDays = (text: string) => {
  const dayRegex = /(?:##\s*|\*\*\s*)?(?:Dia|Day)\s+(\d+)[:\s-]*(?:.*?)(?:\n|$)/gi;
  
  let intro = "";
  let days: {day: string, title: string, content: string, fullText: string}[] = [];
  let matches = [];
  let match;

  while ((match = dayRegex.exec(text)) !== null) {
      matches.push({ index: match.index, dayNum: match[1], fullMatch: match[0] });
  }

  if (matches.length > 0) {
      intro = text.substring(0, matches[0].index).trim();
      for (let i = 0; i < matches.length; i++) {
          const current = matches[i];
          const next = matches[i+1];
          const startContent = current.index + current.fullMatch.length;
          const endContent = next ? next.index : text.length;
          const rawContent = text.substring(startContent, endContent).trim();
          const fullText = text.substring(current.index, endContent);
          
          let title = current.fullMatch.replace(/##/g, '').replace(/\*\*/g, '').trim();
          title = title.replace(/^(Dia|Day)\s+\d+[:\s-]*/i, '').trim();
          
          if (!title && rawContent) {
              const lines = rawContent.split('\n');
              title = lines[0];
          }
          if (!title) title = `Exploração do Dia ${current.dayNum}`;

          days.push({ day: current.dayNum, title: cleanText(title), content: cleanText(rawContent), fullText });
      }
  } else {
      intro = text;
  }
  
  return { intro: cleanText(intro), days };
};

// --- FINANCIAL CARD COMPONENT ---
const FinancialCardInteractive = ({ budget, setBudget, travelersCount, duration }: { budget: BudgetSummary, setBudget: (b: BudgetSummary) => void, travelersCount: number, duration: number }) => {
    const [editingItem, setEditingItem] = useState<Expense | null>(null);
    
    // Edit State
    const [editTotalValue, setEditTotalValue] = useState<string>('');
    const [editSplit, setEditSplit] = useState(true);
    
    // Transport Specific Split (Arrival vs Local)
    const [transportArrival, setTransportArrival] = useState<string>('');
    const [transportLocal, setTransportLocal] = useState<string>('');

    // Food Specific
    const [foodDaily, setFoodDaily] = useState<string>('');

    const openEdit = (item: Expense) => {
        setEditingItem(item);
        setEditSplit(travelersCount > 1);
        
        if (item.category === 'Transporte') {
            const total = item.plannedAmount * (travelersCount > 1 ? travelersCount : 1); 
            const arrival = total * 0.7;
            const local = total * 0.3;
            setTransportArrival(arrival > 0 ? arrival.toString() : '');
            setTransportLocal(local > 0 ? local.toString() : '');
            setEditTotalValue(total > 0 ? total.toString() : '');
        } else if (item.category === 'Alimentação') {
            // Reverse calculate daily
            const total = item.plannedAmount; // Total Food Budget stored
            const daily = total / (duration || 1) / (travelersCount || 1);
            setFoodDaily(daily > 0 ? daily.toFixed(0) : '');
            setEditTotalValue(total > 0 ? total.toString() : '');
        } else {
            const val = item.plannedAmount * (travelersCount > 1 ? travelersCount : 1);
            setEditTotalValue(val > 0 ? val.toString() : '');
        }
    };

    const handleSaveEdit = () => {
        if (!editingItem) return;

        let finalTotal = 0;
        let finalPerPerson = 0;

        if (editingItem.category === 'Transporte') {
            const valArrival = parseFloat(transportArrival) || 0;
            const valLocal = parseFloat(transportLocal) || 0;
            finalTotal = valArrival + valLocal;
            finalPerPerson = travelersCount > 1 && editSplit ? finalTotal / travelersCount : finalTotal;
        } else if (editingItem.category === 'Alimentação') {
            const daily = parseFloat(foodDaily) || 0;
            finalTotal = daily * (duration || 1) * (travelersCount || 1);
            finalPerPerson = finalTotal; // We store total here to keep chart correct
        } else {
            const valTotal = parseFloat(editTotalValue) || 0;
            finalTotal = valTotal;
            finalPerPerson = travelersCount > 1 && editSplit ? finalTotal / travelersCount : finalTotal;
        }

        // Update Expense
        const newExpenses = budget.expenses.map(e => e.id === editingItem.id ? { ...e, plannedAmount: finalPerPerson } : e);
        const newTotal = newExpenses.reduce((acc, curr) => acc + curr.plannedAmount, 0);
        
        setBudget({ ...budget, expenses: newExpenses, totalPlanned: newTotal });
        setEditingItem(null);
    };

    const handleAddCategory = () => {
        const newId = Date.now().toString();
        const newExp: Expense = { id: newId, category: 'Outros', description: 'Novo Custo', plannedAmount: 0 };
        setBudget({ 
            ...budget, 
            expenses: [...budget.expenses, newExp],
            totalPlanned: budget.totalPlanned 
        });
        setTimeout(() => openEdit(newExp), 100);
    };

    const chartData = budget.expenses.map(e => ({ name: e.category.substring(0, 10), value: e.plannedAmount }));
    const COLORS = ['#3A7BFF', '#8B4DFF', '#FBBF24', '#10B981', '#EC4899', '#6366F1'];

    const getDisplayValue = () => {
        if (editingItem?.category === 'Alimentação') {
            return (parseFloat(foodDaily) || 0).toFixed(0);
        }

        const valArrival = parseFloat(transportArrival) || 0;
        const valLocal = parseFloat(transportLocal) || 0;
        const valTotal = parseFloat(editTotalValue) || 0;
        
        const rawTotal = editingItem?.category === 'Transporte' ? (valArrival + valLocal) : valTotal;
        
        if (editSplit && travelersCount > 1) {
            return (rawTotal / travelersCount).toFixed(0);
        }
        return rawTotal.toFixed(0);
    };

    return (
        <>
        <div className="glass-panel p-6 rounded-3xl bg-white/90 shadow-xl border-l-4 border-emerald-400 mb-8 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex justify-between items-center mb-6">
                 <div>
                    <h3 className="text-xl font-black text-slate-800 flex items-center gap-2">
                        <DollarSign className="text-emerald-500" fill="currentColor" /> Planejamento Financeiro
                    </h3>
                    <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-1"><Pencil size={10}/> Toque nos valores para editar</p>
                 </div>
                 <div className="text-right">
                    <span className="text-xs font-bold text-slate-400 uppercase block">Total Estimado</span>
                    <span className="text-2xl font-black text-emerald-600">R$ {budget.totalPlanned.toFixed(0)}</span>
                 </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {/* CHART */}
                <div className="h-48 relative hidden md:block">
                    <ResponsiveContainer width="100%" height="100%">
                        <RePieChart>
                            <Pie data={chartData} innerRadius={40} outerRadius={70} paddingAngle={5} dataKey="value">
                                {chartData.map((entry, index) => (
                                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                                ))}
                            </Pie>
                            <ReTooltip formatter={(value: number) => `R$ ${value.toFixed(0)}`} />
                        </RePieChart>
                    </ResponsiveContainer>
                    <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                        <span className="text-xs font-bold text-slate-400">Distribuição</span>
                    </div>
                </div>

                {/* CARDS LIST */}
                <div className="md:col-span-2 grid grid-cols-2 gap-3">
                    {budget.expenses.map((item) => (
                        <div 
                            key={item.id} 
                            onClick={() => openEdit(item)}
                            className="bg-slate-50 p-3 rounded-xl border border-slate-200 hover:border-blue-300 transition-all group relative cursor-pointer hover:bg-blue-50"
                        >
                            <div className="text-[10px] font-bold text-slate-400 uppercase mb-1 flex justify-between">
                                {item.category}
                                <Pencil size={10} className="opacity-0 group-hover:opacity-100" />
                            </div>
                            <div className="font-bold text-slate-700 text-lg flex items-center gap-1">
                                <span className="text-xs text-slate-400">R$</span>
                                {item.plannedAmount.toFixed(0)}
                            </div>
                            <div className="text-xs text-slate-500 truncate">{item.description}</div>
                        </div>
                    ))}
                    
                    {/* ADD BUTTON */}
                    <button 
                        onClick={handleAddCategory}
                        className="bg-white p-3 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-400 hover:bg-blue-50 transition-all flex flex-col items-center justify-center text-slate-400 hover:text-blue-500 gap-1"
                    >
                        <PlusCircle size={20} />
                        <span className="text-xs font-bold uppercase">Adicionar Custo</span>
                    </button>
                </div>
            </div>
        </div>

        {/* EDIT MODAL */}
        {editingItem && (
            <div className="fixed inset-0 z-[150] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 animate-in fade-in zoom-in-95">
                <div className="w-full max-w-sm bg-white rounded-3xl shadow-2xl overflow-hidden">
                    <div className="p-5 bg-slate-50 border-b border-slate-100 flex justify-between items-center">
                        <h3 className="font-bold text-slate-800 flex items-center gap-2">
                            {editingItem.category === 'Hospedagem' && <BedDouble size={18} className="text-blue-500"/>}
                            {editingItem.category === 'Transporte' && <Plane size={18} className="text-orange-500"/>}
                            {editingItem.category === 'Alimentação' && <Utensils size={18} className="text-green-500"/>}
                            Editar {editingItem.category}
                        </h3>
                        <button onClick={() => setEditingItem(null)}><X size={20} className="text-slate-400 hover:text-slate-600"/></button>
                    </div>
                    
                    <div className="p-6 space-y-6">
                        
                        {/* INPUTS ESPECIFICOS */}
                        {editingItem.category === 'Transporte' ? (
                            <div className="space-y-4">
                                <div className="bg-blue-50 p-3 rounded-xl border border-blue-100">
                                    <label className="text-[10px] font-bold text-blue-600 uppercase block mb-1">✈️ Chegada (Voo/Ônibus)</label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-blue-400 font-bold">R$</span>
                                        <input type="number" className="bg-transparent w-full text-lg font-bold text-blue-900 outline-none" value={transportArrival} onChange={e => setTransportArrival(e.target.value)} placeholder="0" />
                                    </div>
                                    <p className="text-[10px] text-blue-400 mt-1">Valor total das passagens</p>
                                </div>

                                <div className="bg-orange-50 p-3 rounded-xl border border-orange-100">
                                    <label className="text-[10px] font-bold text-orange-600 uppercase block mb-1">🚕 Local (Uber/Metrô)</label>
                                    <div className="flex items-center gap-2">
                                        <span className="text-orange-400 font-bold">R$</span>
                                        <input type="number" className="bg-transparent w-full text-lg font-bold text-orange-900 outline-none" value={transportLocal} onChange={e => setTransportLocal(e.target.value)} placeholder="0" />
                                    </div>
                                    <p className="text-[10px] text-orange-400 mt-1">Estimativa para rodar na cidade</p>
                                </div>
                            </div>
                        ) : editingItem.category === 'Alimentação' ? (
                            // ALIMENTAÇÃO - LÓGICA DIÁRIA
                            <div className="space-y-4">
                                 <div className="bg-green-50 p-4 rounded-xl border border-green-100">
                                    <label className="text-xs font-bold text-green-700 uppercase block mb-1">Quanto gastar por dia?</label>
                                    <div className="flex items-center gap-2 border-b border-green-200 pb-2">
                                        <span className="text-green-500 font-bold text-xl">R$</span>
                                        <input 
                                            type="number" 
                                            className="bg-transparent w-full text-3xl font-black text-green-800 outline-none" 
                                            value={foodDaily} 
                                            onChange={e => setFoodDaily(e.target.value)} 
                                            placeholder="150" 
                                            autoFocus
                                        />
                                    </div>
                                    <p className="text-[10px] text-green-600 mt-2 flex justify-between">
                                        <span>{travelersCount} pessoa(s)</span>
                                        <span>x {duration} dias</span>
                                    </p>
                                </div>
                            </div>
                        ) : (
                            // PADRÃO (TOTAL)
                            <div>
                                <label className="text-xs font-bold text-slate-500 uppercase ml-1 mb-1 block">
                                    {editingItem.category === 'Hospedagem' ? 'Valor TOTAL da Reserva' : 'Valor Total Previsto'}
                                </label>
                                <div className="relative">
                                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400 font-bold">R$</span>
                                    <input 
                                        type="number" 
                                        autoFocus
                                        className="w-full pl-10 p-4 bg-slate-50 border border-slate-200 rounded-xl text-2xl font-black text-slate-800 focus:ring-2 focus:ring-blue-500/20 outline-none"
                                        value={editTotalValue}
                                        onChange={e => setEditTotalValue(e.target.value)}
                                        placeholder="0"
                                    />
                                </div>
                            </div>
                        )}

                        {/* SPLIT TOGGLE (Not for Food, Food is calc by logic) */}
                        {travelersCount > 1 && editingItem.category !== 'Alimentação' && (
                            <div className="bg-slate-100 p-3 rounded-xl flex items-center justify-between">
                                <div className="flex items-center gap-2">
                                    <Users size={16} className="text-slate-500" />
                                    <span className="text-sm font-bold text-slate-600">Dividir por {travelersCount} pessoas?</span>
                                </div>
                                <input 
                                    type="checkbox" 
                                    checked={editSplit} 
                                    onChange={e => setEditSplit(e.target.checked)}
                                    className="w-5 h-5 accent-blue-600 rounded"
                                />
                            </div>
                        )}

                        {/* RESULT PREVIEW */}
                        {editingItem.category === 'Alimentação' ? (
                            <div className="bg-emerald-50 p-4 rounded-xl text-center border border-emerald-100">
                                <span className="text-[10px] font-bold text-emerald-600 uppercase block mb-1">Total da Viagem</span>
                                <span className="text-3xl font-black text-emerald-700">
                                    R$ {((parseFloat(foodDaily) || 0) * duration * travelersCount).toFixed(0)}
                                </span>
                                <p className="text-[10px] text-emerald-500 mt-1">Orçamento total para o grupo</p>
                            </div>
                        ) : (
                            <div className="bg-emerald-50 p-4 rounded-xl text-center border border-emerald-100">
                                <span className="text-[10px] font-bold text-emerald-600 uppercase block mb-1">Seu custo individual</span>
                                <span className="text-3xl font-black text-emerald-700">
                                    R$ {getDisplayValue()}
                                </span>
                            </div>
                        )}

                        <button onClick={handleSaveEdit} className="w-full py-3 bg-[var(--color-primary-blue)] text-white font-bold rounded-xl shadow-lg">
                            Salvar Alteração
                        </button>
                    </div>
                </div>
            </div>
        )}
        </>
    );
};

// --- MAIN PLANNER COMPONENT ---
export const ItineraryPlanner: React.FC<Props> = ({ onSaveTrip, template, userProfile }) => {
  // WIZARD STATE
  const [step, setStep] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [itinerary, setItinerary] = useState<GeneratedItinerary | null>(template || null);
  const [isDraftLoaded, setIsDraftLoaded] = useState(false);
  
  // FEEDBACK UI STATE
  const [showSuccessToast, setShowSuccessToast] = useState(false);
  
  // LOGISTICS FORMS
  const [destination, setDestination] = useState('');
  const [dates, setDates] = useState({ start: '', end: '' }); 
  const [duration, setDuration] = useState(5);
  const [travelers, setTravelers] = useState({ type: 'Solo', count: 1 });
  const [budgetLevel, setBudgetLevel] = useState('Moderado');
  const [vibe, setVibe] = useState<string[]>([]);
  
  // V13 Logistics
  const [transportMode, setTransportMode] = useState<string[]>([]); 
  const [flightDetails, setFlightDetails] = useState({ arrivalTime: '', departureTime: '', arrivalDate: '', departureDate: '', skip: false });
  const [carDetails, setCarDetails] = useState({ type: 'Próprio', kmPerLiter: 10, fuelPrice: 6.00, rentalDaily: 120 });
  const [baseAddress, setBaseAddress] = useState('');

  // REGENERATE DAY STATE
  const [regeneratingDay, setRegeneratingDay] = useState<{index: number, dayTitle: string, currentContent: string} | null>(null);
  const [regeneratePrompt, setRegeneratePrompt] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);

  // COPILOT STATE
  const [copilotInput, setCopilotInput] = useState("");
  const [isCopilotLoading, setIsCopilotLoading] = useState(false);

  // HELPER: Trigger Toast
  const triggerSuccess = () => {
      setShowSuccessToast(true);
      setTimeout(() => setShowSuccessToast(false), 3000);
  };

  // --- AUTO-SAVE / LOAD DRAFT ---
  useEffect(() => {
      // 1. Se um template foi passado (Edição ou Roteiro Pronto), ele tem prioridade.
      if (template) {
          setItinerary(template);
          setDestination(template.title.replace('Roteiro para ', ''));
          // Reset draft flag so we don't confuse UI
          setIsDraftLoaded(false);
          return;
      }

      // 2. Se não tem template, tenta carregar o rascunho do localStorage.
      const savedDraft = localStorage.getItem(DRAFT_KEY);
      if (savedDraft) {
          try {
              const data = JSON.parse(savedDraft);
              if (data) {
                  setDestination(data.destination || '');
                  setDates(data.dates || { start: '', end: '' });
                  setDuration(data.duration || 5);
                  setTravelers(data.travelers || { type: 'Solo', count: 1 });
                  setBudgetLevel(data.budgetLevel || 'Moderado');
                  setVibe(data.vibe || []);
                  setTransportMode(data.transportMode || []);
                  setFlightDetails(data.flightDetails || { arrivalTime: '', departureTime: '', arrivalDate: '', departureDate: '', skip: false });
                  setCarDetails(data.carDetails || { type: 'Próprio', kmPerLiter: 10, fuelPrice: 6.00, rentalDaily: 120 });
                  setBaseAddress(data.baseAddress || '');
                  setStep(data.step || 0);
                  
                  if (data.itinerary) {
                      setItinerary(data.itinerary);
                  }
                  setIsDraftLoaded(true);
                  // Remove flag after 3 seconds
                  setTimeout(() => setIsDraftLoaded(false), 3000);
              }
          } catch (e) {
              console.error("Erro ao carregar rascunho", e);
          }
      }
  }, [template]);

  // Save Draft on Any Change
  useEffect(() => {
      // Don't save if we are just looking at a template (unless modified, but keep simple for now)
      // Or save everything as "Current Session"
      const draftData = {
          step,
          destination,
          dates,
          duration,
          travelers,
          budgetLevel,
          vibe,
          transportMode,
          flightDetails,
          carDetails,
          baseAddress,
          itinerary
      };
      localStorage.setItem(DRAFT_KEY, JSON.stringify(draftData));
  }, [step, destination, dates, duration, travelers, budgetLevel, vibe, transportMode, flightDetails, carDetails, baseAddress, itinerary]);

  const clearDraft = () => {
      localStorage.removeItem(DRAFT_KEY);
      setItinerary(null);
      setStep(0);
      setDestination('');
      setDates({ start: '', end: '' });
      setDuration(5);
      setTravelers({ type: 'Solo', count: 1 });
      // Reset other fields if needed
      setIsDraftLoaded(false);
  };

  // --- HANDLERS ---
  const handlePlan = async () => {
    if (!destination) return;
    setIsLoading(true);
    
    // LOGIC V13: Build Prompt
    let logisticInfo = "";
    if (transportMode.includes('Aviao')) {
        if (flightDetails.skip) {
            logisticInfo += `\n- Voo: Horários indefinidos (ASSUMA Chegada 10h / Saída 17h para gerar roteiro).`;
        } else {
            logisticInfo += `\n- Voo Chegada: ${flightDetails.arrivalDate} às ${flightDetails.arrivalTime}.`;
            logisticInfo += `\n- Voo Saída: ${flightDetails.departureDate} às ${flightDetails.departureTime}.`;
            logisticInfo += `\n(REGRA CRÍTICA: O roteiro DEVE começar APÓS a chegada e terminar ANTES da saída).`;
        }
    }
    
    if (transportMode.includes('Carro')) {
        if (carDetails.type === 'Próprio') {
            logisticInfo += `\n- Carro Próprio: Saindo de ${userProfile?.baseCity || 'Origem'}. Consumo ${carDetails.kmPerLiter}km/L, Gasolina R$ ${carDetails.fuelPrice}.`;
        } else {
            logisticInfo += `\n- Carro Alugado: Diária R$ ${carDetails.rentalDaily}. Consumo ${carDetails.kmPerLiter}km/L.`;
        }
    }
    
    if (baseAddress) {
        logisticInfo += `\n- Base/Hospedagem: ${baseAddress}. (Inclua seção "Dicas da Vizinhança").`;
    }

    const prompt = `
      Crie um roteiro de viagem DETALHADO para ${destination}.
      Duração: ${duration} dias.
      Estilo: ${vibe.join(', ')}.
      Orçamento: ${budgetLevel} (Respeite estritamente as restrições de preço deste nível).
      Companhia: ${travelers.type} (${travelers.count} pessoas).
      
      LOGÍSTICA REAL (Use para cálculos e horários):
      ${logisticInfo}
      
      Custos devem ser divididos por ${travelers.count} pessoas quando aplicável (gasolina, airbnb).
    `;

    try {
      const result = await generateItinerary(prompt);
      setItinerary({
          ...result,
          title: `Roteiro para ${destination}`,
          dates: dates.start && dates.end ? `${new Date(dates.start).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})} - ${new Date(dates.end).toLocaleDateString('pt-BR', {day:'2-digit', month:'short'})}` : 'Datas a definir',
          startDate: dates.start,
          endDate: dates.end
      });
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRegenerateDaySubmit = async () => {
      if (!regeneratingDay || !itinerary || !regeneratePrompt.trim()) return;
      setIsRegenerating(true);
      try {
          const newContent = await regenerateTripDay(regeneratingDay.dayTitle, regeneratingDay.currentContent, regeneratePrompt, destination);
          const { days } = parseItineraryToDays(itinerary.summary);
          const targetDay = days[regeneratingDay.index];
          if (targetDay) {
              const newSummary = itinerary.summary.replace(targetDay.content, newContent);
              setItinerary({ ...itinerary, summary: newSummary });
              triggerSuccess(); // FEEDBACK POSITIVO
          }
      } catch (e) {
          console.error(e);
      } finally {
          setIsRegenerating(false);
          setRegeneratingDay(null);
          setRegeneratePrompt("");
      }
  };

  const handleCopilotEdit = async () => {
      if (!itinerary || !copilotInput.trim()) return;
      setIsCopilotLoading(true);
      try {
          const updated = await smartEditItinerary(itinerary, copilotInput);
          setItinerary(updated);
          setCopilotInput("");
          triggerSuccess(); // FEEDBACK POSITIVO
      } catch (e) {
          console.error(e);
      } finally {
          setIsCopilotLoading(false);
      }
  };

  const handleSaveAndClear = () => {
      if (itinerary) {
          onSaveTrip(itinerary);
          clearDraft(); // Optional: Clear draft after saving to scheduled
      }
  };

  // --- WIZARD RENDERERS ---
  const toggleTransport = (mode: string) => {
      setTransportMode(prev => prev.includes(mode) ? prev.filter(m => m !== mode) : [...prev, mode]);
  };

  const renderWizardStep = () => {
      switch(step) {
          case 0: // DESTINATION
            return (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-8">
                    <h3 className="text-2xl font-black text-slate-800">Para onde vamos? 🌎</h3>
                    <div className="relative group">
                        <MapPin className="absolute left-4 top-3.5 text-[var(--color-primary-blue)]" size={20} />
                        <input 
                            autoFocus
                            className="w-full pl-12 p-4 text-lg font-bold bg-white border-2 border-slate-200 rounded-2xl focus:border-[var(--color-primary-blue)] focus:ring-4 focus:ring-blue-500/10 outline-none transition-all"
                            placeholder="Ex: Jericoacoara, CE"
                            value={destination}
                            onChange={e => setDestination(e.target.value)}
                            onKeyDown={e => e.key === 'Enter' && destination && setStep(1)}
                        />
                    </div>
                </div>
            );
          case 1: // DATES & DURATION
            return (
                <div className="space-y-4 animate-in fade-in slide-in-from-right-8">
                    <h3 className="text-2xl font-black text-slate-800">Quando será a trip? 📅</h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                         <div className="space-y-1">
                             <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Início (Opcional)</label>
                             <input type="date" className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm" value={dates.start} onChange={e => setDates({...dates, start: e.target.value})} />
                         </div>
                         <div className="space-y-1">
                             <label className="text-[10px] font-bold text-slate-500 uppercase ml-1">Fim (Opcional)</label>
                             <input type="date" className="w-full p-3 bg-white border-2 border-slate-200 rounded-xl font-bold text-sm" value={dates.end} onChange={e => setDates({...dates, end: e.target.value})} />
                         </div>
                    </div>
                    <div className="pt-3 border-t border-slate-100">
                        <label className="text-xs font-bold text-slate-700 mb-2 block">Ou defina a duração em dias:</label>
                        <div className="flex items-center gap-3">
                            <button onClick={() => setDuration(Math.max(1, duration - 1))} className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-lg text-slate-600">-</button>
                            <span className="text-2xl font-black text-[var(--color-primary-blue)] w-12 text-center">{duration}</span>
                            <button onClick={() => setDuration(duration + 1)} className="w-10 h-10 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center font-bold text-lg text-slate-600">+</button>
                        </div>
                    </div>
                </div>
            );
          case 2: // COMPANIONS (REDUCED SIZE)
             return (
                 <div className="space-y-3 animate-in fade-in slide-in-from-right-8">
                     <h3 className="text-xl font-black text-slate-800">Quem vai junto? 👥</h3>
                     <div className="grid grid-cols-2 gap-2">
                         {['Solo', 'Casal', 'Família', 'Amigos'].map(type => (
                             <button
                                key={type}
                                onClick={() => {
                                    setTravelers({...travelers, type});
                                    if(type === 'Solo') setTravelers({type, count: 1});
                                    if(type === 'Casal') setTravelers({type, count: 2});
                                }}
                                className={`p-3 rounded-xl border-2 transition-all flex flex-col items-center gap-1 ${travelers.type === type ? 'border-[var(--color-primary-blue)] bg-blue-50 text-[var(--color-primary-blue)]' : 'border-slate-100 bg-white text-slate-500 hover:border-slate-200'}`}
                             >
                                {type === 'Solo' && <User size={20} />}
                                {type === 'Casal' && <Heart size={20} />}
                                {type === 'Família' && <Home size={20} />}
                                {type === 'Amigos' && <Users size={20} />}
                                <span className="font-bold text-xs">{type}</span>
                             </button>
                         ))}
                     </div>
                     {(travelers.type === 'Família' || travelers.type === 'Amigos') && (
                         <div className="bg-amber-50 p-3 rounded-xl border border-amber-100 animate-in slide-in-from-bottom-2">
                             <label className="text-[10px] font-bold text-amber-700 mb-1 block text-center">Quantas pessoas no total?</label>
                             <div className="flex items-center gap-3 justify-center">
                                 <button onClick={() => setTravelers({...travelers, count: Math.max(1, travelers.count - 1)})} className="w-8 h-8 bg-white rounded-lg shadow-sm text-amber-600 font-bold">-</button>
                                 <span className="text-lg font-black text-amber-800">{travelers.count}</span>
                                 <button onClick={() => setTravelers({...travelers, count: travelers.count + 1})} className="w-8 h-8 bg-white rounded-lg shadow-sm text-amber-600 font-bold">+</button>
                             </div>
                             <p className="text-[9px] text-amber-600/80 mt-1 text-center font-medium">* Usaremos isso para dividir os custos.</p>
                         </div>
                     )}
                 </div>
             );
          case 3: // BUDGET
             return (
                 <div className="space-y-4 animate-in fade-in slide-in-from-right-8">
                     <h3 className="text-2xl font-black text-slate-800">Qual o orçamento? 💰</h3>
                     <div className="grid grid-cols-1 gap-2">
                         {[
                             {l: 'Econômico', d: 'Mochilão, transporte público.'},
                             {l: 'Moderado', d: 'Passeios clássicos, Uber, conforto.'},
                             {l: 'Conforto', d: 'Bons restaurantes, ingressos VIP.'},
                             {l: 'Luxo', d: 'Experiências exclusivas.'}
                         ].map(b => (
                             <button
                                key={b.l}
                                onClick={() => setBudgetLevel(b.l)}
                                className={`p-3 rounded-xl border-2 text-left transition-all ${budgetLevel === b.l ? 'border-emerald-500 bg-emerald-50' : 'border-slate-100 bg-white hover:border-slate-200'}`}
                             >
                                <div className="flex justify-between items-center mb-0.5">
                                    <span className={`font-black text-sm ${budgetLevel === b.l ? 'text-emerald-700' : 'text-slate-700'}`}>{b.l}</span>
                                    {budgetLevel === b.l && <CheckCircle className="text-emerald-500" size={16} />}
                                </div>
                                <span className="text-[10px] text-slate-500 font-medium">{b.d}</span>
                             </button>
                         ))}
                     </div>
                 </div>
             );
          case 4: // TRANSPORT
             return (
                 <div className="space-y-4 animate-in fade-in slide-in-from-right-8 pb-4">
                     <h3 className="text-2xl font-black text-slate-800">Como vamos nos mover? 🚗</h3>
                     
                     <div className="grid grid-cols-2 gap-2">
                         {[
                             { id: 'Aviao', icon: Plane, label: 'Avião' },
                             { id: 'Carro', icon: Car, label: 'Carro' },
                             { id: 'Onibus', icon: Bus, label: 'Ônibus' },
                             { id: 'Uber', icon: Car, label: 'Uber/Táxi' }
                         ].map(opt => (
                             <button
                                key={opt.id}
                                onClick={() => toggleTransport(opt.id)}
                                className={`p-3 rounded-xl border-2 flex flex-col items-center gap-1 transition-all ${transportMode.includes(opt.id) ? 'border-[var(--color-primary-blue)] bg-blue-50 text-[var(--color-primary-blue)]' : 'border-slate-100 bg-white text-slate-400 hover:border-slate-200'}`}
                             >
                                <opt.icon size={20} />
                                <span className="font-bold text-xs">{opt.label}</span>
                             </button>
                         ))}
                     </div>

                     {/* LOGISTICS FORMS */}
                     {transportMode.includes('Aviao') && (
                         <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 animate-in zoom-in-95">
                             <div className="flex justify-between items-center">
                                 <h4 className="font-bold text-slate-700 text-xs flex items-center gap-1"><Plane size={12}/> Logística Aérea</h4>
                                 <label className="flex items-center gap-1 text-[10px] text-slate-500 cursor-pointer">
                                     <input type="checkbox" checked={flightDetails.skip} onChange={e => setFlightDetails({...flightDetails, skip: e.target.checked})} />
                                     Definir depois
                                 </label>
                             </div>
                             {!flightDetails.skip && (
                                 <div className="grid grid-cols-2 gap-2">
                                     <div>
                                         <label className="text-[10px] font-bold text-slate-400 uppercase">Chegada</label>
                                         <input type="date" className="w-full p-1.5 mb-1 rounded border text-xs" value={flightDetails.arrivalDate} onChange={e => setFlightDetails({...flightDetails, arrivalDate: e.target.value})} />
                                         <input type="time" className="w-full p-1.5 rounded border text-xs" value={flightDetails.arrivalTime} onChange={e => setFlightDetails({...flightDetails, arrivalTime: e.target.value})} />
                                     </div>
                                     <div>
                                         <label className="text-[10px] font-bold text-slate-400 uppercase">Partida</label>
                                         <input type="date" className="w-full p-1.5 mb-1 rounded border text-xs" value={flightDetails.departureDate} onChange={e => setFlightDetails({...flightDetails, departureDate: e.target.value})} />
                                         <input type="time" className="w-full p-1.5 rounded border text-xs" value={flightDetails.departureTime} onChange={e => setFlightDetails({...flightDetails, departureTime: e.target.value})} />
                                     </div>
                                 </div>
                             )}
                         </div>
                     )}

                     {transportMode.includes('Carro') && (
                         <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-2 animate-in zoom-in-95">
                             <h4 className="font-bold text-slate-700 text-xs flex items-center gap-1"><Car size={12}/> Detalhes do Carro</h4>
                             <div className="flex gap-2 mb-1">
                                 <button onClick={() => setCarDetails({...carDetails, type: 'Próprio'})} className={`px-2 py-0.5 rounded text-[10px] font-bold ${carDetails.type === 'Próprio' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>Próprio</button>
                                 <button onClick={() => setCarDetails({...carDetails, type: 'Alugado'})} className={`px-2 py-0.5 rounded text-[10px] font-bold ${carDetails.type === 'Alugado' ? 'bg-blue-600 text-white' : 'bg-slate-200 text-slate-600'}`}>Alugado</button>
                             </div>
                             <div className="grid grid-cols-2 gap-2">
                                 <div>
                                     <label className="text-[10px] font-bold text-slate-400 uppercase">Km/Litro</label>
                                     <input type="number" className="w-full p-1.5 rounded border text-xs" value={carDetails.kmPerLiter || ''} onChange={e => setCarDetails({...carDetails, kmPerLiter: parseFloat(e.target.value)})} placeholder="10" />
                                 </div>
                                 <div>
                                     <label className="text-[10px] font-bold text-slate-400 uppercase">Gasolina (R$)</label>
                                     <input type="number" className="w-full p-1.5 rounded border text-xs" value={carDetails.fuelPrice || ''} onChange={e => setCarDetails({...carDetails, fuelPrice: parseFloat(e.target.value)})} placeholder="6.00" />
                                 </div>
                                 {carDetails.type === 'Alugado' && (
                                     <div className="col-span-2">
                                         <label className="text-[10px] font-bold text-slate-400 uppercase">Diária (R$)</label>
                                         <input type="number" className="w-full p-1.5 rounded border text-xs" value={carDetails.rentalDaily || ''} onChange={e => setCarDetails({...carDetails, rentalDaily: parseFloat(e.target.value)})} placeholder="120" />
                                     </div>
                                 )}
                             </div>
                         </div>
                     )}
                 </div>
             );
          case 5: // BASE & VIBE
             return (
                 <div className="space-y-4 animate-in fade-in slide-in-from-right-8">
                     <h3 className="text-2xl font-black text-slate-800">Detalhes Finais ✨</h3>
                     
                     <div>
                        <label className="text-xs font-bold text-slate-600 mb-1 block">Onde vai se hospedar?</label>
                        <input 
                           className="w-full p-3 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 font-medium text-sm focus:bg-white focus:border-[var(--color-primary-blue)] transition-colors"
                           placeholder="Ex: Meireles, Fortaleza"
                           value={baseAddress}
                           onChange={e => setBaseAddress(e.target.value)}
                        />
                     </div>

                     <div>
                         <label className="text-xs font-bold text-slate-600 mb-1 block">O que não pode faltar?</label>
                         <div className="flex flex-wrap gap-1.5">
                             {['Praia', 'História', 'Gastronomia', 'Natureza', 'Festas', 'Museus', 'Compras', 'Relax', 'Restrições Alimentares', 'Acordar Cedo', 'Acordar Tarde'].map(v => (
                                 <button
                                    key={v}
                                    onClick={() => setVibe(prev => prev.includes(v) ? prev.filter(i => i !== v) : [...prev, v])}
                                    className={`px-3 py-1.5 rounded-full font-bold text-xs border transition-all ${vibe.includes(v) ? 'bg-[var(--color-primary-blue)] text-white border-transparent' : 'bg-white text-slate-500 border-slate-200'}`}
                                 >
                                    {v}
                                 </button>
                             ))}
                         </div>
                     </div>
                 </div>
             );
      }
  };

  // --- RESULTS VIEW ---
  if (itinerary) {
      const { intro, days } = parseItineraryToDays(itinerary.summary);
      
      return (
          <div className="h-full flex flex-col bg-slate-50 relative">
              
              {/* TOAST SUCCESS (FEEDBACK) */}
              {showSuccessToast && (
                  <div className="fixed top-24 right-6 z-[200] bg-green-500 text-white px-6 py-4 rounded-2xl shadow-2xl animate-in fade-in slide-in-from-top-4 flex items-center gap-3">
                      <CheckCircle size={24} className="text-white animate-bounce" />
                      <div>
                          <h4 className="font-black text-sm">Sucesso!</h4>
                          <p className="text-xs text-green-100">Alterações aplicadas.</p>
                      </div>
                  </div>
              )}

              {/* STICKY HEADER */}
              <div className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-white/20 shadow-sm p-4 flex justify-between items-center shrink-0">
                   <div>
                       <div className="flex items-center gap-2">
                           <span className="text-[10px] font-bold text-[var(--color-primary-blue)] uppercase tracking-wider bg-blue-50 px-2 py-1 rounded border border-blue-100 mb-1 inline-block">Roteiro Personalizado</span>
                           {isDraftLoaded && <span className="text-[10px] font-bold text-amber-600 uppercase tracking-wider bg-amber-50 px-2 py-1 rounded border border-amber-100 mb-1 flex items-center gap-1"><RefreshCw size={10} className="animate-spin" /> Rascunho Recuperado</span>}
                       </div>
                       <h2 className="font-black text-xl md:text-2xl text-slate-800 leading-none">{itinerary.title}</h2>
                       <p className="text-xs text-slate-500 font-medium mt-1">{itinerary.dates} • {days.length} Dias</p>
                   </div>
                   <div className="flex gap-2">
                       <button 
                           onClick={clearDraft} 
                           className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-full transition-colors"
                           title="Limpar / Novo Roteiro"
                       >
                           <Trash size={20} />
                       </button>
                       <button className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-full transition-colors"><Share2 size={20} /></button>
                       <button 
                         onClick={handleSaveAndClear}
                         className="px-4 py-2 bg-[var(--color-primary-blue)] text-white font-bold rounded-xl hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2"
                       >
                           <Save size={18} /> <span className="hidden md:inline">Salvar Viagem</span>
                       </button>
                   </div>
              </div>

              {/* SCROLLABLE CONTENT */}
              <div className="flex-1 overflow-y-auto no-scrollbar p-4 md:p-8 pb-32">
                  <div className="max-w-4xl mx-auto space-y-8">
                      
                      {/* Financial Card (Top Highlight) */}
                      {itinerary.budget && (
                          <FinancialCardInteractive 
                              budget={itinerary.budget} 
                              setBudget={(b) => setItinerary({...itinerary, budget: b})} 
                              travelersCount={travelers.count}
                              duration={duration}
                          />
                      )}

                      {/* Visual Timeline (Intro + Days) */}
                      <div className="space-y-8">
                          {/* Intro Card */}
                          {intro.length > 10 && (
                              <div className="bg-white/90 backdrop-blur border-l-4 border-purple-500 p-6 rounded-2xl shadow-sm">
                                  <h3 className="text-sm font-bold text-purple-700 uppercase mb-2 flex items-center gap-2"><Sparkles size={16}/> Resumo da Experiência</h3>
                                  <div className="text-slate-700 leading-relaxed text-sm whitespace-pre-wrap">{intro}</div>
                              </div>
                          )}

                          {/* Days List */}
                          {days.map((day, idx) => (
                              <div key={idx} className="glass-panel bg-white rounded-3xl overflow-hidden border border-slate-100 shadow-sm relative group">
                                  <div className="absolute top-0 left-0 bottom-0 w-1.5 bg-[var(--color-primary-blue)]"></div>
                                  <div className="p-6 pl-8">
                                      <div className="flex items-center gap-4 mb-6">
                                          <div className="w-12 h-12 rounded-2xl bg-[var(--color-primary-blue)] text-white flex items-center justify-center font-black text-xl shadow-lg shadow-blue-500/20 shrink-0">
                                              {day.day}
                                          </div>
                                          <h3 className="font-black text-xl text-slate-800">{day.title}</h3>
                                      </div>
                                      
                                      {/* VISUAL TIMELINE RENDERER V14.3 */}
                                      <div className="pl-4 border-l-2 border-slate-100 space-y-6 relative">
                                          {day.content.split('\n').filter(l => l.trim()).map((line, i) => {
                                              // PROCESSADOR INTELIGENTE DE LINHAS
                                              const { content, cost, time, type, icon: Icon } = processItineraryLine(line);
                                              
                                              if (!content) return null;

                                              // Cores baseadas no periodo
                                              const themeColor = 
                                                type === 'morning' ? 'text-amber-600 bg-amber-50 border-amber-100' :
                                                type === 'afternoon' ? 'text-orange-600 bg-orange-50 border-orange-100' :
                                                type === 'evening' ? 'text-indigo-600 bg-indigo-50 border-indigo-100' :
                                                'text-slate-600 bg-white border-slate-100';

                                              const iconColor = 
                                                type === 'morning' ? 'text-amber-500' :
                                                type === 'afternoon' ? 'text-orange-500' :
                                                type === 'evening' ? 'text-indigo-500' :
                                                'text-slate-400';

                                              // Se for apenas texto informativo (sem hora, sem custo), renderiza simples
                                              if (type === 'neutral' && !time && !cost) {
                                                   return <p key={i} className="text-slate-600 text-sm pl-2">{line}</p>;
                                              }

                                              // CARD DE ATIVIDADE ESTRUTURADO
                                              return (
                                                  <div key={i} className={`relative flex gap-4 p-4 rounded-xl border ${type === 'neutral' ? 'bg-slate-50 border-slate-100' : 'bg-white border-slate-100 shadow-sm'}`}>
                                                      {/* Timeline Dot */}
                                                      <div className={`absolute -left-[21px] top-1/2 -translate-y-1/2 w-3 h-3 rounded-full border-2 border-white ${type === 'morning' ? 'bg-amber-400' : type === 'afternoon' ? 'bg-orange-400' : type === 'evening' ? 'bg-indigo-500' : 'bg-slate-300'}`}></div>
                                                      
                                                      {/* Time Column */}
                                                      <div className="w-12 shrink-0 text-right pt-1">
                                                          {time ? (
                                                              <span className="text-xs font-bold text-slate-400 font-mono">{time}</span>
                                                          ) : (
                                                              <span className="text-[10px] font-bold text-slate-300 uppercase tracking-wide">{type === 'morning' ? 'Manhã' : type === 'afternoon' ? 'Tarde' : type === 'evening' ? 'Noite' : ''}</span>
                                                          )}
                                                      </div>

                                                      {/* Main Content */}
                                                      <div className="flex-1">
                                                          <div className="flex items-start gap-3">
                                                              <div className={`p-2 rounded-lg shrink-0 ${type === 'morning' ? 'bg-amber-100' : type === 'afternoon' ? 'bg-orange-100' : type === 'evening' ? 'bg-indigo-100' : 'bg-slate-100'}`}>
                                                                  <Icon size={16} className={iconColor} />
                                                              </div>
                                                              <div className="flex-1">
                                                                  <p className="text-sm font-bold text-slate-700 leading-tight">{content}</p>
                                                              </div>
                                                          </div>
                                                      </div>

                                                      {/* Cost Badge */}
                                                      {cost && (
                                                          <div className="shrink-0">
                                                              <span className="px-2 py-1 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-lg border border-emerald-100 flex items-center gap-1">
                                                                  <DollarSign size={10}/> R$ {cost}
                                                              </span>
                                                          </div>
                                                      )}
                                                  </div>
                                              );
                                          })}
                                      </div>

                                      {/* Day Actions (Regenerate) */}
                                      <div className="mt-6 border-t border-slate-100 pt-4">
                                          {regeneratingDay?.index === idx ? (
                                              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 animate-in slide-in-from-top-2">
                                                  <label className="text-xs font-bold text-[var(--color-primary-blue)] mb-2 block flex items-center gap-1"><Wand2 size={12}/> O que você quer mudar neste dia?</label>
                                                  <div className="flex gap-2">
                                                      <input 
                                                        autoFocus
                                                        className="flex-1 p-2 rounded-lg border border-slate-300 text-sm focus:border-[var(--color-primary-blue)] outline-none"
                                                        placeholder="Ex: Troque a praia por um shopping..."
                                                        value={regeneratePrompt}
                                                        onChange={e => setRegeneratePrompt(e.target.value)}
                                                        onKeyDown={e => e.key === 'Enter' && handleRegenerateDaySubmit()}
                                                      />
                                                      <button 
                                                        onClick={handleRegenerateDaySubmit}
                                                        disabled={isRegenerating}
                                                        className="px-4 py-2 bg-[var(--color-primary-blue)] text-white rounded-lg font-bold text-sm hover:bg-blue-600 disabled:opacity-50"
                                                      >
                                                          {isRegenerating ? <Loader2 className="animate-spin" size={16}/> : <ArrowRight size={16}/>}
                                                      </button>
                                                      <button onClick={() => setRegeneratingDay(null)} className="px-3 text-slate-400 hover:text-red-500"><X size={16}/></button>
                                                  </div>
                                              </div>
                                          ) : (
                                              <button 
                                                onClick={() => setRegeneratingDay({index: idx, dayTitle: day.title, currentContent: day.content})}
                                                className="text-xs font-bold text-slate-400 hover:text-[var(--color-primary-blue)] flex items-center gap-1 transition-colors px-2 py-1 rounded hover:bg-blue-50"
                                              >
                                                  <Wand2 size={14}/> Refazer este dia com IA
                                              </button>
                                          )}
                                      </div>
                                  </div>
                              </div>
                          ))}
                      </div>

                      {/* Logistics Text (Legacy Fallback) */}
                      {itinerary.logistics && (
                          <div className="mt-10 pt-10 border-t border-slate-200 opacity-60 hover:opacity-100 transition-opacity">
                              <h4 className="text-xs font-bold text-slate-400 uppercase mb-4">Notas de Logística (IA)</h4>
                              <div className="text-xs text-slate-500 font-mono whitespace-pre-wrap bg-slate-100 p-4 rounded-xl">{itinerary.logistics}</div>
                          </div>
                      )}
                  </div>
              </div>

              {/* COPILOT BAR (FIXED BOTTOM) */}
              <div className="shrink-0 p-4 bg-white border-t border-slate-200 z-40">
                  <div className="max-w-2xl mx-auto relative">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-purple-500 animate-pulse"><Sparkles size={18} /></div>
                      <input 
                          className="w-full pl-12 pr-14 py-3 bg-slate-50 border border-slate-200 rounded-full font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-purple-400 focus:border-transparent shadow-sm"
                          placeholder="Peça ajustes (Ex: Troque o jantar por algo barato...)"
                          value={copilotInput}
                          onChange={e => setCopilotInput(e.target.value)}
                          onKeyDown={e => e.key === 'Enter' && handleCopilotEdit()}
                          disabled={isCopilotLoading}
                      />
                      <button 
                          onClick={handleCopilotEdit}
                          disabled={!copilotInput || isCopilotLoading}
                          className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-purple-600 text-white rounded-full hover:bg-purple-700 disabled:opacity-50 transition-colors"
                      >
                          {isCopilotLoading ? <Loader2 size={16} className="animate-spin"/> : <ArrowRight size={16}/>}
                      </button>
                  </div>
              </div>
          </div>
      );
  }

  // --- WIZARD LOADING ---
  if (isLoading) {
      return (
          <div className="h-full flex flex-col items-center justify-center bg-slate-50 relative overflow-hidden">
              <div className="w-24 h-24 rounded-full bg-white flex items-center justify-center shadow-2xl mb-8 relative z-10 animate-bounce">
                  <Plane className="text-[var(--color-primary-blue)]" size={40} />
              </div>
              <h2 className="text-3xl font-black text-slate-800 mb-2 relative z-10">Criando Roteiro...</h2>
              <p className="text-slate-500 font-medium relative z-10 animate-pulse">Calculando rotas e custos para {destination}</p>
              <div className="absolute inset-0 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] opacity-5"></div>
          </div>
      );
  }

  // --- WIZARD LAYOUT (FIXED) ---
  return (
    <div className="h-full flex flex-col bg-slate-50 pt-32 md:pt-40">
       {/* Progress Bar */}
       <div className="w-full h-1.5 bg-slate-200 shrink-0">
           <div className="h-full bg-gradient-to-r from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] transition-all duration-500" style={{ width: `${((step + 1) / 6) * 100}%` }}></div>
       </div>

       {/* Scrollable Content */}
       <div className="flex-1 overflow-y-auto no-scrollbar p-6 md:p-8">
           <div className="max-w-lg mx-auto">
               {isDraftLoaded && step === 0 && (
                   <div className="bg-amber-50 border border-amber-100 text-amber-700 p-3 rounded-xl mb-6 text-xs font-bold flex items-center gap-2 animate-in slide-in-from-top-2">
                       <RefreshCw size={12} /> Rascunho da última sessão carregado.
                       <button onClick={clearDraft} className="ml-auto underline hover:text-amber-900">Limpar</button>
                   </div>
               )}
               {renderWizardStep()}
           </div>
       </div>

       {/* Fixed Footer */}
       <div className="shrink-0 p-4 bg-white border-t border-slate-200 flex justify-between items-center z-20">
           {step > 0 ? (
               <button onClick={() => setStep(step - 1)} className="px-4 py-2 text-slate-500 font-bold hover:bg-slate-100 rounded-lg transition-colors flex items-center gap-2 text-sm">
                   <ChevronLeft size={16} /> Voltar
               </button>
           ) : (
               <div></div> 
           )}
           
           <button 
               onClick={() => step === 5 ? handlePlan() : setStep(step + 1)}
               disabled={!destination}
               className="px-6 py-2 bg-[var(--color-primary-blue)] text-white font-bold rounded-lg hover:shadow-lg hover:scale-105 transition-all flex items-center gap-2 disabled:opacity-50 disabled:hover:scale-100 text-sm"
           >
               {step === 5 ? <><Sparkles size={16} /> Gerar Roteiro</> : <>Próximo <ChevronRight size={16} /></>}
           </button>
       </div>
    </div>
  );
};
