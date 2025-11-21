import React from 'react';
import { Radar, RadarChart, PolarGrid, PolarAngleAxis, PolarRadiusAxis, ResponsiveContainer } from 'recharts';

interface Props {
  stats: {
    adventurous: number;
    cultural: number;
    luxury: number;
    relaxation: number;
    nightlife: number;
  };
}

export const TravelerProfileChart: React.FC<Props> = ({ stats }) => {
  const data = [
    { subject: 'Aventura', A: stats.adventurous, fullMark: 100 },
    { subject: 'Cultura', A: stats.cultural, fullMark: 100 },
    { subject: 'Luxo', A: stats.luxury, fullMark: 100 },
    { subject: 'Relax', A: stats.relaxation, fullMark: 100 },
    { subject: 'Agito', A: stats.nightlife, fullMark: 100 },
  ];

  return (
    <div className="h-full w-full min-h-[200px] p-2">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="65%" data={data}>
          <PolarGrid stroke="#cbd5e1" />
          <PolarAngleAxis 
            dataKey="subject" 
            tick={{ fill: '#334155', fontSize: 12, fontWeight: 700 }} 
          />
          <PolarRadiusAxis angle={30} domain={[0, 100]} tick={false} axisLine={false} />
          <Radar
            name="Perfil"
            dataKey="A"
            stroke="#8B4DFF"
            strokeWidth={3}
            fill="#8B4DFF"
            fillOpacity={0.4}
          />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
};