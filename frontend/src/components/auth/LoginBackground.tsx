import { motion } from 'framer-motion'
import { useTranslation } from 'react-i18next'

interface LoginBackgroundProps {
  bgImage: string
}

export default function LoginBackground({ bgImage }: LoginBackgroundProps) {
  const { t } = useTranslation()

  return (
    <div className="relative hidden flex-1 overflow-hidden lg:flex">
      <motion.div
        initial={{ scale: 1 }}
        animate={{ scale: 1.1 }}
        transition={{ duration: 20, ease: "easeOut" }}
        className="absolute inset-0 bg-cover bg-center"
        style={{ backgroundImage: `url('${bgImage}')` }}
      />
      <div className="absolute inset-0 bg-gradient-to-r from-[var(--color-base)]/80 to-[var(--color-base)]/20 backdrop-blur-[2px]" />

      {/* Glow Effects */}
      <div className="absolute top-0 left-0 h-full w-full bg-[radial-gradient(circle_at_0%_0%,rgba(99,102,241,0.15),transparent_50%)]" />
      <div className="absolute bottom-0 right-0 h-full w-full bg-[radial-gradient(circle_at_100%_100%,rgba(59,130,246,0.1),transparent_50%)]" />

      <div className="relative z-10 flex flex-col justify-between p-12 lg:p-16">
        <div className="max-w-xl">
          <h1 className="text-6xl font-bold tracking-tight text-white lg:text-7xl drop-shadow-lg">
            {t('auth.welcome_title')}
          </h1>
          <p className="mt-4 text-lg font-light text-slate-300">
            {t('auth.welcome_subtitle')}
          </p>
        </div>
      </div>
    </div>
  )
}
