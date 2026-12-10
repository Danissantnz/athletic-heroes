import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Dumbbell, Award, User, Star, PlayCircle, Lock, Users, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { usePhaseAccess } from '@/hooks/usePhaseAccess';
import { useAuth } from '@/contexts/AuthContext';

const BottomNav = () => {
  const location = useLocation();
  const { isAdmin, isCoach, isOwner } = useAuth();
  
  // Destructure isLoading and phase data from usePhaseAccess hook with defaults
  const phaseAccess = usePhaseAccess() || {};
  const { isLoading } = phaseAccess;

  const links = [
    ...(isOwner ? [{ href: '/owner', label: 'Owner', icon: Crown }] : []),
    { href: '/start-here', label: 'Start', icon: PlayCircle },
    { href: '/training-log', label: 'Log', icon: Dumbbell },
    { href: '/superpower-levels', label: 'Levels', icon: Star },
    { href: '/assessments', label: 'Assess', icon: Award },
    ...(isCoach || isAdmin ? [{ href: '/coach', label: 'Coach', icon: Users }] : []),
    { href: '/profile', label: 'Profile', icon: User },
  ];

  // If loading, show skeleton loader without phase-dependent links/icons
  if (isLoading) {
    return (
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
        <nav className="flex justify-around py-1 bg-[var(--ah-green)] h-16 items-center">
          {Array(5).fill(0).map((_, i) => (
            <div key={i} className="flex flex-col items-center justify-center p-1 w-full animate-pulse">
              <div className="w-5 h-5 bg-white/20 rounded-full mb-1"></div>
              <div className="w-8 h-2 bg-white/20 rounded-full"></div>
            </div>
          ))}
        </nav>
      </div>
    );
  }

  const NavItem = ({ href, label, icon: Icon, isLockedItem }) => {
    // Only administrators bypass visually locked links
    const showLock = isLockedItem && !isAdmin;

    return (
      <Link
        to={href}
        className={cn(
          'flex flex-col items-center justify-center text-center text-xs transition-colors w-full h-16 p-1 relative',
          location.pathname === href
            ? 'bg-[var(--brand-pink)] text-white font-semibold rounded-full mx-1 my-1'
            : 'text-white hover:bg-white/10 rounded-lg',
          showLock && 'opacity-60 cursor-not-allowed grayscale'
        )}
      >
        <div className="relative mb-1">
          <Icon className="h-5 w-5 flex-shrink-0" />
          {showLock && (
            <div className="absolute -top-1 -right-2 bg-slate-800 rounded-full p-0.5 border border-white">
              <Lock className="w-2.5 h-2.5 text-white" />
            </div>
          )}
        </div>
        <span className="truncate leading-tight">{label}</span>
      </Link>
    );
  };

  return (
    <div className="lg:hidden fixed bottom-0 left-0 right-0 z-50">
      <nav className="flex justify-around py-1 bg-[var(--ah-green)] shadow-[0_-4px_6px_-1px_rgba(0,0,0,0.1)]">
        {links.map((link) => (
          <NavItem 
            key={link.href} 
            {...link} 
            isLockedItem={false} 
          />
        ))}
      </nav>
    </div>
  );
};

export default BottomNav;