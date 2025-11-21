
import { GoogleGenAI, Modality } from "@google/genai";
import { GeneratedItinerary, ChatMessage, BudgetSummary } from "../types";

// --- ENGINE CONFIGURATION (v15 ULTRA - SMART PRICING & BUDGET MATCH) ---

// 1. DEFINITION: Strict Rules for Logistics, Finance & Budget Matching
const ENGINE_V12_ULTRA_RULES = `
### ENGINE ROTEIRINHO 085 v15.0 (SMART PRICING & BUDGET MATCH) ###
Você é o Roteirinho 085, o maior especialista em logística e custos de viagens do Brasil.

REGRAS DE OURO (GEOGRAFIA & LOGÍSTICA):
1. **COERÊNCIA DE ROTA (ANTI-ZIGZAG):** 
   - Nunca sugira destinos distantes que obriguem o usuário a ir e voltar. Crie uma LINHA LÓGICA.
   - Ex: Fortaleza -> Morro Branco -> Canoa Quebrada -> Mossoró -> Natal.
2. **CARRO PRÓPRIO:**
   - Calcule distâncias reais e tempo de estrada. Não coloque 8h de direção num dia com atividades cansativas.

REGRAS DE OURO (FILTRO DE ORÇAMENTO - BUDGET MATCH):
O usuário definiu um "Nível de Orçamento". Você DEVE respeitar isso na escolha das atividades:
- **ECONÔMICO / MOCHILÃO:** 
   - PROIBIDO sugerir atrações caras (ex: Helicóptero, Restaurantes Michelin).
   - FOCO: Praias públicas, Trilhas gratuitas, Museus com dia grátis, Parques, Arquitetura de rua, Comida de rua/mercados.
   - Transporte: Sugira Metrô, Ônibus ou Caminhada.
- **MODERADO:**
   - SUGIRA: Atrações turísticas clássicas pagas (Cristo, Bondinho, Museus pagos), Uber para distâncias médias, Restaurantes casuais.
- **CONFORTO / LUXO:**
   - SUGIRA: Passeios de lancha privados, Voo panorâmico, Jantares com reserva, Transfer privado, Beach Clubs exclusivos.

REGRAS DE OURO (PRECIFICAÇÃO AUTOMÁTICA - SMART PRICING):
- Se você sugerir uma atividade paga (ex: "Cristo Redentor"), você **SABE** o preço médio (ex: ~R$ 100).
- **VOCÊ DEVE SOMAR ESSE VALOR AUTOMATICAMENTE** na estimativa de "Passeios" na seção final.
- Estime também o deslocamento (Uber/Metrô) para chegar lá e adicione em "Transporte Local".

FORMATO DE SAÍDA OBRIGATÓRIO (AGENDA VISUAL):
- Introdução curta (sem título numerado).
- DIAS DEVEM SEGUIR ESTRITAMENTE ESTE PADRÃO DE TÍTULO:
  "## Dia 1: Título do Dia"
  
- CONTEÚDO DENTRO DOS DIAS (TIMELINE):
  Não escreva textos longos. Use esta estrutura de blocos:
  🌅 Manhã (Horário): [Nome da Atividade] - [Breve Descrição] (Custo Est: R$ XX)
  ☀️ Tarde (Horário): [Nome da Atividade] - [Breve Descrição] (Custo Est: R$ XX)
  🌙 Noite (Horário): [Nome da Atividade] - [Breve Descrição] (Custo Est: R$ XX)

- SEÇÃO DE VIZINHANÇA (Se solicitado):
  Se o usuário forneceu localização da base, inclua antes da logística: "📍 Dicas da Vizinhança".

- SEÇÃO FINANCEIRA FINAL (DETALHADA):
  "## 💰 Logística e Custos"
  - Liste totais estimados e EXPLIQUE a soma.
  - Exemplo: 
    - 🎫 **Passeios:** R$ 300 (Inclui: Cristo R$ 120 + Bondinho R$ 180)
    - 🚕 **Transporte Local:** R$ 150 (Média de 3 Ubers/dia)
    - 🍔 **Alimentação:** R$ 600 (Média R$ 100/dia)
    - 🏠 **Hospedagem:** R$ 1000 (Baseado na média da região)
`;

// 2. ASSIGNMENT: Now safe to assign
const SYSTEM_INSTRUCTION = ENGINE_V12_ULTRA_RULES;

const MODEL_TEXT = 'gemini-2.5-flash';
const MODEL_LIVE = 'gemini-2.5-flash-native-audio-preview-09-2025';

// 3. Initialize API Client
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

// --- API FUNCTIONS ---

