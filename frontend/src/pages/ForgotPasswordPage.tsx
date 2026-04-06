import { useForgotPassword } from '../hooks/useForgotPassword'
import ForgotPasswordForm from '../components/auth/ForgotPasswordForm'

export default function ForgotPasswordPage() {
  const { 
    email, 
    setEmail, 
    loading, 
    submitted, 
    handleSubmit 
  } = useForgotPassword()

  return (
    <div className="flex min-h-screen bg-[var(--color-base)] items-center justify-center p-4 text-white font-sans">
      <div className="relative w-full max-w-md overflow-hidden rounded-[2.5rem] border border-white/10 bg-[var(--color-surface-dark)]/80 p-8 sm:p-12 shadow-2xl backdrop-blur-2xl">

        {/* Decorative Glows */}
        <div className="absolute -left-20 -top-20 h-40 w-40 rounded-full bg-blue-500/20 blur-[80px] pointer-events-none" />
        <div className="absolute -right-20 -bottom-20 h-40 w-40 rounded-full bg-indigo-500/20 blur-[80px] pointer-events-none" />

        <ForgotPasswordForm
          email={email}
          setEmail={setEmail}
          loading={loading}
          submitted={submitted}
          onSubmit={handleSubmit}
        />
      </div>
    </div>
  )
}
