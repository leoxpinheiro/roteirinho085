
export interface UserProfile {
  id: string;
  name: string;
  stats: {
    adventurous: number;
    cultural: number;
    luxury: number;
    relaxation: number;
    nightlife: number;
  };
}

export type BudgetLevel = 'Econômico' | 'Moderado' | 'Conforto' | 'Luxo';
export type TravelStyle = 'Aventura' | 'Relax' | 'Cultural' | 'Gastronômico' | 'Festa' | 'Romântico';
export type TripType = 'Solo' | 'Casal' | 'Família' | 'Amigos';
export type TripPace = 'Lento' | 'Moderado' | 'Rápido';

export interface TravelPersona {
  id: string;
  name: string;
  style: TravelStyle;
  budget: BudgetLevel;
  type: TripType;
  duration: number;
  pace: TripPace;
  stats: {
    adventurous: number;
    cultural: number;
    luxury: number;
    relaxation: number;
    nightlife: number;
  };
}

// --- GAMIFICATION TYPES ---
export interface Badge {
  id: string;
  icon: string;
  name: string;
  description: string;
  unlocked: boolean;
}

export interface GamificationStats {
  xp: number;
  level: number;
  title: string;
  nextLevelXp: number;
  badges: Badge[];
}

export interface UserGlobalProfile {
  name: string;
  baseCity: string;
  frequency: string;
  personas: TravelPersona[];
  activePersonaId: string | null;
  gamification: GamificationStats; // New Field
}

// --- Financial Types ---
export interface Expense {
  id: string;
  category: 'Transporte' | 'Hospedagem' | 'Alimentação' | 'Passeios' | 'Compras' | 'Outros';
  description: string;
  plannedAmount: number;
  realAmount?: number;
  date?: string;
}

export interface BudgetSummary {
  currency: string;
  totalLimit: number;
  totalPlanned: number;
  totalReal: number;
  perDayLimit: number;
  expenses: Expense[];
}

// --- Financial Detailed Setup (v12 Upgrade) ---
export interface FinancialSetup {
    accommodation: {
        type: 'Hotel' | 'Airbnb' | 'Hostel' | 'Resort' | 'Casa de Amigo';
        name: string;
        totalCost: number;
        payingGuests: number; // Para rateio
        isBooked: boolean;
    };
    transport: {
        type: 'Aviao' | 'Carro' | 'Onibus' | 'Trem';
        details: string; // ex: "Latam Voo 123" ou "Gasolina + Pedágio"
        totalCost: number; // Se aviao = total das passagens, se carro = total gasolina
        payingGuests: number;
        isBooked: boolean;
    };
    food: {
        dailyBudgetPerPerson: number;
        includeBreakfast: boolean;
    };
    extras: {
        totalBudget: number; // Passeios, comprinhas
    };
}

// --- Itinerary Types ---

export interface ItineraryStep {
  time: string;
  activity: string;
  description: string;
  location: string;
  cost?: string;
  type: 'food' | 'activity' | 'rest' | 'travel';
}

export interface GeneratedItinerary {
  id?: string;
  title: string;
  summary: string;
  logistics?: string; // Engine v12 Data
  steps: ItineraryStep[];
  budget?: BudgetSummary; 
  groundingUrls?: string[];
  destinationImage?: string;
  status?: 'Planejando' | 'Confirmado' | 'Concluído' | 'Em Andamento';
  dates?: string;
  startDate?: string; // YYYY-MM-DD
  endDate?: string;   // YYYY-MM-DD
}

// For Scheduled Trips List
export interface ScheduledTrip {
  id: number;
  dest: string;
  startDate: string; // YYYY-MM-DD
  endDate: string;   // YYYY-MM-DD
  dateDisplay: string;
  img: string;
  guests?: string;
  accommodation?: string;
  cost?: string;
  fixedEvents?: { id: number; title: string; time: string }[];
  expenses?: Expense[]; // Gastos REAIS (durante a viagem)
  financialSetup?: FinancialSetup; // Planejamento Financeiro (antes da viagem)
  
  // Content Persistence (v13 Fix)
  summary?: string;
  logistics?: string;

  // Community Features
  isPublished?: boolean;
  rating?: number;
  verdict?: 'Econômico' | 'Justo' | 'Caro';
}

export interface ReadyTrip {
  id: string;
  title: string;
  description: string;
  image: string;
  days: number;
  budgetLevel: string;
  tags: string[];
  region: 'Brasil' | 'Europa' | 'Américas' | 'Mundo';
  isPro?: boolean;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

export type ViewState = 'dashboard' | 'planner' | 'chat' | 'turbo' | 'live' | 'profile' | 'saved' | 'scheduled' | 'ready' | 'changelog';

export interface DashboardData {
  nextTrip: {
    destination: string;
    daysLeft: number;
    completion: number;
  };
  stats: {
    placesVisited: number;
    totalTrips: number;
    moneySaved: number;
  };
}

export interface ChangelogEntry {
  version: string;
  date: string;
  changes: string[];
}
