import { useRegisterManager } from '../hooks/useRegisterManager'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import LoginBackground from '../components/auth/LoginBackground'
import RegisterForm from '../components/auth/RegisterForm'

export default function RegisterPage() {
  const {
    bgImage,
    formData,
    updateField,
    countriesList,
    loading,
    nicknameStatus,
    emailStatus,
    checkNickname,
    checkEmail,
    handleRegister
  } = useRegisterManager()

  return (
    <div className="flex min-h-screen bg-[var(--color-base)] font-sans text-slate-50">
      {/* Left: Background Illustration (Reusing LoginBackground for consistency) */}
      <LoginBackground bgImage={bgImage} />

      {/* Right: Form Panel */}
      <div className="relative flex w-full flex-col justify-center border-l border-[var(--color-border-glow)] bg-[var(--color-surface-dark)] px-8 py-12 sm:px-12 backdrop-blur-xl lg:w-[480px] lg:px-14">
        <div className="mb-8 flex items-center justify-between">
          <p className="text-sm font-semibold tracking-widest text-indigo-500 uppercase lg:hidden">
            42 CONN.
          </p>
          <LanguageSwitcher />
        </div>

        <RegisterForm
          formData={formData}
          updateField={updateField}
          countriesList={countriesList}
          loading={loading}
          nicknameStatus={nicknameStatus}
          emailStatus={emailStatus}
          checkNickname={checkNickname}
          checkEmail={checkEmail}
          onSubmit={handleRegister}
        />
      </div>
    </div>
  )
}
