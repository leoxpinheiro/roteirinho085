
import React, { useState, Suspense, useEffect, useMemo } from 'react';
import { Sidebar } from './components/sidebar/Sidebar';
import { Dashboard } from './components/dashboard/Dashboard';
import { ItineraryPlanner } from './components/planner/ItineraryPlanner';
import { TurboPlanner } from './components/turbo/TurboPlanner';
import { ChatPlanner } from './components/chat/ChatPlanner';
import { UserProfile } from './components/profile/UserProfile';
import { SavedItineraries } from './components/saved/SavedItineraries';
import { ScheduledTrips } from './components/scheduled/ScheduledTrips';
import { LiveTrip } from './components/live/LiveTrip';
import { ReadyTrips } from './components/ready/ReadyTrips';
import { Changelog } from './components/changelog/Changelog';
import { ViewState, GeneratedItinerary, ScheduledTrip, UserGlobalProfile, FinancialSetup } from './types';

// --- PERSISTENCE CONSTANTS (PERMANENT KEYS) ---
const STORAGE_KEY_TRIPS_MASTER = 'roteirinho_trips_MASTER_DB';
const STORAGE_KEY_PROFILE_MASTER = 'roteirinho_profile_MASTER_DB';

// Chaves antigas para tentar recuperar dados caso a Master esteja vazia
const LEGACY_KEYS_TRIPS = ['roteirinho_trips_v12', 'roteirinho_trips_v10', 'roteirinho_trips'];
const LEGACY_KEYS_PROFILE = ['roteirinho_profile_v12', 'roteirinho_profile_v10'];

const DEFAULT_FINANCIAL_SETUP: FinancialSetup = {
    accommodation: { type: 'Hotel', name: '', totalCost: 0, payingGuests: 1, isBooked: false },
    transport: { type: 'Aviao', details: '', totalCost: 0, payingGuests: 1, isBooked: false },
    food: { dailyBudgetPerPerson: 150, includeBreakfast: true },
    extras: { totalBudget: 500 }
};

// Initial Profile State with Gamification
const INITIAL_PROFILE: UserGlobalProfile = {
  name: 'Viajante',
  baseCity: 'Fortaleza',
  frequency: 'Mensal',
  personas: [],
  activePersonaId: null,
  gamification: {
      xp: 150, // Começa com um pouco de XP
      level: 1,
      title: 'Viajante de Sofá',
      nextLevelXp: 500,
      badges: [
          { id: '1', icon: '🌍', name: 'Primeiros Passos', description: 'Criou o primeiro roteiro', unlocked: true },
          { id: '2', icon: '✈️', name: 'Decolagem', description: 'Realizou a primeira viagem', unlocked: false },
          { id: '3', icon: '💰', name: 'Economista', description: 'Ficou dentro do orçamento', unlocked: false },
          { id: '4', icon: '🔥', name: 'Turbo', description: 'Usou o modo Turbo', unlocked: false },
          { id: '5', icon: '👑', name: 'Lenda', description: 'Alcançou nível 10', unlocked: false }
      ]
  }
};

// --- HELPERS ---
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

// Função de carregamento inteligente com migração (FIXED BUG)
const loadDataWithMigration = <T,>(masterKey: string, legacyKeys: string[], fallback: T): T => {
    try {
        // 1. Tenta carregar da chave Mestra
        const masterData = localStorage.getItem(masterKey);
        if (masterData) {
            const parsed = JSON.parse(masterData);
            
            // CRITICAL FIX: Check if fallback is Array to prevent object conversion
            if (Array.isArray(fallback)) {
                return Array.isArray(parsed) ? parsed as any : fallback;
            }
            
            // Merge para garantir que novos campos (gamification) existam se for dados antigos (Objetos)
            return { ...fallback, ...parsed };
        }

        // 2. Se não existir, procura nas chaves antigas (Migração)
        for (const legacyKey of legacyKeys) {
            const legacyData = localStorage.getItem(legacyKey);
            if (legacyData) {
                console.log(`♻️ Migrando dados de ${legacyKey} para ${masterKey}`);
                const parsed = JSON.parse(legacyData);
                
                let migrated: T;
                if (Array.isArray(fallback)) {
                     migrated = Array.isArray(parsed) ? parsed as any : fallback;
                } else {
                     migrated = { ...fallback, ...parsed };
                }
                
                // Salva imediatamente na nova chave para o futuro
                localStorage.setItem(masterKey, JSON.stringify(migrated));
                return migrated;
            }
        }
    } catch (error) {
        console.error("Erro ao carregar dados:", error);
    }
    return fallback;
};

