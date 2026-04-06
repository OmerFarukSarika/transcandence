import { useEffect, useState, useCallback } from 'react'
import { getMyAnalytics } from '../lib/api'
import { toast } from 'react-hot-toast'
import { useTranslation } from 'react-i18next'
import { useSocket } from '../context/SocketContext'
import { format } from 'date-fns'

export function useAnalyticsManager() {
  const { t } = useTranslation()
  const { socket } = useSocket()
  
  const [period, setPeriod] = useState<number>(7)
  const [startDate, setStartDate] = useState<Date | null>(null)
  const [endDate, setEndDate] = useState<Date | null>(null)
  
  const [data, setData] = useState<any>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [refreshing, setRefreshing] = useState<boolean>(false)
  const [downloading, setDownloading] = useState<boolean>(false)

  const fetchAnalytics = useCallback(async (isSilent = false) => {
    try {
      if (!isSilent) setLoading(true)
      else setRefreshing(true)

      const startStr = startDate ? format(startDate, 'yyyy-MM-dd') : undefined
      const endStr = endDate ? format(endDate, 'yyyy-MM-dd') : undefined
      
      const result = await getMyAnalytics(period, startStr, endStr)
      setData(result)
    } catch (error) {
      toast.error(t('analytics.error_fetch'))
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }, [period, startDate, endDate, t])

  useEffect(() => {
    fetchAnalytics()
  }, [fetchAnalytics])

  // Real-time listener
  useEffect(() => {
    if (!socket) return

    const handleUpdate = () => {
      // If it's a general system update or specifically for this user
      // We trigger a silent refresh
      fetchAnalytics(true)
    }

    socket.on('analyticsUpdated', handleUpdate)
    socket.on('systemAnalyticsUpdated', handleUpdate)

    return () => {
      socket.off('analyticsUpdated', handleUpdate)
      socket.off('systemAnalyticsUpdated', handleUpdate)
    }
  }, [socket, fetchAnalytics])

  const handleExportCSV = async () => {
    if (!data) return;

    try {
      setDownloading(true);
      toast.loading(t('analytics.csv_preparing'), { id: 'csv-toast' });

      let csv = '\ufeff'; // UTF-8 BOM
      
      // 1. Title & Header
      csv += `${t('analytics.csv_headers.report_title')}\n`;
      csv += `${t('analytics.csv_headers.report_date')},${new Date().toLocaleString()}\n`;
      csv += `${t('analytics.csv_headers.period')},${data.period}\n\n`;

      // 2. KPI Section
      csv += `--- ${t('analytics.csv_headers.kpi_section')} ---\n`;
      csv += `${t('analytics.csv_headers.metric')},${t('analytics.csv_headers.value')}\n`;
      csv += `${t('analytics.kpi_posts')},${data.kpi.new_posts}\n`;
      csv += `${t('analytics.kpi_likes')},${data.kpi.new_likes}\n`;
      csv += `${t('common.friends')},${data.kpi.new_friends}\n\n`;

      // 3. Engagement Section
      csv += `--- ${t('analytics.csv_headers.engagement_section')} ---\n`;
      csv += `${t('analytics.csv_headers.date')},${t('analytics.csv_headers.likes')}\n`;
      data.charts.engagement.forEach((item: any) => {
        csv += `${item.date},${item.likes}\n`;
      });
      csv += '\n';

      // 4. Growth Section
      csv += `--- ${t('analytics.csv_headers.growth_section')} ---\n`;
      csv += `${t('analytics.csv_headers.date')},${t('analytics.csv_headers.new_friends')}\n`;
      data.charts.friend_growth.forEach((item: any) => {
        csv += `${item.date},${item.count}\n`;
      });
      csv += '\n';

      // 5. Sentiment Section
      csv += `--- ${t('analytics.csv_headers.sentiment_section')} ---\n`;
      csv += `${t('analytics.csv_headers.sentiment')},${t('analytics.csv_headers.count')}\n`;
      data.charts.content_mix.forEach((item: any) => {
        // Translate sentiment strings (Positive, Negative, Neutral)
        const sentimentKey = `analytics.sentiment_${item.type.toLowerCase()}`;
        csv += `${t(sentimentKey)},${item.value}\n`;
      });
      csv += '\n';

      // 6. Popular Days Section
      csv += `--- ${t('analytics.csv_headers.popular_days_section')} ---\n`;
      csv += `${t('analytics.csv_headers.day')},${t('analytics.csv_headers.post_count')}\n`;
      data.charts.popular_days.forEach((item: any) => {
        csv += `${item.day},${item.count}\n`;
      });

      // 7. Download Trigger
      const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      
      const startStr = startDate ? format(startDate, 'yyyy-MM-dd') : '';
      const endStr = endDate ? format(endDate, 'yyyy-MM-dd') : '';
      const fileName = startStr && endStr 
        ? `analytics_${startStr}_to_${endStr}.csv` 
        : `analytics_${period}days.csv`;
        
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      toast.success(t('analytics.csv_success'), { id: 'csv-toast' });
    } catch (error) {
      console.error('CSV Export Error:', error);
      toast.error(t('analytics.csv_error'), { id: 'csv-toast' });
    } finally {
      setDownloading(false);
    }
  };

  return {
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
    handleExportCSV,
    refresh: () => fetchAnalytics(false)
  }
}
