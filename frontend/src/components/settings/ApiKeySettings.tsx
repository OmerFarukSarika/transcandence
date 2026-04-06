import React, { useState } from 'react'
import { Key } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useApiKey } from '../../hooks/useApiKey'
import ApiKeyModal from '../common/ApiKeyModal'

export default function ApiKeySettings() {
  const { t } = useTranslation()
  const { generateApiKey, loading, error, clearApiKey } = useApiKey()
  const [apiKey, setApiKey] = useState<string | null>(null)
  const [isModalOpen, setIsModalOpen] = useState(false)

  const handleGenerateClick = async () => {
    const key = await generateApiKey()
    if (key) {
      setApiKey(key)
      setIsModalOpen(true)
    }
  }

  const handleCloseModal = () => {
    setIsModalOpen(false)
    clearApiKey()
    setApiKey(null)
  }

  return (
    <div className="bg-[#1A1F2C] border border-[#2D3342] rounded-3xl p-6 sm:p-8 relative overflow-hidden group">
      {/* Background decoration */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-indigo-500/5 rounded-full blur-3xl -mx-32 -my-32 transition-transform group-hover:scale-110 pointer-events-none" />

      <div className="relative z-10">
        <div className="flex items-center gap-4 mb-8">
          <div className="w-12 h-12 rounded-2xl bg-indigo-500/10 flex items-center justify-center border border-indigo-500/20">
            <Key className="w-6 h-6 text-indigo-400" />
          </div>
          <div>
            <h2 className="text-xl font-bold text-white mb-1">
              {t('settings.apiKeyTitle')}
            </h2>
            <p className="text-slate-400 text-sm">
              {t('settings.apiKeyDesc')}
            </p>
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-500/10 border border-red-500/20 rounded-xl text-red-400 text-sm">
            {error}
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-4">
          <button
            onClick={handleGenerateClick}
            disabled={loading}
            className="flex-1 sm:flex-none justify-center flex items-center gap-2 px-6 py-3 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-xl transition-all shadow-lg shadow-indigo-500/20"
          >
            {loading ? (
              <span className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            ) : (
              <Key className="w-4 h-4" />
            )}
            {t('settings.generateApiKeyBtn')}
          </button>
        </div>
      </div>

      {isModalOpen && apiKey && (
        <ApiKeyModal 
          isOpen={isModalOpen}
          apiKey={apiKey}
          onClose={handleCloseModal}
        />
      )}
    </div>
  )
}
