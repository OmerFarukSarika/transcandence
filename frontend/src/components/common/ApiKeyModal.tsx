import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Check, Copy, X } from 'lucide-react';

interface ApiKeyModalProps {
  isOpen: boolean;
  onClose: () => void;
  apiKey: string;
}

export default function ApiKeyModal({ isOpen, onClose, apiKey }: ApiKeyModalProps) {
  const { t } = useTranslation();
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const handleCopy = () => {
    navigator.clipboard.writeText(apiKey);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div 
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      ></div>
      <div className="relative bg-[#1A1F2C] border border-[#2D3342] rounded-2xl p-6 w-full max-w-md shadow-2xl">
        <button 
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-white transition-colors"
        >
          <X className="w-5 h-5" />
        </button>
        
        <h3 className="text-xl font-bold text-white mb-2">
          {t('settings.apiKeyPopupTitle')}
        </h3>
        
        <p className="text-sm text-slate-400 mb-6 leading-relaxed">
          {t('settings.apiKeyPopupDesc')}
        </p>
        
        <div className="flex items-center gap-3 bg-[#111420] border border-[#2D3342] border-opacity-50 p-3 rounded-xl mb-6">
          <input 
            type="text" 
            readOnly 
            value={apiKey} 
            className="w-full bg-transparent text-white focus:outline-none font-mono text-sm"
          />
          <button 
            onClick={handleCopy}
            className="flex items-center gap-2 px-3 py-1.5 bg-[#4F46E5] hover:bg-[#4338CA] text-white rounded-lg transition-colors font-medium text-sm whitespace-nowrap"
          >
            {copied ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
            {copied ? t('settings.copySuccess') : t('settings.copyBtn')}
          </button>
        </div>

        <div className="flex justify-end">
          <button 
            onClick={onClose}
            className="px-5 py-2.5 bg-[#2D3342] hover:bg-[#3A4155] text-white font-medium rounded-xl transition-colors"
          >
            {t('settings.closeBtn')}
          </button>
        </div>
      </div>
    </div>
  );
}
