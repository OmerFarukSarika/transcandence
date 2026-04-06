import { motion } from 'framer-motion'
import { TrendingUp } from 'lucide-react'
import { useTranslation } from 'react-i18next'
import KPICard from './KPICard'
import EngagementChart from './Charts/EngagementChart'
import FollowerGrowthChart from './Charts/FollowerGrowthChart'
import ContentMixChart from './Charts/ContentMixChart'

interface AnalyticsDashboardProps {
  data: any
}

export default function AnalyticsDashboard({ data }: AnalyticsDashboardProps) {
  const { t } = useTranslation()

  if (!data) return null

  return (
    <div className="space-y-12">
      {/* KPI Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <KPICard title={t('analytics.kpi_posts')} value={data.kpi.new_posts} icon="Post" />
        <KPICard title={t('analytics.kpi_likes')} value={data.kpi.new_likes} icon="Heart" />
        <KPICard title={t('common.friends')} value={data.kpi.new_friends} icon="Users" />
      </div>

      {/* Charts Row */}
      <motion.div
        initial={{ opacity: 0, y: 30 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2 }}
        className="grid grid-cols-1 lg:grid-cols-2 gap-8"
      >
        <div className="lg:col-span-2 glass-morphism p-8 md:p-10 rounded-[2.5rem] relative overflow-hidden group">
          <div className="absolute top-0 right-0 p-8 opacity-10 group-hover:opacity-20 transition-opacity">
            <TrendingUp className="w-32 h-32 text-blue-500" />
          </div>
          <div className="relative z-10 mb-10">
            <h3 className="font-black text-2xl text-white mb-2">{t('analytics.chart_engagement_title')}</h3>
            <p className="text-slate-500 font-medium">{t('analytics.chart_engagement_desc')}</p>
          </div>
          <div className="h-[400px] w-full">
            <EngagementChart data={data.charts.engagement} />
          </div>
        </div>

        <div className="glass-morphism p-8 md:p-10 rounded-[2.5rem] flex flex-col">
          <div className="mb-10">
            <h3 className="font-black text-2xl text-white mb-2">{t('common.friends')}</h3>
            <p className="text-slate-500 font-medium">{t('analytics.chart_growth_desc')}</p>
          </div>
          <div className="flex-1 min-h-[300px]">
            <FollowerGrowthChart data={data.charts.friend_growth} />
          </div>
        </div>

        <div className="glass-morphism p-8 md:p-10 rounded-[2.5rem] flex flex-col">
          <div className="mb-10">
            <h3 className="font-black text-2xl text-white mb-2">{t('analytics.chart_sentiment_title')}</h3>
            <p className="text-slate-500 font-medium">{t('analytics.chart_sentiment_desc')}</p>
          </div>
          <div className="flex-1 min-h-[300px]">
            <ContentMixChart data={data.charts.content_mix} />
          </div>
        </div>
      </motion.div>
    </div>
  )
}
