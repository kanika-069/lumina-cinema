import { Aperture } from 'lucide-react';
import { Link } from 'react-router-dom';

interface LogoProps {
  /** Where the logo links to. Auth pages pass "/" while their own layout controls the route. */
  to?: string;
  className?: string;
  onClick?: () => void;
}

export function Logo({ to = '/', className = '', onClick }: LogoProps) {
  return (
    <Link to={to} className={`logo ${className}`.trim()} aria-label="Lumina — home" onClick={onClick}>
      <span className="logo__mark" aria-hidden="true">
        <Aperture size={20} strokeWidth={2.4} />
      </span>
      <span className="logo__word" aria-hidden="true">
        lumina<span className="logo__dot">.</span>
      </span>
    </Link>
  );
}
