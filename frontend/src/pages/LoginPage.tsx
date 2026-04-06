import { useLocation } from 'react-router-dom'
import { useLoginManager } from '../hooks/useLoginManager'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import LoginBackground from '../components/auth/LoginBackground'
import LoginForm from '../components/auth/LoginForm'
import TwoFactorForm from '../components/auth/TwoFactorForm'

export default function LoginPage() {
  const location = useLocation()
  const {
    bgImage,
    identifier,
    setIdentifier,
    password,
    setPassword,
    loading,
    handleLogin,
    requires2fa,
    reset2fa,
    twoFaUsername,
    twoFaCode,
    setTwoFaCode,
    twoFaLoading,
    handle2Fa
  } = useLoginManager()

  return (
    <div className="flex min-h-screen bg-[var(--color-base)] font-sans text-slate-50">
      {/* Left: Background Illustration */}
      <LoginBackground bgImage={bgImage} />

      {/* Right: Form Panel */}
      <div className="relative flex w-full flex-col justify-center border-l border-[var(--color-border-glow)] bg-[var(--color-surface-dark)] px-8 py-12 sm:px-12 backdrop-blur-xl lg:w-[480px] lg:px-14">
        <div className="mb-8 flex items-center justify-between">
          <p className="text-sm font-semibold tracking-widest text-indigo-500 uppercase lg:hidden">
            42 CONN.
          </p>
          <LanguageSwitcher />
        </div>

        {!requires2fa ? (
          <LoginForm
            identifier={identifier}
            setIdentifier={setIdentifier}
            password={password}
            setPassword={setPassword}
            loading={loading}
            onSubmit={handleLogin}
            registeredUsername={location.state?.registeredUsername}
          />
        ) : (
          <TwoFactorForm
            twoFaUsername={twoFaUsername}
            twoFaCode={twoFaCode}
            setTwoFaCode={setTwoFaCode}
            twoFaLoading={twoFaLoading}
            onSubmit={handle2Fa}
            onBack={reset2fa}
          />
        )}
      </div>
    </div>
  )
}
