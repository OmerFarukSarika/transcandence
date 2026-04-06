import { motion } from 'framer-motion'
import { BarChart3, Download, Loader2, Calendar as CalendarIcon, FileDown } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import DatePicker from 'react-datepicker'
import "react-datepicker/dist/react-datepicker.css"
import { format } from 'date-fns'

interface AnalyticsHeaderProps {
  period: number
  setPeriod: (p: number) => void
  startDate: Date | null
  setStartDate: (d: Date | null) => void
  endDate: Date | null
  setEndDate: (d: Date | null) => void
  downloading: boolean
  pdfExporting: boolean
  onExportCSV: () => void
  onExportPDF: () => void
  refreshing?: boolean
}

export default function AnalyticsHeader({
  period,
  setPeriod,
  startDate,
  setStartDate,
  endDate,
  setEndDate,
  downloading,
  pdfExporting,
  onExportCSV,
  onExportPDF,
  refreshing
}: AnalyticsHeaderProps) {
  const { t } = useTranslation()

  const handlePeriodClick = (p: number) => {
    setPeriod(p)
    setStartDate(null)
    setEndDate(null)
  }

  return (
    <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-8 pb-8 border-b border-white/5 relative">
      {/* Refreshing Indicator */}
      {refreshing && (
        <div className="absolute top-0 right-0 flex items-center gap-2 text-blue-400 text-xs font-bold animate-pulse">
          <Loader2 className="w-3 h-3 animate-spin" />
          {t('analytics.live_updating')}
        </div>
      )}

      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
      >
        <div className="flex items-center gap-4 mb-3">
          <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 glow-blue">
            <BarChart3 size={32} />
          </div>
          <h1 className="text-4xl font-black text-white tracking-tight text-gradient-white">
            {t('analytics.title')}
          </h1>
        </div>
        <p className="text-slate-400 text-lg max-w-2xl">{t('analytics.subtitle')}</p>
      </motion.div>

      <motion.div
        initial={{ opacity: 0, x: 20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-wrap items-center gap-4 w-full lg:w-auto"
      >
        {/* Date Presets */}
        <div className="flex items-center bg-[var(--color-surface-dark)]/50 border border-white/5 rounded-2xl p-1.5 backdrop-blur-md">
          {[0, 7, 14, 30].map((p) => (
            <button
              key={p}
              onClick={() => handlePeriodClick(p)}
              className={`px-4 py-2 rounded-xl text-sm font-bold transition-all ${period === p && !startDate ? 'bg-blue-600 text-white shadow-lg shadow-blue-500/20' : 'text-slate-400 hover:text-white hover:bg-white/5'}`}
            >
              {t(`analytics.period_${p}`)}
            </button>
          ))}
        </div>

        {/* Custom Range Picker */}
        <div className="relative group">
          <DatePicker
            selectsRange={true}
            startDate={startDate || undefined}
            endDate={endDate || undefined}
            onChange={(update: [Date | null, Date | null]) => {
              setStartDate(update[0]);
              setEndDate(update[1]);
              if (update[0] && update[1]) setPeriod(-1); // Custom range indicator
            }}
            customInput={
              <button className={`flex items-center gap-2 px-4 py-3 rounded-2xl border transition-all ${startDate && endDate ? 'bg-blue-600/20 border-blue-500/50 text-blue-400' : 'bg-white/5 border-white/10 text-slate-400 hover:text-white hover:bg-white/10'}`}>
                <CalendarIcon size={18} />
                <span className="text-sm font-bold">
                  {startDate && endDate 
                    ? `${format(startDate, 'dd MMM')} - ${format(endDate, 'dd MMM')}`
                    : t('analytics.select_range')}
                </span>
              </button>
            }
            shouldCloseOnSelect={true}
            calendarClassName="analytics-datepicker"
          />
        </div>

        {/* Export Buttons */}
        <div className="flex items-center gap-2">
          <button
            onClick={onExportPDF}
            disabled={pdfExporting}
            title={t('analytics.export_pdf')}
            className="p-4 rounded-2xl bg-white/5 hover:bg-white/10 border border-white/10 text-white transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {pdfExporting ? <Loader2 className="w-5 h-5 animate-spin" /> : <FileDown className="w-5 h-5 text-red-400" />}
          </button>

          <button
            onClick={onExportCSV}
            disabled={downloading}
            title={t('analytics.export_csv')}
            className="flex items-center justify-center gap-2 bg-white/5 hover:bg-white/10 text-white font-bold px-6 py-4 rounded-2xl border border-white/10 transition-all hover:scale-105 active:scale-95 disabled:opacity-50"
          >
            {downloading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Download className="w-5 h-5 text-green-400" />}
            <span className="text-xs uppercase tracking-widest font-black">{t('analytics.csv')}</span>
          </button>
        </div>
      </motion.div>

      <style>{`
        .analytics-datepicker {
          background-color: #0f172a !important;
          border: 1px solid rgba(255,255,255,0.1) !important;
          border-radius: 1rem !important;
          color: white !important;
          font-family: inherit !important;
          padding: 1rem !important;
          box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5) !important;
        }
        .react-datepicker__header {
          background-color: transparent !important;
          border-bottom: 1px solid rgba(255,255,255,0.05) !important;
        }
        .react-datepicker__current-month, .react-datepicker__day-name, .react-datepicker__day {
          color: white !important;
        }
        .react-datepicker__day:hover {
          background-color: rgba(255,255,255,0.1) !important;
          border-radius: 0.5rem !important;
        }
        .react-datepicker__day--selected, .react-datepicker__day--in-range {
          background-color: #2563eb !important;
          border-radius: 0.5rem !important;
        }
        .react-datepicker__day--keyboard-selected {
          background-color: transparent !important;
        }
        .react-datepicker__navigation-icon::before {
          border-color: white !important;
        }
      `}</style>
    </div>
  )
}
