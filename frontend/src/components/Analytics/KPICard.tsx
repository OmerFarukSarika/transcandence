import { FileText, Heart, Users, MessageSquare, ShieldAlert, Award, TrendingUp } from 'lucide-react';
import { motion } from 'framer-motion';

interface KPICardProps {
  title: string;
  value: number;
  icon: 'Post' | 'Heart' | 'Users' | 'Comment' | 'Ban' | 'Award' | 'Trending';
}

export default function KPICard({ title, value, icon }: KPICardProps) {
  const getIconConfig = () => {
    switch (icon) {
      case 'Post': return { icon: <FileText className="w-6 h-6" />, base: 'bg-blue-500/10', text: 'text-blue-400', glow: 'glow-blue' };
      case 'Heart': return { icon: <Heart className="w-6 h-6" />, base: 'bg-rose-500/10', text: 'text-rose-400', glow: 'glow-rose' };
      case 'Users': return { icon: <Users className="w-6 h-6" />, base: 'bg-emerald-500/10', text: 'text-emerald-400', glow: 'glow-emerald' };
      case 'Comment': return { icon: <MessageSquare className="w-6 h-6" />, base: 'bg-amber-500/10', text: 'text-amber-400', glow: 'glow-amber' };
      case 'Ban': return { icon: <ShieldAlert className="w-6 h-6" />, base: 'bg-rose-500/10', text: 'text-rose-400', glow: 'glow-rose' };
      case 'Award': return { icon: <Award className="w-6 h-6" />, base: 'bg-indigo-500/10', text: 'text-indigo-400', glow: 'glow-indigo' };
      case 'Trending': return { icon: <TrendingUp className="w-6 h-6" />, base: 'bg-blue-500/10', text: 'text-blue-400', glow: 'glow-blue' };
      default: return { icon: <FileText className="w-6 h-6" />, base: 'bg-blue-500/10', text: 'text-blue-400', glow: 'glow-blue' };
    }
  };

  const config = getIconConfig();

  return (
    <motion.div 
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      whileHover={{ y: -5, scale: 1.02 }}
      className={`relative p-6 rounded-3xl glass-morphism overflow-hidden group transition-all duration-300 ${config.glow}`}
    >
      {/* Decorative Orbs */}
      <div className={`absolute -top-10 -right-10 h-32 w-32 rounded-full opacity-10 blur-[40px] transition-all group-hover:opacity-20 ${config.text.replace('text-', 'bg-')}`} />
      
      <div className="relative z-10 flex flex-col gap-4">
        <div className="flex items-center justify-between">
          <div className={`p-3 rounded-2xl ${config.base} ${config.text} border border-white/5`}>
            {config.icon}
          </div>
          <div className="flex flex-col items-end">
             <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-500 opacity-70">Metric</span>
             <div className="h-1 w-8 bg-gradient-to-r from-transparent to-slate-700 rounded-full mt-1" />
          </div>
        </div>

        <div>
          <h3 className="text-slate-400 text-xs font-bold uppercase tracking-wider mb-1">{title}</h3>
          <p className="text-4xl font-black text-white tracking-tighter tabular-nums">
            {value.toLocaleString()}
          </p>
        </div>
      </div>

      {/* Subtle border shine effect */}
      <div className="absolute inset-x-0 bottom-0 h-[1px] bg-gradient-to-r from-transparent via-white/10 to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
    </motion.div>
  );
}