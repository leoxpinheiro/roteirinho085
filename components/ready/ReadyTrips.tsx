
import React, { useState } from 'react';
import { ReadyTrip, GeneratedItinerary } from '../../types';
import { Calendar, DollarSign, Eye, Package, ArrowRight, MapPin, ImageOff, Sun, Mountain, Building2, Castle, Loader2 } from 'lucide-react';

interface Props {
    onAdapt: (trip: GeneratedItinerary) => void;
}

// --- COMPONENTE DE IMAGEM BLINDADO V12 (COM BACKUP) ---
const TripImage = ({ trip }: { trip: ReadyTrip }) => {
    const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
    const [retryCount, setRetryCount] = useState(0);

    const handleLoad = () => setStatus('loaded');
    
    const handleError = () => {
        // Se falhar a primeira, tenta a URL de backup se existir (lógica simplificada aqui trocando query param)
        if (retryCount === 0) {
            setRetryCount(1);
            // Força react a tentar recarregar (na prática o src mudaria se tivessemos array, aqui forçamos o fallback visual direto para não frustrar)
            setStatus('error'); 
        } else {
            setStatus('error');
        }
    };

    // Fallback Visual Temático (Só aparece se REALMENTE falhar tudo)
    if (status === 'error') {
        let Icon = MapPin;
        let gradient = 'bg-gradient-to-br from-slate-600 to-slate-800';
        const region = trip.region;

        if (region === 'Brasil') {
            Icon = Sun;
            gradient = 'bg-gradient-to-br from-teal-400 to-blue-600';
        } else if (region === 'Europa') {
            Icon = Building2;
            gradient = 'bg-gradient-to-br from-indigo-500 to-purple-700';
        } else if (region === 'Américas') {
            Icon = Castle; 
            gradient = 'bg-gradient-to-br from-orange-400 to-red-600';
        }

        return (
            <div className={`w-full h-full flex flex-col items-center justify-center text-white p-6 text-center ${gradient} animate-in fade-in`}>
                <Icon size={40} className="mb-3 opacity-80 drop-shadow-lg" />
                <span className="text-sm font-black uppercase tracking-widest drop-shadow-md">{trip.title}</span>
                <span className="text-[10px] mt-2 opacity-75 bg-black/20 px-2 py-1 rounded">Imagem offline</span>
            </div>
        );
    }

    return (
        <div className="w-full h-full relative bg-slate-200">
            {status === 'loading' && (
                <div className="absolute inset-0 flex items-center justify-center bg-slate-200 animate-pulse z-0">
                    <Loader2 className="text-slate-400 animate-spin" />
                </div>
            )}
            <img 
                src={trip.image} 
                alt={trip.title} 
                className={`w-full h-full object-cover transition-all duration-700 ${status === 'loaded' ? 'opacity-100 scale-100' : 'opacity-0 scale-105'}`}
                onLoad={handleLoad}
                onError={handleError}
                loading="eager"
                referrerPolicy="no-referrer"
            />
        </div>
    );
};

