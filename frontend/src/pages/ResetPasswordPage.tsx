import { useResetPassword } from '../hooks/useResetPassword'
import LanguageSwitcher from '../components/common/LanguageSwitcher'
import ResetPasswordForm from '../components/auth/ResetPasswordForm'

export default function ResetPasswordPage() {
  const {
    token,
    newPassword,
    setNewPassword,
    confirmPassword,
    setConfirmPassword,
    showPassword,
    togglePasswordVisibility,
    loading,
    success,
    handleSubmit
  } = useResetPassword()

  if (!token) return null

  return (
    <div className="flex min-h-screen bg-[var(--color-base)] items-center justify-center p-4 text-white font-sans">
      <div className="relative w-full max-w-md overflow-hidden rounded-[3rem] border border-white/10 bg-[var(--color-surface-dark)]/90 p-8 sm:p-12 shadow-2xl backdrop-blur-2xl">

        {/* Glow Effects */}
        <div className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-indigo-500/20 blur-[80px]" />
        <div className="absolute -right-20 -bottom-20 h-40 w-40 rounded-full bg-blue-500/20 blur-[80px]" />

        <div className="relative z-10">
          <header className="flex justify-between items-center mb-10">
            <h1 className="text-xl font-black italic tracking-widest text-indigo-500">42 CONN.</h1>
            <LanguageSwitcher />
          </header>

          <ResetPasswordForm
            newPassword={newPassword}
            setNewPassword={setNewPassword}
            confirmPassword={confirmPassword}
            setConfirmPassword={setConfirmPassword}
            showPassword={showPassword}
            togglePasswordVisibility={togglePasswordVisibility}
            loading={loading}
            success={success}
            onSubmit={handleSubmit}
          />
        </div>
      </div>

      <style>{`
        .glow-indigo {
          box-shadow: 0 0 30px rgba(99, 102, 241, 0.15);
        }
      `}</style>
    </div>
  )
}