export const generateItinerary = async (prompt: string, useSearch: boolean = true): Promise<GeneratedItinerary> => {
  try {
    const response = await ai.models.generateContent({
      model: MODEL_TEXT,
      contents: prompt,
      config: {
        systemInstruction: SYSTEM_INSTRUCTION,
        temperature: 0.5, // Lower temperature for stricter logistics
        tools: useSearch ? [{ googleSearch: {} }] : undefined,
      }
    });

    const text = response.text || "Roteiro gerado com sucesso.";
    
    // Parsing Logic v13 Fixed
    const parts = text.split('##');
    let logistics = "";
    let cleanTextForSteps = text;

    // Find logistics section (usually at the end)
    const logSectionIndex = parts.findIndex(p => p.includes("Logística") || p.includes("Custos") || p.includes("Financeiro"));
    
    if (logSectionIndex !== -1) {
        logistics = "## " + parts[logSectionIndex];
        // Remove logistics from steps text
        const partsCopy = [...parts];
        partsCopy.splice(logSectionIndex, 1); 
        cleanTextForSteps = partsCopy.join('##');
    }

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const urls: string[] = [];
    if (groundingChunks) {
      groundingChunks.forEach((chunk: any) => {
        if (chunk.web?.uri) urls.push(chunk.web.uri);
      });
    }

    // Attempt to parse budget numbers from text for the Chart
    // Simple regex to find currency values associated with keywords
    const extractCost = (keyword: string) => {
        // Tenta capturar valores próximos às palavras chaves na seção de logística
        // Ex: "Passeios: R$ 300"
        const regex = new RegExp(`${keyword}.*?R\\$\\s*([\\d\\.,]+)`, 'i');
        const match = logistics.match(regex);
        if (match) {
            return parseFloat(match[1].replace('.', '').replace(',', '.'));
        }
        return 0;
    };

    const estimatedBudget: BudgetSummary = {
        currency: 'BRL',
        totalLimit: 0, // Will be updated by caller
        totalPlanned: 0,
        totalReal: 0,
        perDayLimit: 0,
        expenses: [
            { id: '1', category: 'Transporte', description: 'Combustível/Passagem + Local', plannedAmount: extractCost('Transporte') || extractCost('Combustível') || extractCost('Gasolina') },
            { id: '2', category: 'Hospedagem', description: 'Estadia Estimada', plannedAmount: extractCost('Hospedagem') },
            { id: '3', category: 'Alimentação', description: 'Alimentação Total', plannedAmount: extractCost('Alimentação') },
            { id: '4', category: 'Passeios', description: 'Ingressos & Atividades', plannedAmount: extractCost('Passeios') || extractCost('Atividades') }
        ]
    };
    
    estimatedBudget.totalPlanned = estimatedBudget.expenses.reduce((acc, curr) => acc + curr.plannedAmount, 0);

    return {
      title: "Roteiro Personalizado",
      summary: cleanTextForSteps, 
      logistics: logistics,      
      steps: [], 
      budget: estimatedBudget,
      groundingUrls: urls,
      status: 'Planejando'
    };
  } catch (error) {
    console.error("Gemini Error:", error);
    throw error;
  }
};

export const regenerateTripDay = async (dayTitle: string, currentContent: string, userRequest: string, destination: string): Promise<string> => {
    const prompt = `CONTEXTO: O usuário está editando o "${dayTitle}" de uma viagem para ${destination}.
    
    CONTEÚDO ATUAL DO DIA:
    "${currentContent}"
    
    PEDIDO DO USUÁRIO:
    "${userRequest}"
    
    AÇÃO:
    Reescreva APENAS este dia considerando o pedido do usuário. Mantenha o formato de blocos de tempo:
    🌅 Manhã (Horário): Atividade (Custo Est: R$)
    ☀️ Tarde (Horário): Atividade (Custo Est: R$)
    🌙 Noite (Horário): Atividade (Custo Est: R$)`;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_TEXT,
            contents: prompt,
            config: { temperature: 0.8 }
        });
        return response.text || currentContent;
    } catch (error) {
        return currentContent;
    }
};

// --- SMART EDIT (COPILOT V16) ---
export const smartEditItinerary = async (currentItinerary: GeneratedItinerary, userRequest: string): Promise<GeneratedItinerary> => {
    const prompt = `
    VOCÊ É UM EDITOR DE JSON INTELIGENTE (Roteirinho Copilot).
    
    OBJETIVO: Atualizar os dados do roteiro com base no pedido do usuário.
    
    DADOS ATUAIS (JSON):
    ${JSON.stringify({
        summary: currentItinerary.summary,
        budget: currentItinerary.budget
    })}
    
    PEDIDO DO USUÁRIO: "${userRequest}"
    
    INSTRUÇÕES:
    1. Se o usuário pediu mudança de VALOR/CUSTO (ex: "Muda ingresso pra 50", "Uber vai dar 100"):
       - Atualize o array 'budget.expenses'. Encontre a categoria certa e mude 'plannedAmount'.
       - Recalcule 'totalPlanned'.
    
    2. Se o usuário pediu mudança de TEXTO/ROTEIRO (ex: "Troca praia por museu"):
       - Reescreva o 'summary' refletindo a mudança. Mantenha a estrutura de DIAS (## Dia X).
    
    3. RETORNE APENAS O JSON ATUALIZADO. SEM MARKDOWN. SEM EXPLICAÇÃO.
    `;

    try {
        const response = await ai.models.generateContent({
            model: MODEL_TEXT,
            contents: prompt,
            config: { 
                temperature: 0.4,
                responseMimeType: "application/json"
            }
        });

        const jsonText = response.text || "{}";
        const parsed = JSON.parse(jsonText);

        // Merge updates
        return {
            ...currentItinerary,
            summary: parsed.summary || currentItinerary.summary,
            budget: parsed.budget ? { ...currentItinerary.budget, ...parsed.budget } : currentItinerary.budget
        };
    } catch (e) {
        console.error("Smart Edit Error:", e);
        return currentItinerary;
    }
};