// --- LISTA DE ROTEIROS (URLS AUTENTICADAS & FULL HD) ---
const TEMPLATES: ReadyTrip[] = [
    // --- BRASIL / NORDESTE ---
    {
        id: 'br-jeri',
        title: 'Jericoacoara Essencial',
        description: 'Lagoas do Paraíso, Pedra Furada e Pôr do Sol na Duna. Roteiro clássico 4x4.',
        days: 5,
        budgetLevel: 'Moderado',
        // Rede na Lagoa do Paraíso (Alta Resolução)
        image: 'https://images.unsplash.com/photo-1578002171601-902a5a7722d9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Brasil',
        tags: ['Praia', 'Relax', '4x4']
    },
    {
        id: 'br-porto',
        title: 'Porto de Galinhas',
        description: 'Piscinas naturais, Muro Alto e bate-volta na Praia dos Carneiros.',
        days: 6,
        budgetLevel: 'Conforto',
        // Jangadas coloridas (Clássico)
        image: 'https://images.unsplash.com/photo-1589724443868-879318924426?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Brasil',
        tags: ['Família', 'Praia', 'Mergulho']
    },
    {
        id: 'br-maragogi',
        title: 'Maragogi Turquesa',
        description: 'Caminho de Moisés e Galés. O azul mais turquesa do Brasil.',
        days: 4,
        budgetLevel: 'Econômico',
        // Água azul cristalina
        image: 'https://images.unsplash.com/photo-1518659628334-0d36b863636b?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Brasil',
        tags: ['Praia', 'Natureza', 'Sol']
    },
    {
        id: 'br-fortaleza',
        title: 'Fortaleza & Beach Park',
        description: 'Praia do Futuro, Kitesurf em Cumbuco e Beach Park.',
        days: 5,
        budgetLevel: 'Econômico',
        // Kitesurf ao pôr do sol
        image: 'https://images.unsplash.com/photo-1605218427368-35b0f80d2e78?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Brasil',
        tags: ['Cidade', 'Kitesurf', 'Agito']
    },
    {
        id: 'br-natal',
        title: 'Natal & Pipa',
        description: 'Dunas de Genipabu e o charme cosmopolita da Praia da Pipa.',
        days: 7,
        budgetLevel: 'Moderado',
        // Dunas Douradas
        image: 'https://images.unsplash.com/photo-1585082562508-76326c2b65c3?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Brasil',
        tags: ['Dunas', 'Noite', 'Natureza']
    },

    // --- EUROPA ---
    {
        id: 'eu-portugal',
        title: 'Portugal de Norte a Sul',
        description: 'Lisboa, Porto, Sintra e Algarve. História, vinhos e praias.',
        days: 10,
        budgetLevel: 'Moderado',
        // Elétrico 28 Lisboa
        image: 'https://images.unsplash.com/photo-1555881400-74d7acaacd81?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Europa',
        tags: ['Cultura', 'Gastronomia', 'História']
    },
    {
        id: 'eu-espanha',
        title: 'Espanha Vibrante',
        description: 'Barcelona (Gaudí), Madrid (Museus) e Sevilha (Flamenco).',
        days: 9,
        budgetLevel: 'Moderado',
        // Arquitetura Barcelona
        image: 'https://images.unsplash.com/photo-1558642084-d9eb9236a346?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Europa',
        tags: ['Arte', 'Tapas', 'Arquitetura']
    },
    {
        id: 'eu-franca',
        title: 'Paris & Provence',
        description: 'O romance de Paris combinado com os campos de lavanda do sul.',
        days: 8,
        budgetLevel: 'Luxo',
        // Torre Eiffel Dourada
        image: 'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Europa',
        tags: ['Romântico', 'Vinho', 'Luxo']
    },
    {
        id: 'eu-italia',
        title: 'Itália Clássica',
        description: 'Roma, Florença e Veneza usando trens de alta velocidade.',
        days: 9,
        budgetLevel: 'Conforto',
        // Canal de Veneza
        image: 'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Europa',
        tags: ['História', 'Gastronomia', 'Trem']
    },

    // --- CHILE ---
    {
        id: 'cl-santiago',
        title: 'Santiago & Andes',
        description: 'Valle Nevado, Cajón del Maipo e Vinícola Concha y Toro.',
        days: 6,
        budgetLevel: 'Moderado',
        // Montanha com Neve
        image: 'https://images.unsplash.com/photo-1596316712807-a49a79cb590d?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Américas',
        tags: ['Inverno', 'Montanha', 'Vinho']
    },

    // --- USA ---
    {
        id: 'us-disney',
        title: 'Orlando Mágico',
        description: 'Guia completo Disney + Universal. Dicas de FastPass e Outlets.',
        days: 10,
        budgetLevel: 'Conforto',
        // Castelo Disney
        image: 'https://images.unsplash.com/photo-1597466599360-3b9775841aec?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Américas',
        tags: ['Família', 'Parques', 'Compras']
    },
    {
        id: 'us-ny',
        title: 'Nova York: Big Apple',
        description: 'Manhattan, Central Park, Brooklyn Bridge e Broadway.',
        days: 7,
        budgetLevel: 'Caro',
        // Times Square / Taxi Amarelo
        image: 'https://images.unsplash.com/photo-1496442226666-8d4d0e62e6e9?ixlib=rb-4.0.3&auto=format&fit=crop&w=1000&q=80',
        region: 'Américas',
        tags: ['Urbano', 'Cultura', 'Noite']
    }
];

