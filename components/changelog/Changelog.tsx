import React from 'react';
import { CHANGELOG } from './changelogData';
import { Info, CheckCircle } from 'lucide-react';

export const Changelog: React.FC = () => {
  return (
    <div className="h-full p-6 pt-24 md:pt-28 overflow-y-auto no-scrollbar">
      <div className="mb-8">
        <h2 className="text-3xl font-black text-white drop-shadow-md mb-2 flex items-center gap-3">
           <Info size={32} className="text-[var(--color-primary-blue)]" />
           Histórico de Versões
        </h2>
        <p className="text-white/80 font-medium">Acompanhe a evolução do Roteirinho 085.</p>
      </div>

      <div className="space-y-8 max-w-4xl pb-20">
        {CHANGELOG.map((entry, index) => (
          <div key={index} className="glass-panel p-6 rounded-2xl relative border-l-4 border-l-[var(--color-secondary-purple)] bg-white/90 backdrop-blur-xl">
             <div className="flex justify-between items-start mb-4">
                <div>
                   <h3 className="text-xl font-bold text-[var(--text-primary)]">{entry.version}</h3>
                   <span className="text-xs text-slate-500 font-mono">{entry.date}</span>
                </div>
                {index === 0 && (
                  <span className="px-3 py-1 bg-[var(--color-primary-blue)] text-white text-xs font-bold rounded-full shadow-md">
                     Atual
                  </span>
                )}
             </div>
             
             <ul className="space-y-3">
               {entry.changes.map((change, i) => (
                 <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                    <CheckCircle size={16} className="text-green-500 shrink-0 mt-0.5" />
                    <span>{change}</span>
                 </li>
               ))}
             </ul>
          </div>
        ))}
      </div>
    </div>
  );
};