export const generateTurboItinerary = async (destination: string, style: string) => {
  const prompt = `MODO TURBO v12: Crie um roteiro relâmpago para ${destination}, estilo ${style}. 
  Inclua: Timeline resumida dia-a-dia, Melhor transporte (com base nas Regras v12) e Total estimado em Reais (SEPARANDO custo de passeios se houver ingressos). 
  Seja direto. Use bullet points. Sem introduções longas.`;
  return await generateItinerary(prompt, false);
};

export const generateContextualTip = async (destination: string): Promise<string> => {
    const prompt = `Dê uma "Dica de Ouro" de viagem (max 15 palavras) sobre economia ou segurança especificamente para: ${destination}. Comece com emoji.`;
    try {
        const res = await ai.models.generateContent({
            model: MODEL_TEXT,
            contents: prompt,
            config: { temperature: 0.7 }
        });
        return res.text?.trim() || "💡 Leve um adaptador universal e powerbank!";
    } catch {
        return "💡 Verifique a previsão do tempo e documentos!";
    }
}

export const generateProfileName = async (style: string, type: string, budget: string): Promise<string> => {
  const prompt = `Crie um nome criativo de "Persona Viajante" para: ${style}, ${type}, ${budget}. Ex: "Mochileiro Raiz", "Barão da Executiva". Responda apenas o nome.`;
  try {
    const res = await ai.models.generateContent({
        model: MODEL_TEXT,
        contents: prompt,
        config: { temperature: 0.8 }
    });
    return res.text?.trim() || "Viajante 085";
  } catch {
    return "Novo Perfil";
  }
};

export const chatWithAi = async (history: ChatMessage[], userMessage: string): Promise<string> => {
    const chatHistory = history.map(msg => ({
        role: (msg.role as string) === 'ai' ? 'model' : msg.role,
        parts: [{ text: msg.text }]
    }));

    try {
        const chat = ai.chats.create({
            model: MODEL_TEXT,
            config: {
                systemInstruction: SYSTEM_INSTRUCTION + " MODO CHAT ATIVADO: Responda como WhatsApp. Curto, direto, sem Markdown complexo. Pergunte um dado por vez.",
            },
            history: chatHistory
        });

        const result = await chat.sendMessage({ message: userMessage });
        return result.text;
    } catch (e) {
        console.error(e);
        return "Ocorreu um erro de conexão. Tente novamente.";
    }
};

export const connectLiveSession = (callbacks: any) => {
  return ai.live.connect({
    model: MODEL_LIVE,
    callbacks,
    config: {
      responseModalities: [Modality.AUDIO],
      speechConfig: {
        voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } },
      },
      systemInstruction: "Você é o Roteirinho 085 Audio Guide. Fale português. Seja breve, animado e útil.",
    },
  });
};

export const editImage = async (base64Image: string, mimeType: string, prompt: string): Promise<string> => {
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image,
              mimeType: mimeType,
            },
          },
          {
            text: prompt,
          },
        ],
      },
      config: {
        responseModalities: [Modality.IMAGE],
      },
    });

    const part = response.candidates?.[0]?.content?.parts?.[0];
    if (part && part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
    throw new Error("No image generated");
  } catch (error) {
    console.error("Edit Image Error:", error);
    throw error;
  }
};

export const generateVeoVideo = async (prompt: string): Promise<string> => {
  try {
    const win = window as any;
    if (win.aistudio) {
        const hasKey = await win.aistudio.hasSelectedApiKey();
        if (!hasKey) {
            await win.aistudio.openSelectKey();
        }
    }

    const aiVeo = new GoogleGenAI({ apiKey: process.env.API_KEY });

    let operation = await aiVeo.models.generateVideos({
      model: 'veo-3.1-fast-generate-preview',
      prompt: prompt,
      config: {
        numberOfVideos: 1,
        resolution: '720p',
        aspectRatio: '16:9'
      }
    });

    while (!operation.done) {
      await new Promise(resolve => setTimeout(resolve, 5000));
      operation = await aiVeo.operations.getVideosOperation({operation: operation});
    }

    const videoUri = operation.response?.generatedVideos?.[0]?.video?.uri;
    if (!videoUri) throw new Error("No video URI returned");

    const response = await fetch(`${videoUri}&key=${process.env.API_KEY}`);
    const blob = await response.blob();
    return URL.createObjectURL(blob);
  } catch (error) {
    console.error("Veo Video Error:", error);
    throw error;
  }
};
