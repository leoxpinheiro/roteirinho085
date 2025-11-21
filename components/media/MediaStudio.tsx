import React, { useState, useRef } from 'react';
import { editImage, generateVeoVideo } from '../../services/geminiService';
import { Image as ImageIcon, Video, Wand2, Loader2, Upload } from 'lucide-react';

export const MediaStudio: React.FC = () => {
  const [mode, setMode] = useState<'image' | 'video'>('image');
  const [prompt, setPrompt] = useState('');
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [mimeType, setMimeType] = useState<string>('');
  const [resultUrl, setResultUrl] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        const base64 = reader.result as string;
        setSelectedImage(base64.split(',')[1]); // Store raw base64
        setMimeType(file.type);
      };
      reader.readAsDataURL(file);
    }
  };

  const handleGenerate = async () => {
      if (!prompt) return;
      setLoading(true);
      setResultUrl(null);
      try {
        if (mode === 'image') {
           if (!selectedImage) {
             alert("Por favor, selecione uma imagem.");
             setLoading(false);
             return;
           }
           const res = await editImage(selectedImage, mimeType, prompt);
           setResultUrl(res);
        } else {
           const res = await generateVeoVideo(prompt);
           setResultUrl(res);
        }
      } catch (error) {
        console.error(error);
        alert("Erro ao gerar mídia. Verifique o console.");
      } finally {
        setLoading(false);
      }
  };

  return (
    <div className="h-full p-6 overflow-y-auto">
        <div className="glass-panel rounded-3xl min-h-full flex flex-col overflow-hidden">
            <div className="flex border-b border-white/20">
                <button onClick={() => {setMode('image'); setResultUrl(null);}} className={`flex-1 p-4 font-bold flex items-center justify-center gap-2 ${mode === 'image' ? 'bg-white/40 text-neon-blue' : 'text-slate-500 hover:bg-white/20'}`}>
                    <ImageIcon /> Edição Mágica
                </button>
                <button onClick={() => {setMode('video'); setResultUrl(null);}} className={`flex-1 p-4 font-bold flex items-center justify-center gap-2 ${mode === 'video' ? 'bg-white/40 text-neon-purple' : 'text-slate-500 hover:bg-white/20'}`}>
                    <Video /> Veo Video
                </button>
            </div>
            
            <div className="flex-1 p-8 flex flex-col items-center justify-start text-center space-y-6">
                 
                 <div className="w-full max-w-md space-y-4">
                     {mode === 'image' && (
                       <div 
                         onClick={() => fileInputRef.current?.click()}
                         className="h-64 border-2 border-dashed border-slate-300 rounded-2xl flex flex-col items-center justify-center bg-white/30 cursor-pointer hover:bg-white/50 transition-colors relative overflow-hidden"
                       >
                         {selectedImage ? (
                           <img src={`data:${mimeType};base64,${selectedImage}`} alt="Preview" className="w-full h-full object-contain" />
                         ) : (
                           <>
                             <Upload className="text-slate-400 mb-2" size={32} />
                             <p className="text-slate-500">Clique para enviar imagem</p>
                           </>
                         )}
                         <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={handleFileChange} />
                       </div>
                     )}
                     
                     <textarea 
                        value={prompt}
                        onChange={e => setPrompt(e.target.value)}
                        placeholder={mode === 'image' ? "Descreva a edição (Ex: Adicione neve...)" : "Descreva o vídeo..."}
                        className="w-full p-4 rounded-xl bg-white/50 border border-white/40 focus:outline-none resize-none"
                        rows={3}
                     />
                     
                     <button 
                        onClick={handleGenerate}
                        disabled={loading || (!selectedImage && mode === 'image') || !prompt}
                        className="w-full py-4 bg-slate-800 text-white rounded-xl font-bold hover:bg-slate-700 flex items-center justify-center gap-2 disabled:opacity-50"
                     >
                        {loading ? <Loader2 className="animate-spin" /> : <><Wand2 size={20} /> Gerar</>}
                     </button>
                 </div>

                 {resultUrl && (
                   <div className="w-full max-w-md mt-8 animate-in slide-in-from-bottom-10 fade-in">
                      <h3 className="font-bold text-slate-700 mb-2">Resultado:</h3>
                      <div className="rounded-2xl overflow-hidden shadow-lg border border-white/50">
                        {mode === 'image' ? (
                          <img src={resultUrl} alt="Generated" className="w-full" />
                        ) : (
                          <video src={resultUrl} controls autoPlay loop className="w-full" />
                        )}
                      </div>
                   </div>
                 )}
            </div>
        </div>
    </div>
  );
};