import { Chart as ChartJS, CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend } from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend);
import { useTranslation } from 'react-i18next';

export default function FollowerGrowthChart({ data = [] }: { data: { date: string, count: number }[] }) {
  const { t } = useTranslation();
  const chartData = {
    labels: data.map((d) => d.date.slice(5)),
    datasets: [{
      label: t('analytics.chart_growth_label'),
      data: data.map((d) => d.count),
      backgroundColor: "#3b82f6", 
      borderRadius: 6, // Köşeleri yuvarlak modern barlar
      barThickness: 'flex' as const,
      maxBarThickness: 30,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: { 
      legend: { display: false },
      tooltip: {
        backgroundColor: "rgba(15, 23, 42, 0.95)",
        titleColor: "#94a3b8",
        bodyColor: "#f8fafc",
        borderColor: "rgba(59, 130, 246, 0.4)",
        borderWidth: 1,
        padding: 14,
      }
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "#64748b" } },
      y: { grid: { color: "rgba(100,116,139,0.1)", borderDash: [4, 4] }, ticks: { color: "#64748b", stepSize: 1 } },
    },
  };

  return <div className="w-full h-[320px]"><Bar data={chartData} options={options} /></div>;
}