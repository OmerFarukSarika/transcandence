import { useTranslation } from 'react-i18next'
import { useOAuthManager } from '../hooks/useOAuthManager'
import NicknameStep from '../components/auth/NicknameStep'

export default function OAuthCallbackPage() {
  const { t } = useTranslation()
  const {
    status,
    nickname,
    setNickname,
    loading,
    error,
    handleSubmit
  } = useOAuthManager()

  if (status !== 'incomplete') {
    return (
      <div className="flex min-h-screen bg-[var(--color-base)] items-center justify-center text-white">
        {t('common.loading')}
      </div>
    )
  }

  return (
    <NicknameStep
      nickname={nickname}
      setNickname={setNickname}
      loading={loading}
      error={error}
      onSubmit={handleSubmit}
    />
  )
}