import { Baby, BookOpen, Briefcase, Cpu, Feather, FlaskConical, Landmark, Palette, Sigma, Sparkles, User } from 'lucide-react';

const ICONS = {
  flask: FlaskConical, cpu: Cpu, feather: Feather, landmark: Landmark, sigma: Sigma,
  user: User, briefcase: Briefcase, sparkles: Sparkles, palette: Palette, baby: Baby, book: BookOpen,
};
export const ICON_NAMES = Object.keys(ICONS);

export default function CategoryIcon({ name, className }) {
  const Icon = ICONS[name] || BookOpen;
  return <Icon className={className} />;
}
