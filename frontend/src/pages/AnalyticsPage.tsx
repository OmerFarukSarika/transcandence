import { useRef, useState } from 'react'
import { Loader2 } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import { useAnalyticsManager } from '../hooks/useAnalyticsManager'
import SidebarLayout from '../components/common/SidebarLayout'
import AnalyticsHeader from '../components/Analytics/AnalyticsHeader'
import AnalyticsDashboard from '../components/Analytics/AnalyticsDashboard'
import { toPng } from 'html-to-image'
import { jsPDF } from 'jspdf'
import toast from 'react-hot-toast'

export default function AnalyticsPage() {
  const { t } = useTranslation()
  const dashboardRef = useRef<HTMLDivElement>(null)
  const [pdfExporting, setPdfExporting] = useState(false)

  const {
    period,
    setPeriod,
    startDate,
    setStartDate,
    endDate,
    setEndDate,
    data,
    loading,
    refreshing,
    downloading,
    handleExportCSV
  } = useAnalyticsManager()

  const handleExportPDF = async () => {
    if (!dashboardRef.current) return
    
    try {
      setPdfExporting(true)
      const toastId = toast.loading(t('analytics.pdf_preparing'))
      
      // 🚀 MODERN CAPTURE: html-to-image supports oklch(), gradients, and all Tailwind 4 features
      const imgData = await toPng(dashboardRef.current, {
        quality: 1,
        pixelRatio: 2,
        backgroundColor: '#020617', // Match slate-950
        style: {
          borderRadius: '0' // Ensure clean edges for PDF
        }
      })
      
      const pdf = new jsPDF({
        orientation: 'portrait',
        unit: 'px',
        format: 'a4'
      })
      
      const pdfWidth = pdf.internal.pageSize.getWidth()
      const pdfHeight = pdf.internal.pageSize.getHeight()
      
      // Calculate dimensions to fit A4
      const img = new Image()
      img.src = imgData
      await new Promise(resolve => img.onload = resolve)
      
      const imgWidth = img.width
      const imgHeight = img.height
      const ratio = Math.min(pdfWidth / imgWidth, (pdfHeight - 40) / imgHeight)
      
      const finalWidth = imgWidth * ratio
      const finalHeight = imgHeight * ratio
      const imgX = (pdfWidth - finalWidth) / 2
      const imgY = 20 // Top margin
      
      pdf.addImage(imgData, 'PNG', imgX, imgY, finalWidth, finalHeight)
      pdf.save(`analytics_report_${new Date().getTime()}.pdf`)
      
      toast.success(t('analytics.pdf_success'), { id: toastId })
    } catch (error) {
      console.error('PDF Export Error:', error)
      toast.error(t('analytics.pdf_error'))
    } finally {
      setPdfExporting(false)
    }
  }

  if (loading && !data) {
    return (
      <SidebarLayout rightPanel={null}>
        <div className="flex flex-col justify-center items-center min-h-[60vh] gap-4">
          <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
          <p className="text-slate-400 font-medium tracking-wide animate-pulse">{t('analytics.loading_data')}</p>
        </div>
      </SidebarLayout>
    )
  }

  return (
    <SidebarLayout rightPanel={null}>
      <div className="p-4 md:p-8 lg:p-12 w-full mb-20 space-y-12">
        {/* Header Section */}
        <AnalyticsHeader
          period={period}
          setPeriod={setPeriod}
          startDate={startDate}
          setStartDate={setStartDate}
          endDate={endDate}
          setEndDate={setEndDate}
          downloading={downloading}
          pdfExporting={pdfExporting}
          onExportCSV={handleExportCSV}
          onExportPDF={handleExportPDF}
          refreshing={refreshing}
        />

        {/* Dashboard Grid */}
        <div ref={dashboardRef}>
          <AnalyticsDashboard data={data} />
        </div>
      </div>

      <style>{`
        .text-gradient-white {
          background: linear-gradient(to right, #ffffff, #94a3b8);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
        }
        .glow-blue {
          box-shadow: 0 0 20px rgba(59, 130, 246, 0.2);
        }
      `}</style>
    </SidebarLayout>
  )
}