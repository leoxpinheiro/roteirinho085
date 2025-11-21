import React from 'react';
import { Bookmark } from 'lucide-react';

export const SavedItineraries: React.FC = () => {
  return (
    <div className="h-full p-8 flex items-center justify-center text-slate-500">
      <div className="text-center">
        <Bookmark size={48} className="mx-auto mb-4 opacity-50" />
        <h2 className="text-xl font-bold text-slate-700">Roteiros Salvos</h2>
        <p>Seus planos de viagem aparecerão aqui.</p>
      </div>
    </div>
  );
};