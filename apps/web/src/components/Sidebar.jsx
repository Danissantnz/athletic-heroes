import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Dumbbell, Award, User, Star, PlayCircle, ShieldCheck, Users, Crown } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuth } from '@/contexts/AuthContext';
import { usePhaseAccess } from '@/hooks/usePhaseAccess';

const Sidebar = () => {
  const location = useLocation();
  const { isAdmin, isCoach, isOwner } = useAuth();
  const { access, loading } = usePhaseAccess();

  const baseLinks = [
    { href: '/start-here', label: 'Start Here', icon: PlayCircle, isBase: true },
    { href: '/profile', label: 'Profile', icon: User, isBase: true },
    { href: '/training-log', label: 'Training Log', icon: Dumbbell, isBase: true },
    { href: '/superpower-levels', label: 'Superpower Levels', icon: Star, isBase: true },
    { href: '/assessments', label: 'Assessments', icon: Award, isBase: true },
  ];

  const links = [
    ...(isOwner ? [{ href: '/owner', label: 'Owner Hub', icon: Crown, isBase: true }] : []),
    ...(isAdmin ? [{ href: '/admin', label: 'Admin Panel', icon: ShieldCheck, isBase: true }] : []),
    ...(isCoach || isAdmin ? [{ href: '/coach', label: 'Coach Portal', icon: Users, isBase: true }] : []),
    ...baseLinks,
  ];

  return (
    <div className="hidden lg:block w-64 border-r bg-ah-white shadow-soft">
      <div className="flex h-full flex-col">
        <div className="space-y-4 py-6">
          <div className="px-4">
            <nav className="space-y-1">
              {links.map((link) => (
                <Link
                  key={link.href}
                  to={link.href}
                  className={cn(
                    'group flex items-center justify-between rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                    location.pathname === link.href 
                      ? 'bg-ah-magenta text-ah-white shadow-md' 
                      : 'text-ah-slate hover:bg-ah-yellow/30'
                  )}
                >
                  <div className="flex items-center">
                    <link.icon className={cn(
                      'mr-3 h-5 w-5 transition-colors',
                      location.pathname === link.href ? 'text-ah-white' : 'text-ah-slate group-hover:text-ah-slate'
                    )} />
                    <span>{link.label}</span>
                  </div>
                </Link>
              ))}
            </nav>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Sidebar;