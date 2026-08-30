import React, { useState } from 'react';
import { Sparkles, RefreshCw, X, ArrowRight, Quote, BookOpen } from 'lucide-react';
import { CONTEMPLATIVE_SPARKS, getRandomSpark, type ContemplativeSpark } from '../../lib/prompts/dailySparks';

interface ContemplativeOracleModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSelectPrompt: (promptText: string, suggestedTag?: string) => void;
}

export const ContemplativeOracleModal: React.FC<ContemplativeOracleModalProps> = ({
  isOpen,
  onClose,
  onSelectPrompt,
}) => {
  const [currentSpark, setCurrentSpark] = useState<ContemplativeSpark>(() => getRandomSpark());
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  if (!isOpen) return null;

  const categories = [
    { id: 'all', label: 'All Sparks' },
    { id: 'stoic', label: 'Stoic' },
    { id: 'clarity', label: 'Clarity' },
    { id: 'gratitude', label: 'Gratitude' },
    { id: 'future_vision', label: 'Future' },
    { id: 'shadow_work', label: 'Shadow' },
    { id: 'mindfulness', label: 'Mindful' },
  ];

  const handleShuffle = () => {
    let pool = CONTEMPLATIVE_SPARKS;
    if (selectedCategory !== 'all') {
      pool = CONTEMPLATIVE_SPARKS.filter(s => s.category === selectedCategory);
    }
    const filtered = pool.filter(s => s.id !== currentSpark.id);
    const chosen = filtered.length > 0
      ? filtered[Math.floor(Math.random() * filtered.length)]
      : pool[0];
    if (chosen) setCurrentSpark(chosen);
  };

  const handleCategoryFilter = (catId: string) => {
    setSelectedCategory(catId);
    let pool = CONTEMPLATIVE_SPARKS;
    if (catId !== 'all') {
      pool = CONTEMPLATIVE_SPARKS.filter(s => s.category === catId);
    }
    if (pool.length > 0) {
      setCurrentSpark(pool[0]);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div 
        className="w-full max-w-xl rounded-3xl bg-[#14120e] border border-[#2e2820] shadow-2xl overflow-hidden flex flex-col max-h-[90vh] text-stone-200 sanctuary-bg"
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-stone-800/80 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-serif font-bold text-base text-stone-100">Contemplative Oracle</h2>
              <p className="text-[11px] text-stone-400">Curated philosophical & introspective inquiry cards</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-stone-400 hover:text-stone-100 rounded-lg hover:bg-stone-800/60 transition-colors cursor-pointer"
            aria-label="Close oracle"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Category filters */}
        <div className="px-6 py-2.5 border-b border-stone-800/60 flex items-center gap-1.5 overflow-x-auto">
          {categories.map((cat) => (
            <button
              key={cat.id}
              onClick={() => handleCategoryFilter(cat.id)}
              className={`px-2.5 py-1 text-xs rounded-lg font-medium whitespace-nowrap transition-all cursor-pointer ${
                selectedCategory === cat.id
                  ? 'bg-amber-400 text-stone-950 shadow-sm'
                  : 'bg-stone-900/60 text-stone-400 hover:bg-stone-800 hover:text-stone-200'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </div>

        {/* Main Oracle Card Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          <div className="p-6 rounded-2xl bg-[#1c1914] border border-[#332b21] shadow-lg relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-amber-500/5 rounded-full blur-3xl pointer-events-none" />
            
            <div className="flex items-center justify-between mb-4">
              <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-300 border border-amber-500/20 font-display">
                {currentSpark.categoryLabel}
              </span>
              <span className="text-[11px] text-stone-500">
                {currentSpark.context}
              </span>
            </div>

            {/* Quote Block if available */}
            {currentSpark.quote && (
              <div className="mb-5 p-3.5 rounded-xl bg-stone-950/60 border border-stone-800/80">
                <Quote className="w-4 h-4 text-amber-500/60 mb-1" />
                <p className="font-serif italic text-sm text-amber-100/90 leading-relaxed">
                  "{currentSpark.quote.text}"
                </p>
                <p className="text-right text-[11px] font-medium text-amber-400/80 mt-1">
                  — {currentSpark.quote.author}
                </p>
              </div>
            )}

            {/* Main Prompt */}
            <div>
              <p className="text-xs uppercase tracking-wider text-stone-400 font-semibold mb-1.5 flex items-center gap-1.5">
                <BookOpen className="w-3.5 h-3.5 text-amber-400" /> Reflection Question
              </p>
              <p className="font-serif text-lg text-stone-100 leading-relaxed">
                {currentSpark.prompt}
              </p>
            </div>
          </div>
        </div>

        {/* Action Footer */}
        <div className="px-6 py-4 border-t border-stone-800/80 bg-stone-950/60 flex items-center justify-between gap-3">
          <button
            id="oracle-shuffle-btn"
            onClick={handleShuffle}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-stone-300 bg-stone-900 hover:bg-stone-800 border border-stone-700/80 rounded-xl transition-all cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5 text-amber-400" />
            <span>Draw Another Card</span>
          </button>

          <button
            id="oracle-insert-prompt-btn"
            onClick={() => {
              onSelectPrompt(currentSpark.prompt, currentSpark.categoryLabel);
              onClose();
            }}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-stone-950 bg-amber-400 hover:bg-amber-300 rounded-xl shadow-md shadow-amber-500/20 transition-all hover:scale-[1.02] cursor-pointer"
          >
            <span>Begin Reflection With This</span>
            <ArrowRight className="w-3.5 h-3.5 text-stone-950" />
          </button>
        </div>
      </div>
    </div>
  );
};
