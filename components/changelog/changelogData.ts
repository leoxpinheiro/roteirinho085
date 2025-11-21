import { ChangelogEntry } from '../../types';

export const CHANGELOG: ChangelogEntry[] = [
  {
    version: "v12.0 ULTRA",
    date: new Date().toLocaleDateString(),
    changes: [
      "🚀 STATE LIFTING: Sincronização total entre Dashboard e Agendamentos.",
      "💰 Engine Financeiro v12: Comparativo de Gastos Reais vs Orçado.",
      "🚄 Engine Logística v12: Regras específicas para Brasil (Carro) e Europa (Trem).",
      "🌎 Novos Templates: Roteiros para Nordeste, Europa e EUA.",
      "🎨 UI Refinada: Modo Glass Premium com melhor legibilidade."
    ]
  },
  {
    version: "v11.0 FINAL",
    date: "Versão Anterior",
    changes: [
      "💰 Módulo de Gastos Reais: Lance despesas do dia a dia.",
      "📤 Compartilhamento WhatsApp: Roteiros e resumos formatados.",
      "💡 Dica do Dia Contextual: Inteligência baseada no destino."
    ]
  }
];