import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Play, ChevronUp, ChevronDown, Minus, Plus,
  FlipHorizontal, Timer, Sun, Moon
} from 'lucide-react';
import DBELogo from '../components/DBELogo';
import TeleprompterReader from '../components/teleprompter/TeleprompterReader';
import type { TeleprompterSettings } from '../types';
import {
  TELEPROMPTER_ALIGNMENT_OPTIONS,
  readStoredTeleprompterSettings,
  saveStoredTeleprompterSettings,
} from '../constants/teleprompter';

const TeleprompterQuick: React.FC = () => {
  const navigate = useNavigate();
  const [text, setText] = useState('');
  const [isStarted, setIsStarted] = useState(false);
  const [settings, setSettings] = useState<TeleprompterSettings>(readStoredTeleprompterSettings);

  const updateSetting = <K extends keyof TeleprompterSettings>(key: K, value: TeleprompterSettings[K]) => {
    setSettings(prev => {
      const next = { ...prev, [key]: value };
      saveStoredTeleprompterSettings(next);
      return next;
    });
  };

  if (isStarted && text.trim()) {
    return (
      <TeleprompterReader 
        text={text} 
        settings={settings} 
        onExit={() => setIsStarted(false)}
        updateSettings={(newSettings) => {
          const updated = { ...settings, ...newSettings };
          setSettings(updated);
          saveStoredTeleprompterSettings(updated);
        }}
        autoStart
      />
    );
  }

  return (
    <div className="min-h-screen bg-dbe-darker text-white">
      <header className="sticky top-0 z-10 bg-dbe-darker/95 backdrop-blur-md border-b border-zinc-800 px-4 py-3 flex items-center gap-3">
        <button onClick={() => navigate('/')} className="btn-ghost p-2">
          <ArrowLeft size={20} />
        </button>
        <DBELogo className="h-7" />
        <h1 className="text-base font-bold">Teleprompter Rápido</h1>
      </header>

      <main className="max-w-2xl mx-auto px-4 py-6 space-y-5">

        {/* Settings strip */}
        <div className="card p-4">
          <p className="text-xs uppercase font-bold tracking-widest text-zinc-500 mb-4">Configurações de Leitura</p>
          <div className="grid grid-cols-2 gap-4">
            {/* Speed */}
            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-medium">Velocidade</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateSetting('speed', Math.max(0.5, +(settings.speed - 0.5).toFixed(1)))}
                  className="btn-ghost p-2 rounded-lg border border-zinc-800"
                >
                  <Minus size={14} />
                </button>
                <span className="flex-1 text-center text-lg font-bold text-dbe-blue tabular-nums">{settings.speed.toFixed(1)}x</span>
                <button
                  onClick={() => updateSetting('speed', Math.min(10, +(settings.speed + 0.5).toFixed(1)))}
                  className="btn-ghost p-2 rounded-lg border border-zinc-800"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Font size */}
            <div className="space-y-2">
              <label className="text-xs text-zinc-400 font-medium">Tamanho da fonte</label>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => updateSetting('fontSize', Math.max(20, settings.fontSize - 4))}
                  className="btn-ghost p-2 rounded-lg border border-zinc-800"
                >
                  <ChevronDown size={14} />
                </button>
                <span className="flex-1 text-center text-lg font-bold text-dbe-blue tabular-nums">{settings.fontSize}px</span>
                <button
                  onClick={() => updateSetting('fontSize', Math.min(120, settings.fontSize + 4))}
                  className="btn-ghost p-2 rounded-lg border border-zinc-800"
                >
                  <ChevronUp size={14} />
                </button>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-4">
            <div className="flex items-center justify-between p-3 bg-zinc-900 rounded-lg">
              <div className="flex items-center gap-3">
                <FlipHorizontal size={18} className="text-zinc-500" />
                <span className="text-sm font-medium">Espelhar texto</span>
              </div>
              <button
                onClick={() => updateSetting('isMirrored', !settings.isMirrored)}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.isMirrored ? 'bg-dbe-blue' : 'bg-zinc-700'}`}
                title="Espelhar texto"
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.isMirrored ? 'left-7' : 'left-1'}`} />
              </button>
            </div>

            <div className="flex items-center justify-between p-3 bg-zinc-900 rounded-lg">
              <div className="flex items-center gap-3">
                <Timer size={18} className="text-zinc-500" />
                <span className="text-sm font-medium">Contagem</span>
              </div>
              <button
                onClick={() => updateSetting('enableCountdown', !settings.enableCountdown)}
                className={`w-12 h-6 rounded-full transition-colors relative ${settings.enableCountdown ? 'bg-dbe-blue' : 'bg-zinc-700'}`}
                title="Contagem regressiva"
              >
                <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.enableCountdown ? 'left-7' : 'left-1'}`} />
              </button>
            </div>
          </div>

          <div className="mt-4">
            <div className="flex justify-between mb-1">
              <p className="text-xs text-zinc-400 font-medium">Largura do texto</p>
              <span className="text-xs font-bold text-dbe-blue">{settings.width}%</span>
            </div>
            <input
              type="range"
              min="30"
              max="100"
              value={settings.width}
              onChange={(e) => updateSetting('width', parseInt(e.target.value, 10))}
              className="w-full accent-dbe-blue"
            />
          </div>

          <div className="mt-4">
            <p className="text-xs text-zinc-400 font-medium mb-2">Alinhamento do texto</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {TELEPROMPTER_ALIGNMENT_OPTIONS.map(({ value, shortLabel, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => updateSetting('textAlign', value)}
                  className={`flex items-center justify-center gap-2 p-2 rounded-lg border transition-all text-xs font-bold ${settings.textAlign === value ? 'border-dbe-blue bg-dbe-blue/10 text-dbe-blue' : 'border-zinc-800 bg-zinc-900 text-zinc-400 hover:text-white'}`}
                  title={shortLabel}
                >
                  <Icon size={14} />
                  {shortLabel}
                </button>
              ))}
            </div>
          </div>

          <div className="flex gap-2 mt-4">
            <button
              onClick={() => {
                const updated = { ...settings, theme: 'dark' as const, bgColor: '#000000', textColor: '#ffffff' };
                setSettings(updated);
                saveStoredTeleprompterSettings(updated);
              }}
              className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg border transition-all text-xs font-bold ${settings.theme === 'dark' ? 'border-dbe-blue bg-dbe-blue/10 text-dbe-blue' : 'border-zinc-800 bg-zinc-900 text-zinc-400'}`}
            >
              <Moon size={14} />
              Escuro
            </button>
            <button
              onClick={() => {
                const updated = { ...settings, theme: 'light' as const, bgColor: '#ffffff', textColor: '#000000' };
                setSettings(updated);
                saveStoredTeleprompterSettings(updated);
              }}
              className={`flex-1 flex items-center justify-center gap-2 p-2 rounded-lg border transition-all text-xs font-bold ${settings.theme === 'light' ? 'border-dbe-blue bg-dbe-blue/10 text-dbe-blue' : 'border-zinc-800 bg-zinc-900 text-zinc-400'}`}
            >
              <Sun size={14} />
              Claro
            </button>
          </div>

          {/* Preview mini */}
          <div className="mt-4 bg-black rounded-lg p-3 overflow-hidden h-16 flex items-center justify-center">
            <span style={{ fontSize: `${Math.min(settings.fontSize * 0.5, 32)}px`, color: settings.textColor || '#fff', fontWeight: 600, textAlign: settings.textAlign || 'center', width: '100%' }}>
              Prévia do texto
            </span>
          </div>
        </div>

        {/* Text area */}
        <div className="card p-4 space-y-3">
          <p className="text-xs uppercase font-bold tracking-widest text-zinc-500">Texto para leitura</p>
          <p className="text-xs text-zinc-500">Cole ou escreva aqui. Não será salvo.</p>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            className="input-field text-base p-4 font-sans resize-none"
            style={{ minHeight: '35vh' }}
            placeholder="Cole seu roteiro aqui..."
          />
        </div>

        <button 
          onClick={() => setIsStarted(true)}
          disabled={!text.trim()}
          className="btn-primary w-full py-4 text-lg font-bold shadow-2xl shadow-dbe-blue/30"
        >
          <Play size={20} fill="currentColor" />
          Iniciar Leitura
        </button>

        <p className="text-center text-xs text-zinc-600 pb-6">
          As configurações de leitura são salvas automaticamente.
        </p>
      </main>
    </div>
  );
};

export default TeleprompterQuick;
