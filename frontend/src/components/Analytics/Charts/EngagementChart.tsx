import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend
} from "chart.js";
import type { ScriptableContext } from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Filler, Legend);
import { useTranslation } from 'react-i18next';

export default function EngagementChart({ data = [] }: { data: { date: string, likes: number }[] }) {
  const { t } = useTranslation();
  const chartData = {
    labels: data.map((d) => d.date.slice(5)),
    datasets: [
      {
        label: t('analytics.chart_engagement_label'),
        data: data.map((d) => d.likes),
        borderColor: "#f43f5e", 
        backgroundColor: (context: ScriptableContext<"line">) => {
          const ctx = context.chart.ctx;
          const gradient = ctx.createLinearGradient(0, 0, 0, 300);
          gradient.addColorStop(0, "rgba(244, 63, 94, 0.4)");
          gradient.addColorStop(1, "rgba(244, 63, 94, 0)");
          return gradient;
        },
        fill: true,
        tension: 0.4, // Yumuşak kıvrımlar
        borderWidth: 3,
        pointBackgroundColor: "#0f172a",
        pointBorderColor: "#f43f5e",
        pointBorderWidth: 2,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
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
        borderColor: "rgba(244, 63, 94, 0.4)",
        borderWidth: 1,
        padding: 14,
        usePointStyle: true,
      },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: "#64748b", font: { family: "'Inter', sans-serif" } } },
      y: { grid: { color: "rgba(100,116,139,0.1)", borderDash: [4, 4] }, ticks: { color: "#64748b", stepSize: 1 } },
    },
  };

  return <div className="w-full h-[320px]"><Line data={chartData} options={options} /></div>;
}