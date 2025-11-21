import React, { useEffect, useState } from 'react';
import { Mic, MicOff, X, MessageCircle } from 'lucide-react';
import { connectLiveSession } from '../../services/geminiService';

interface Props {
  onClose: () => void;
}

export const AiChat: React.FC<Props> = ({ onClose }) => {
  const [active, setActive] = useState(false);
  const [status, setStatus] = useState('Toque para falar');
  const [bars, setBars] = useState<number[]>(new Array(20).fill(10));

  useEffect(() => {
    let interval: any;
    if (active) {
      interval = setInterval(() => {
        setBars(prev => prev.map(() => Math.random() * 80 + 10));
      }, 80);
    } else {
      setBars(new Array(20).fill(8));
    }
    return () => clearInterval(interval);
  }, [active]);

  const toggleSession = async () => {
    if (active) {
        setActive(false);
        setStatus('Sessão encerrada');
    } else {
        setActive(true);
        setStatus('Conectando ao Gemini...');
        // Simulated connection
        setTimeout(() => {
            setStatus('Ouvindo você...');
        }, 1000);
    }
  };

  return (
    <div className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-lg flex items-center justify-center p-4 animate-in fade-in zoom-in-95 duration-300">
      
      <button 
        onClick={onClose}
        className="absolute top-6 right-6 text-white/70 hover:text-white hover:bg-white/10 p-2 rounded-full transition-colors"
      >
        <X size={32} />
      </button>

      <div className="w-full max-w-2xl bg-white/10 border border-white/20 p-12 rounded-[40px] flex flex-col items-center shadow-2xl relative overflow-hidden">
        
        {/* Glowing Background Blob */}
        <div className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-[var(--color-primary-blue)] rounded-full blur-[150px] transition-opacity duration-1000 -z-10 ${active ? 'opacity-40' : 'opacity-0'}`}></div>

        <div className="mb-12 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-1 bg-white/10 rounded-full text-white/80 text-xs font-bold tracking-wider uppercase mb-4 border border-white/10">
             {active ? <div className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></div> : <div className="w-2 h-2 bg-slate-400 rounded-full"></div>}
             {active ? 'LIVE API CONECTADA' : 'STANDBY'}
          </div>
          <h2 className="text-4xl md:text-5xl font-black text-white mb-4 drop-shadow-md">Live Assistant</h2>
          <p className="text-white/70 text-lg max-w-md mx-auto">
            Converse naturalmente com o Roteirinho 085. Peça dicas, curiosidades ou ajuda.
          </p>
        </div>

        {/* Visualizer */}
        <div className="h-32 flex items-center justify-center gap-1.5 mb-12 w-full max-w-sm">
            {bars.map((height, i) => (
                <div 
                    key={i} 
                    className={`w-2 rounded-full transition-all duration-75 ${active ? 'bg-gradient-to-t from-cyan-300 to-purple-400' : 'bg-white/10'}`}
                    style={{ height: `${height}px` }}
                ></div>
            ))}
        </div>

        {/* Main Action Button */}
        <div className="relative group">
           {active && <div className="absolute inset-0 bg-[var(--color-primary-blue)] rounded-full animate-ping opacity-30"></div>}
           <button 
             onClick={toggleSession}
             className={`w-28 h-28 rounded-full flex items-center justify-center shadow-[0_0_50px_rgba(0,0,0,0.5)] transition-all duration-300 border-4 
             ${active ? 'bg-white border-red-500 scale-110' : 'bg-gradient-to-br from-[var(--color-primary-blue)] to-[var(--color-secondary-purple)] border-white/20 hover:scale-105 hover:border-white'}`}
           >
             {active ? <MicOff size={40} className="text-red-500" /> : <Mic size={40} className="text-white" />}
           </button>
        </div>

        <div className="mt-8 font-medium text-white/60 animate-pulse">
            {status}
        </div>
      </div>
    </div>
  );
};