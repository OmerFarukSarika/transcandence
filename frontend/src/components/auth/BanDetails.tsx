import { useTranslation } from 'react-i18next'

interface BanDetailsProps {
  nickname: string
  reason: string
}

export default function BanDetails({ nickname, reason }: BanDetailsProps) {
  const { t } = useTranslation()

  return (
    <div className="bg-rose-500/5 border border-rose-500/10 rounded-2xl p-5 mb-8">
      <div className="flex items-center gap-3 mb-3">
        <div className="w-8 h-8 rounded-full bg-rose-500/10 flex items-center justify-center text-rose-500 font-bold">
          @
        </div>
        <div>
          <span className="block text-xs uppercase tracking-wider text-slate-500 font-bold">
            {t('admin.banned_target_user', 'Target User')}
          </span>
          <span className="text-white font-semibold">@{nickname}</span>
        </div>
      </div>

      <div className="space-y-1 mt-4">
        <span className="block text-xs uppercase tracking-wider text-slate-500 font-bold">
          {t('admin.banned_reason_for_suspension', 'Reason for Suspension')}
        </span>
        <p className="text-rose-200 bg-rose-500/10 p-3 rounded-lg border border-rose-500/20 italic">
          "{reason}"
        </p>
      </div>
    </div>
  )
}
