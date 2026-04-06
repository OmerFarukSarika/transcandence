import { Zap, Milestone, ShieldCheck, Star, Trophy, type LucideIcon } from 'lucide-react';

export type GamificationBadge = {
  id: string;
  icon: LucideIcon;
  color: string;
  bg: string;
  minLevel: number;
};

// Tanımlanmış rozetler ve minimum level şartları
export const ALL_BADGES: GamificationBadge[] = [
  { id: 'pisciner', icon: Zap, color: 'text-blue-400', bg: 'bg-blue-500/10', minLevel: 1 },
  { id: 'common_core', icon: Milestone, color: 'text-emerald-400', bg: 'bg-emerald-500/10', minLevel: 5 },
  { id: 'black_hole', icon: ShieldCheck, color: 'text-purple-400', bg: 'bg-purple-500/10', minLevel: 10 },
  { id: 'transcendence', icon: Star, color: 'text-amber-400', bg: 'bg-amber-500/10', minLevel: 20 },
  { id: 'hitchhiker', icon: Trophy, color: 'text-rose-400', bg: 'bg-rose-500/10', minLevel: 42 },
];

/**
 * Belirli bir level'a ulaşan kullanıcının açtığı TÜM rozetleri döner. (Profil için)
 */
export const getAllBadges = (level: number = 1): GamificationBadge[] => {
  return ALL_BADGES.filter((badge) => level >= badge.minLevel);
};

/**
 * Belirli bir level'a ulaşan kullanıcının ulaştığı EN YÜKSEK rozeti döner. (Feed / Yorumlar için)
 */
export const getHighestBadge = (level: number = 1): GamificationBadge | null => {
  const earnedBadges = getAllBadges(level);
  if (earnedBadges.length === 0) return null;
  // minLevel'a göre sondan (en yüksek) elemanı döndür
  return earnedBadges[earnedBadges.length - 1];
};

/**
 * Seviye ilerlemesini % cinsinden hesaplar. (Örn: Her 420 XP'de 1 Seviye atlıyorsa)
 */
export const calculateXpProgress = (xp: number = 0, nextLevelThreshold: number = 420): number => {
  if (xp < 0) return 0;
  const xpInCurrentLevel = xp % nextLevelThreshold;
  return Math.min(100, Math.max(0, (xpInCurrentLevel / nextLevelThreshold) * 100));
};
