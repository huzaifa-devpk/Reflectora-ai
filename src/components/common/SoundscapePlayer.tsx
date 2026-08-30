import React, { useState, useEffect } from 'react';
import { CloudRain, Flame, Disc, Volume2, VolumeX, Sparkles } from 'lucide-react';
import { soundscape, type SoundscapeType } from '../../lib/audio/soundscape';

export const SoundscapePlayer: React.FC = () => {
  const [currentMode, setCurrentMode] = useState<SoundscapeType>('off');
  const [volume, setVolume] = useState(0.35);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    return () => {
      soundscape.stop();
    };
  }, []);

  const handleSelectMode = (mode: SoundscapeType) => {
    if (currentMode === mode) {
      soundscape.stop();
      setCurrentMode('off');
    } else {
      soundscape.play(mode);
      setCurrentMode(mode);
    }
  };

  const handleVolumeChange = (newVol: number) => {
    setVolume(newVol);
    soundscape.setVolume(newVol);
  };

  const modes: Array<{ id: SoundscapeType; label: string; icon: any; color: string }> = [
    { id: 'rain', label: 'Rain & Mist', icon: CloudRain, color: 'text-sky-400' },
    { id: 'hearth', label: 'Warm Hearth', icon: Flame, color: 'text-amber-400' },
    { id: 'zen', label: '432Hz Zen', icon: Disc, color: 'text-emerald-400' },
  ];

  return (
    <div className="relative">
      {/* Main trigger pill */}
      <button
        id="soundscape-toggle-btn"
        onClick={() => setIsExpanded(!isExpanded)}
        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all cursor-pointer ${
          currentMode !== 'off'
            ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-sm shadow-amber-500/10'
            : 'bg-stone-900/80 border-stone-800 text-stone-400 hover:text-stone-200 hover:border-stone-700'
        }`}
        title="Ambient Sanctuary Soundscapes"
      >
        <Volume2 className={`w-3.5 h-3.5 ${currentMode !== 'off' ? 'text-amber-400 animate-pulse' : 'text-stone-500'}`} />
        <span className="hidden sm:inline">
          {currentMode === 'off' ? 'Ambience' : modes.find(m => m.id === currentMode)?.label}
        </span>
        {currentMode !== 'off' && (
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-ping" />
        )}
      </button>

      {/* Expanded popup panel */}
      {isExpanded && (
        <div className="absolute right-0 bottom-full mb-2 w-64 p-3 rounded-2xl bg-[#171512] border border-[#2a251e] shadow-2xl text-stone-200 z-50 animate-in fade-in zoom-in-95 duration-150">
          <div className="flex items-center justify-between pb-2 mb-2.5 border-b border-stone-800/80">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-stone-200 font-serif">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>Sanctuary Ambience</span>
            </div>
            {currentMode !== 'off' && (
              <button
                onClick={() => handleSelectMode(currentMode)}
                className="text-[10px] text-stone-400 hover:text-rose-400 transition-colors cursor-pointer"
              >
                Turn off
              </button>
            )}
          </div>

          {/* Sound selection pills */}
          <div className="grid grid-cols-3 gap-1.5 mb-3">
            {modes.map((m) => {
              const Icon = m.icon;
              const active = currentMode === m.id;
              return (
                <button
                  key={m.id}
                  id={`soundscape-mode-${m.id}`}
                  onClick={() => handleSelectMode(m.id)}
                  className={`flex flex-col items-center justify-center p-2 rounded-xl border text-[11px] font-medium transition-all cursor-pointer ${
                    active
                      ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-sm'
                      : 'bg-stone-900/60 border-stone-800/80 text-stone-400 hover:bg-stone-800/60 hover:text-stone-200'
                  }`}
                >
                  <Icon className={`w-4 h-4 mb-1 ${active ? m.color : 'text-stone-400'}`} />
                  <span className="text-[10px] text-center leading-tight">{m.label.split(' ')[0]}</span>
                </button>
              );
            })}
          </div>

          {/* Volume slider */}
          {currentMode !== 'off' && (
            <div className="pt-2 border-t border-stone-800/60">
              <div className="flex items-center justify-between text-[10px] text-stone-400 mb-1">
                <span>Volume</span>
                <span>{Math.round(volume * 100)}%</span>
              </div>
              <div className="flex items-center gap-2">
                <VolumeX className="w-3 h-3 text-stone-500 shrink-0" />
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.05"
                  value={volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-full h-1 bg-stone-800 rounded-lg appearance-none cursor-pointer accent-amber-400"
                />
                <Volume2 className="w-3 h-3 text-stone-400 shrink-0" />
              </div>
            </div>
          )}

          <p className="mt-2.5 text-[9px] text-stone-500 text-center">
            Generative Web Audio • Zero external downloads
          </p>
        </div>
      )}
    </div>
  );
};
