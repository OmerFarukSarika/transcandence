import { useEmailVerification } from '../hooks/useEmailVerification'
import VerificationStatus from '../components/auth/VerificationStatus'

export default function VerifyEmailPage() {
  const { status, message } = useEmailVerification()

  return (
    <div className="min-h-screen bg-[var(--color-base)] flex items-center justify-center p-4">
      {/* Background Orbs */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-blue-600/10 blur-[100px] rounded-full" />
      <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-indigo-600/10 blur-[100px] rounded-full" />

      <VerificationStatus status={status} message={message} />
    </div>
  )
}