const App: React.FC = () => {
  const [view, setView] = useState<ViewState>('dashboard');
  
  // --- CENTRALIZED STATE MANAGEMENT (LIFTED STATE & PERSISTENT) ---
  
  const [userProfile, setUserProfile] = useState<UserGlobalProfile>(() => 
      loadDataWithMigration(STORAGE_KEY_PROFILE_MASTER, LEGACY_KEYS_PROFILE, INITIAL_PROFILE)
  );

  const [scheduledTrips, setScheduledTrips] = useState<ScheduledTrip[]>(() => 
      loadDataWithMigration(STORAGE_KEY_TRIPS_MASTER, LEGACY_KEYS_TRIPS, [])
  );

  const [plannerTemplate, setPlannerTemplate] = useState<GeneratedItinerary | null>(null);
  const [activeLiveTrip, setActiveLiveTrip] = useState<GeneratedItinerary | null>(null);

  // Persist changes to LocalStorage (Auto-Save)
  useEffect(() => { 
      localStorage.setItem(STORAGE_KEY_PROFILE_MASTER, JSON.stringify(userProfile)); 
  }, [userProfile]);

  useEffect(() => { 
      // Ensure we are saving an array, not an object
      if (Array.isArray(scheduledTrips)) {
          localStorage.setItem(STORAGE_KEY_TRIPS_MASTER, JSON.stringify(scheduledTrips)); 
      }
  }, [scheduledTrips]);

  // --- DERIVED STATE (Dashboard Logic) ---
  const { dashTrip, liveTrip } = useMemo(() => {
    // Ensure scheduledTrips is an array before spreading
    const tripsArray = Array.isArray(scheduledTrips) ? scheduledTrips : [];
    const sorted = [...tripsArray].sort((a, b) => new Date(a.startDate).getTime() - new Date(b.startDate).getTime());
    
    const next = sorted.find(t => {
        if (t.dateDisplay === 'Datas a definir') return false;
        return new Date(t.endDate) >= new Date(new Date().setHours(0,0,0,0));
    });

    if (!next) return { dashTrip: null, liveTrip: null };

    // Calculate Financials for Dashboard Display
    const fin = next.financialSetup || DEFAULT_FINANCIAL_SETUP;
    const days = Math.ceil(Math.abs(new Date(next.endDate).getTime() - new Date(next.startDate).getTime()) / (1000 * 60 * 60 * 24)) + 1;
    
    const totalPlanned = (fin.accommodation.totalCost / (fin.accommodation.payingGuests || 1)) +
                         (fin.transport.totalCost / (fin.transport.payingGuests || 1)) +
                         (fin.food.dailyBudgetPerPerson * days) +
                         fin.extras.totalBudget;
    
    const totalReal = next.expenses?.reduce((acc, curr) => acc + (curr.realAmount || 0), 0) || 0;

    const dashboardTrip: GeneratedItinerary = {
        title: next.dest,
        summary: next.guests ? `Viajando com ${next.guests}` : '',
        status: getTripStatus(next.startDate, next.endDate, next.dateDisplay) as any,
        steps: [],
        destinationImage: next.img,
        dates: next.dateDisplay,
        startDate: next.startDate,
        budget: {
            currency: 'BRL',
            totalLimit: totalPlanned * 1.2,
            totalPlanned,
            totalReal,
            perDayLimit: 0,
            expenses: []
        }
    };

    // Live Logic
    const now = new Date();
    now.setHours(0,0,0,0);
    const s = new Date(next.startDate);
    const e = new Date(next.endDate);
    s.setMinutes(s.getMinutes() + s.getTimezoneOffset());
    e.setMinutes(e.getMinutes() + e.getTimezoneOffset());

    const isLive = now >= s && now <= e && next.dateDisplay !== 'Datas a definir';
    const calculatedLiveTrip = isLive ? { ...dashboardTrip, status: 'Em Andamento' } as GeneratedItinerary : null;

    return { dashTrip: dashboardTrip, liveTrip: calculatedLiveTrip };
  }, [scheduledTrips]);

  // Sync active live trip when scheduled trips change
  useEffect(() => {
    setActiveLiveTrip(liveTrip);
  }, [liveTrip]); 

  // --- HANDLERS ---
  const handleSaveTrip = (itinerary: GeneratedItinerary) => {
    // Conversão do Budget para FinancialSetup para persistência
    let setup: FinancialSetup = DEFAULT_FINANCIAL_SETUP;
    if (itinerary.budget) {
        const b = itinerary.budget.expenses;
        setup = {
            accommodation: { 
                type: 'Hotel', 
                name: b.find(e => e.category === 'Hospedagem')?.description || '', 
                totalCost: b.find(e => e.category === 'Hospedagem')?.plannedAmount || 0,
                payingGuests: 1,
                isBooked: false
            },
            transport: {
                type: 'Aviao',
                details: b.find(e => e.category === 'Transporte')?.description || '',
                totalCost: b.find(e => e.category === 'Transporte')?.plannedAmount || 0,
                payingGuests: 1,
                isBooked: false
            },
            food: {
                dailyBudgetPerPerson: (b.find(e => e.category === 'Alimentação')?.plannedAmount || 0) / 5, // estimativa
                includeBreakfast: true
            },
            extras: {
                totalBudget: b.find(e => e.category === 'Passeios')?.plannedAmount || 0
            }
        };
    }

    const newTrip: ScheduledTrip = {
        id: Date.now(),
        dest: itinerary.title.replace('Roteiro para ', ''),
        startDate: itinerary.startDate || new Date().toISOString().split('T')[0],
        endDate: itinerary.endDate || new Date(Date.now() + 86400000 * 5).toISOString().split('T')[0],
        dateDisplay: itinerary.dates || 'Datas a definir',
        img: itinerary.destinationImage || 'https://images.unsplash.com/photo-1469854523086-cc02fe5d8800?auto=format&fit=crop&w=800&q=80',
        financialSetup: setup,
        expenses: [],
        summary: itinerary.summary, // PERSISTENCIA DO TEXTO
        logistics: itinerary.logistics // PERSISTENCIA DA LOGISTICA
    };
    
    // Evita duplicatas se já existir um ID temporário igual
    setScheduledTrips(prev => {
        const safePrev = Array.isArray(prev) ? prev : [];
        return [newTrip, ...safePrev];
    });
    
    // GAMIFICATION: Add XP on Save
    setUserProfile(prev => {
        const newXp = prev.gamification.xp + 100;
        // Simple Level Logic
        let newLevel = prev.gamification.level;
        let newTitle = prev.gamification.title;
        let nextXp = prev.gamification.nextLevelXp;

        if (newXp >= nextXp) {
            newLevel += 1;
            nextXp = nextXp * 1.5;
            if (newLevel === 2) newTitle = "Turista Curioso";
            if (newLevel === 3) newTitle = "Explorador Nato";
            if (newLevel === 4) newTitle = "Cidadão do Mundo";
            if (newLevel >= 5) newTitle = "Lenda do Turismo";
        }
        
        return {
            ...prev,
            gamification: {
                ...prev.gamification,
                xp: newXp,
                level: newLevel,
                title: newTitle,
                nextLevelXp: nextXp
            }
        }
    });

    setView('scheduled');
  };

  const handleAdaptTemplate = (trip: GeneratedItinerary) => {
    setPlannerTemplate(trip);
    setView('planner');
  };

  const handleStartLive = (tripId: number) => {
     const safeTrips = Array.isArray(scheduledTrips) ? scheduledTrips : [];
     const trip = safeTrips.find(t => t.id === tripId);
     if (trip) {
        const live: GeneratedItinerary = {
             title: trip.dest,
             summary: 'Modo Ao Vivo Ativado',
             status: 'Em Andamento',
             steps: [],
             destinationImage: trip.img
        };
        setActiveLiveTrip(live); 
        setView('live'); 
     }
  };

  const handleCreateItineraryFromScheduled = (trip: ScheduledTrip) => {
      // MODIFICAÇÃO V13: Tenta restaurar o conteúdo existente primeiro
      const template: GeneratedItinerary = {
          title: `Roteiro para ${trip.dest}`,
          summary: trip.summary || '', // Restaura texto
          logistics: trip.logistics || '', // Restaura logistica
          steps: [],
          status: 'Confirmado',
          dates: trip.dateDisplay,
          startDate: trip.startDate, 
          endDate: trip.endDate,
          destinationImage: trip.img,
          budget: { // Recria budget a partir do setup
              currency: 'BRL',
              totalLimit: 0,
              totalPlanned: 0, // Será recalculado no Planner
              totalReal: 0,
              perDayLimit: 0,
              expenses: [
                  { id: '1', category: 'Hospedagem', description: trip.financialSetup?.accommodation.name || '', plannedAmount: trip.financialSetup?.accommodation.totalCost || 0 },
                  { id: '2', category: 'Transporte', description: trip.financialSetup?.transport.details || '', plannedAmount: trip.financialSetup?.transport.totalCost || 0 },
                  { id: '3', category: 'Alimentação', description: 'Meta Alimentação', plannedAmount: (trip.financialSetup?.food.dailyBudgetPerPerson || 0) * 5 }, // estimativa dias
                  { id: '4', category: 'Passeios', description: 'Extras', plannedAmount: trip.financialSetup?.extras.totalBudget || 0 }
              ]
          }
      };
      setPlannerTemplate(template);
      setView('planner');
  };

  const handleQuickPlan = (destination: string) => {
      setPlannerTemplate({
          title: `Roteiro para ${destination}`,
          summary: '',
          steps: [],
          status: 'Planejando',
          budget: undefined
      });
      setView('planner');
  }

  return (
    <div className="flex h-full w-full bg-black/90 max-h-screen overflow-hidden font-sans text-slate-900">
      <Sidebar view={view} setView={setView} activeLiveTrip={activeLiveTrip} />

      <main className="flex-1 relative overflow-hidden bg-slate-900">
         {/* Background FX */}
         <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?q=80&w=2070&auto=format&fit=crop')] bg-cover bg-center opacity-30"></div>
         <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-slate-900/80 to-slate-900/40"></div>
         
         <div className="absolute top-[-20%] right-[-10%] w-[600px] h-[600px] bg-purple-600/30 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-float"></div>
         <div className="absolute bottom-[-20%] left-[-10%] w-[500px] h-[500px] bg-blue-600/30 rounded-full blur-[120px] pointer-events-none mix-blend-screen animate-float" style={{ animationDelay: '3s' }}></div>

         <div className="h-full relative z-10">
            {view === 'dashboard' && (
                <Dashboard 
                    setView={setView} 
                    currentTrip={dashTrip} 
                    userProfile={userProfile}
                    onQuickPlan={handleQuickPlan}
                    onOpenTrip={(trip) => {
                        if (trip.status === 'Confirmado') setView('scheduled');
                        else { setPlannerTemplate(trip); setView('planner'); }
                    }}
                />
            )}
            {view === 'planner' && <ItineraryPlanner onSaveTrip={handleSaveTrip} template={plannerTemplate} userProfile={userProfile} />}
            {view === 'chat' && <ChatPlanner onPlan={handleAdaptTemplate} />}
            {view === 'turbo' && <TurboPlanner onPlan={handleAdaptTemplate} />}
            
            {view === 'ready' && <ReadyTrips onAdapt={handleAdaptTemplate} />}
            {view === 'live' && <LiveTrip trip={activeLiveTrip || dashTrip} onBack={() => setView('scheduled')} />}
            {view === 'profile' && <UserProfile profile={userProfile} setProfile={setUserProfile} />}
            {view === 'saved' && <SavedItineraries />}
            {view === 'scheduled' && (
                <ScheduledTrips 
                    trips={Array.isArray(scheduledTrips) ? scheduledTrips : []}
                    setTrips={setScheduledTrips}
                    onStartLive={handleStartLive} 
                    onCreateItinerary={handleCreateItineraryFromScheduled} 
                    isLiveActive={!!activeLiveTrip}
                />
            )}
            {view === 'changelog' && <Changelog />}
         </div>
      </main>
    </div>
  );
};
export default App;