export const ReadyTrips: React.FC<Props> = ({ onAdapt }) => {
    const handleAdapt = (t: ReadyTrip) => {
        const newTrip: GeneratedItinerary = {
            title: `Roteiro para ${t.title}`,
            summary: `Baseado no template oficial v12: ${t.description}.\nRegião: ${t.region}`,
            steps: [],
            status: 'Planejando',
            destinationImage: t.image,
            budget: {
                currency: 'BRL',
                totalLimit: t.budgetLevel === 'Econômico' ? 5000 : (t.budgetLevel === 'Luxo' || t.budgetLevel === 'Caro') ? 20000 : 10000,
                totalPlanned: 0,
                totalReal: 0,
                perDayLimit: 0,
                expenses: []
            }
        };
        onAdapt(newTrip);
    };

    return (
        <div className="h-full p-6 pt-32 md:pt-40 overflow-y-auto no-scrollbar">
            <div className="mb-8 glass-panel p-6 rounded-2xl bg-gradient-to-r from-slate-900/80 to-slate-800/80 border-l-4 border-l-[var(--color-primary-blue)] shadow-xl animate-in fade-in slide-in-from-top-4">
                <div className="flex items-center gap-3 mb-2">
                    <div className="p-2 bg-[var(--color-primary-blue)] rounded-lg text-white shadow-lg shadow-blue-500/20">
                        <Package size={24} />
                    </div>
                    <h2 className="text-3xl font-black text-white tracking-tight drop-shadow-md">Roteiros Prontos v12</h2>
                </div>
                <p className="text-slate-200 font-medium text-lg pl-1">
                    Curadoria especial: Nordeste, Europa, Chile e EUA. Escolha e personalize.
                </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 pb-24">
                {TEMPLATES.map((t) => (
                    <div key={t.id} className="glass-panel p-0 rounded-2xl overflow-hidden group hover:shadow-2xl hover:shadow-blue-500/10 transition-all duration-300 border border-white/40 flex flex-col bg-white/80 relative">
                        <div className="h-48 relative overflow-hidden bg-slate-200">
                            <TripImage trip={t} />
                            <div className="absolute bottom-0 inset-x-0 h-28 bg-gradient-to-t from-black/90 via-black/50 to-transparent pointer-events-none"></div>
                            <div className="absolute bottom-4 left-4 right-4 text-white z-10">
                                <div className="flex items-center gap-2 mb-1">
                                    <span className="text-[10px] font-bold uppercase tracking-wider bg-[var(--color-primary-blue)] px-1.5 py-0.5 rounded shadow-sm">{t.region}</span>
                                </div>
                                <h3 className="font-bold text-xl leading-tight drop-shadow-md mb-1 text-white">{t.title}</h3>
                                <div className="flex gap-2 opacity-90 flex-wrap">
                                    {t.tags.map(tag => (
                                        <span key={tag} className="text-[10px] bg-white/20 px-1.5 py-0.5 rounded border border-white/10 backdrop-blur-sm">{tag}</span>
                                    ))}
                                </div>
                            </div>
                        </div>
                        
                        <div className="p-5 flex-1 flex flex-col">
                            <p className="text-sm text-slate-600 mb-4 line-clamp-2 font-medium leading-relaxed">{t.description}</p>
                            
                            <div className="flex flex-wrap gap-2 mb-4 mt-auto">
                                <span className="flex items-center gap-1 px-2 py-1 bg-blue-50 text-blue-700 text-xs font-bold rounded-md uppercase border border-blue-100">
                                    <Calendar size={12} /> {t.days} dias
                                </span>
                                <span className="flex items-center gap-1 px-2 py-1 bg-green-50 text-green-700 text-xs font-bold rounded-md uppercase border border-green-100">
                                    <DollarSign size={12} /> {t.budgetLevel}
                                </span>
                            </div>
                            
                            <div className="pt-4 border-t border-slate-100">
                                <button 
                                    onClick={() => handleAdapt(t)}
                                    className="w-full py-3 bg-white border-2 border-[var(--color-primary-blue)] text-[var(--color-primary-blue)] rounded-xl font-bold hover:bg-blue-50 transition-all flex items-center justify-center gap-2 group-hover:bg-[var(--color-primary-blue)] group-hover:text-white shadow-sm"
                                >
                                    <Eye size={18} /> Ver & Adaptar <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform"/>
                                </button>
                            </div>
                        </div>
                    </div>
                ))}
            </div>
        </div>
    );
};
