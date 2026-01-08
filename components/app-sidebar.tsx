'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { LayoutDashboard, Users, UserCheck, Settings, LogOut, Menu, X, TrendingUp, UsersRound, ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { signOut } from '@/lib/supabase/auth';
import { supabase } from '@/lib/supabase/client';
import { toast } from 'sonner';

interface AppSidebarProps {
  userRole?: 'ceo' | 'team';
  isCollapsed?: boolean;
  onToggleCollapse?: (collapsed: boolean) => void;
}

export function AppSidebar({ userRole, isCollapsed: controlledCollapsed, onToggleCollapse }: AppSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [isMobileOpen, setIsMobileOpen] = useState(false);
  const [role, setRole] = useState<'ceo' | 'team' | null>(userRole || null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [internalCollapsed, setInternalCollapsed] = useState(() => {
    if (typeof window !== 'undefined') {
      return localStorage.getItem('sidebar-collapsed') === 'true';
    }
    return false;
  });

  const isCollapsed = controlledCollapsed !== undefined ? controlledCollapsed : internalCollapsed;

  useEffect(() => {
    const fetchUserData = async () => {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        setUserEmail(user.email || '');

        if (!role) {
          const { data: userData } = await supabase
            .from('users')
            .select('role')
            .eq('auth_id', user.id)
            .maybeSingle();

          if (userData) {
            setRole(userData.role as 'ceo' | 'team');
          }
        }
      } catch (error) {
        console.error('Failed to fetch user data:', error);
      }
    };

    fetchUserData();
  }, [role]);

  const handleToggle = () => {
    const newCollapsed = !isCollapsed;
    setInternalCollapsed(newCollapsed);
    localStorage.setItem('sidebar-collapsed', String(newCollapsed));
    if (onToggleCollapse) {
      onToggleCollapse(newCollapsed);
    }
  };

  const navigation = [
    { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
    { name: 'Clients', href: '/clients', icon: Users },
    { name: 'Candidates', href: '/candidates', icon: UserCheck },
    { name: 'Scrapes', href: '/scrapes', icon: TrendingUp },
    ...(role === 'ceo' ? [{ name: 'Team', href: '/team-management', icon: UsersRound }] : []),
    { name: 'Settings', href: '/settings', icon: Settings },
  ];

  const handleSignOut = async () => {
    try {
      await signOut();
      toast.success('Logged out successfully');
      router.push('/');
    } catch (error) {
      toast.error('Failed to log out');
    }
  };

  const getUserInitials = (email: string) => {
    return email.substring(0, 2).toUpperCase();
  };

  const SidebarContent = () => (
    <>
      <div className={`p-4 border-b border-[#3a3f4b] flex items-center justify-between ${isCollapsed ? 'justify-center' : ''}`}>
        <Link href="/dashboard" className={`block ${isCollapsed ? 'w-full flex justify-center' : ''}`}>
          {isCollapsed ? (
            <div className="w-10 h-10 bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-lg">RF</span>
            </div>
          ) : (
            <h1 className="text-lg font-bold bg-gradient-to-r from-[#4169E1] to-[#5B8DEF] bg-clip-text text-transparent">
              Recruiting Foundation
            </h1>
          )}
        </Link>
        {!isCollapsed && (
          <button
            onClick={handleToggle}
            className="p-1.5 hover:bg-[#2a2e3a] rounded-md transition-colors hidden lg:block"
          >
            <ChevronLeft className="w-4 h-4 text-gray-400" />
          </button>
        )}
      </div>

      <nav className="flex-1 py-4">
        <ul className={`space-y-1 ${isCollapsed ? 'px-2' : 'px-3'}`}>
          {navigation.map((item) => {
            const isActive = pathname === item.href || pathname?.startsWith(item.href + '/');
            const NavItem = (
              <Link
                href={item.href}
                onClick={() => setIsMobileOpen(false)}
                className={`flex items-center gap-3 px-3 py-3 rounded-lg text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? 'bg-[#4169E1] text-white shadow-lg shadow-[#4169E1]/20'
                    : 'text-gray-300 hover:bg-[#2a2e3a] hover:text-white'
                } ${isCollapsed ? 'justify-center' : ''}`}
              >
                <item.icon className="w-5 h-5 flex-shrink-0" />
                {!isCollapsed && <span>{item.name}</span>}
              </Link>
            );

            if (isCollapsed) {
              return (
                <li key={item.name}>
                  <TooltipProvider delayDuration={0}>
                    <Tooltip>
                      <TooltipTrigger asChild>
                        {NavItem}
                      </TooltipTrigger>
                      <TooltipContent side="right" className="bg-[#2a2e3a] text-white border-[#3a3f4b]">
                        {item.name}
                      </TooltipContent>
                    </Tooltip>
                  </TooltipProvider>
                </li>
              );
            }

            return <li key={item.name}>{NavItem}</li>;
          })}
        </ul>
      </nav>

      <div className={`p-3 border-t border-[#3a3f4b] space-y-2`}>
        <div className={`flex items-center gap-3 px-3 py-2 ${isCollapsed ? 'justify-center' : ''}`}>
          <Avatar className="w-8 h-8 flex-shrink-0">
            <AvatarFallback className="bg-gradient-to-br from-[#4169E1] to-[#5B8DEF] text-white text-xs">
              {getUserInitials(userEmail)}
            </AvatarFallback>
          </Avatar>
          {!isCollapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-white truncate">{userEmail.split('@')[0]}</p>
              <p className="text-xs text-gray-400 capitalize">{role || 'User'}</p>
            </div>
          )}
        </div>

        {isCollapsed ? (
          <TooltipProvider delayDuration={0}>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="sm"
                  className="w-full justify-center text-gray-300 hover:bg-red-500/10 hover:text-red-400 transition-all"
                  onClick={handleSignOut}
                >
                  <LogOut className="w-4 h-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent side="right" className="bg-[#2a2e3a] text-white border-[#3a3f4b]">
                Log Out
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        ) : (
          <Button
            variant="ghost"
            size="sm"
            className="w-full justify-start text-gray-300 hover:bg-red-500/10 hover:text-red-400 transition-all"
            onClick={handleSignOut}
          >
            <LogOut className="w-4 h-4 mr-2" />
            Log Out
          </Button>
        )}
      </div>

      {isCollapsed && (
        <div className="p-2 border-t border-[#3a3f4b]">
          <button
            onClick={handleToggle}
            className="w-full p-2 hover:bg-[#2a2e3a] rounded-md transition-colors hidden lg:flex items-center justify-center"
          >
            <ChevronRight className="w-4 h-4 text-gray-400" />
          </button>
        </div>
      )}
    </>
  );

  return (
    <>
      <button
        onClick={() => setIsMobileOpen(!isMobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 bg-[#1a1f2e] text-white rounded-lg shadow-lg border border-[#3a3f4b]"
      >
        {isMobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      <aside
        className={`
          fixed top-0 left-0 h-full bg-[#1a1f2e] border-r border-[#3a3f4b]
          flex flex-col z-40 transition-all duration-300 ease-in-out
          ${isCollapsed ? 'w-[70px]' : 'w-[240px]'}
          ${isMobileOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
        `}
      >
        <SidebarContent />
      </aside>

      {isMobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/60 z-30 backdrop-blur-sm"
          onClick={() => setIsMobileOpen(false)}
        />
      )}
    </>
  );
}
