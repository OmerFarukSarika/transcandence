import { Chart as ChartJS, ArcElement, Tooltip, Legend } from "chart.js";
import { Doughnut } from "react-chartjs-2";

ChartJS.register(ArcElement, Tooltip, Legend);
import { useTranslation } from 'react-i18next';

export default function ContentMixChart({ data = [] }: { data: { type: string | null, value: number }[] }) {
  const { t } = useTranslation();
  const safeData = data.map(d => ({
    type: d.type || 'Neutral',
    value: d.value
  }));

  const bgColors = safeData.map(d => {
    const typeLower = d.type?.toLowerCase();
    if(typeLower === 'positive') return '#10b981'; // Zümrüt Yeşili
    if(typeLower === 'negative') return '#ef4444'; // Kırmızı
    return '#3b82f6'; // Mavi (Nötr)
  });

  const chartData = {
    labels: safeData.map((d) => {
      const type = d.type.toLowerCase();
      if(type === 'positive') return t('analytics.sentiment_positive');
      if(type === 'negative') return t('analytics.sentiment_negative');
      return t('analytics.sentiment_neutral');
    }),
    datasets: [{
      data: safeData.map((d) => d.value),
      backgroundColor: bgColors,
      borderColor: "transparent", // Çizgi rengini kaldırdık, daha fütüristik oldu
      borderWidth: 0,
      hoverOffset: 10, // Üzerine gelince hafifçe dışarı taşma efekti
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { position: 'right' as const, labels: { color: '#cbd5e1', font: { size: 14 } } },
      tooltip: { padding: 14 }
    },
    cutout: '75%', // Ortadaki boşluğu büyüttük, daha şık oldu
  };

  return (
    <div className="w-full h-[300px] flex justify-center items-center pb-4">
      {safeData.length > 0 ? (
        <Doughnut data={chartData} options={options} />
      ) : (
        <p className="text-slate-500 font-medium">{t('analytics.chart_sentiment_no_data')}</p>
      )}
    </div>
  );
}