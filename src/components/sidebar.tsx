'use client';

import { Link, useLocation } from '@tanstack/react-router';
import {
  Bell,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  List,
  ListOrdered,
  Logs,
  type LucideIcon,
  Pill,
  Receipt,
  Settings,
  SquareActivity,
  User,
  UserRound,
  Users,
  UsersRound
} from 'lucide-react';
import { useEffect, useState } from 'react';

import { useSession } from '@/lib/auth/client';
import { cn } from '@/lib/utils';

import { LogoutButton } from './logout-button';

interface SidebarLink {
  name: string;
  href: string;
  access: string[];
  icon: LucideIcon;
}

interface SidebarSection {
  label: string;
  links: SidebarLink[];
}

const ACCESS_LEVELS_ALL = ['admin', 'doctor', 'nurse', 'lab_technician', 'patient'];

const SIDEBAR_LINKS: SidebarSection[] = [
  {
    label: 'MENU',
    links: [
      {
        name: 'Dashboard',
        href: '/',
        access: ACCESS_LEVELS_ALL,
        icon: LayoutDashboard
      },
      {
        name: 'Profile',
        href: '/patient/self',
        access: ['patient'],
        icon: User
      }
    ]
  },
  {
    label: 'Manage',
    links: [
      {
        name: 'Users',
        href: '/record/users',
        access: ['admin'],
        icon: Users
      },
      {
        name: 'Doctors',
        href: '/record/doctors',
        access: ['admin'],
        icon: User
      },
      {
        name: 'Staff',
        href: '/record/staffs',
        access: ['admin', 'doctor'],
        icon: UserRound
      },
      {
        name: 'Patients',
        href: '/record/patients',
        access: ['admin', 'doctor', 'nurse'],
        icon: UsersRound
      },
      {
        name: 'Appointments',
        href: '/record/appointments',
        access: ['admin', 'doctor', 'nurse', 'patient'],
        icon: ListOrdered
      },
      {
        name: 'Medical Records',
        href: '/record/medical-records',
        access: ['admin', 'doctor', 'nurse'],
        icon: SquareActivity
      },
      {
        name: 'Billing Overview',
        href: '/record/billing',
        access: ['admin', 'doctor'],
        icon: Receipt
      },
      {
        name: 'Patient Management',
        href: '/nurse/patient-management',
        access: ['nurse'],
        icon: Users
      },
      {
        name: 'Administer Medications',
        href: '/nurse/administer-medications',
        access: ['admin', 'doctor', 'nurse'],
        icon: Pill
      },
      {
        name: 'My Records',
        href: '/patient/self',
        access: ['patient'],
        icon: List
      },
      {
        name: 'Prescriptions',
        href: '/patient/prescriptions',
        access: ['patient'],
        icon: Pill
      },
      {
        name: 'My Billing',
        href: '/patient/self?cat=payments',
        access: ['patient'],
        icon: Receipt
      }
    ]
  },
  {
    label: 'System',
    links: [
      {
        name: 'Notifications',
        href: '/notifications',
        access: ACCESS_LEVELS_ALL,
        icon: Bell
      },
      {
        name: 'Audit Logs',
        href: '/admin/audit-logs',
        access: ['admin'],
        icon: Logs
      },
      {
        name: 'Settings',
        href: '/admin/system-settings',
        access: ['admin'],
        icon: Settings
      }
    ]
  }
];

interface SidebarProps {
  isCollapsed?: boolean;
  onToggle?: () => void;
}

export const Sidebar = ({ isCollapsed: externalCollapsed, onToggle }: SidebarProps) => {
  const location = useLocation();
  const { data: session } = useSession();
  const [internalCollapsed, setInternalCollapsed] = useState(false);

  const isCollapsed = externalCollapsed !== undefined ? externalCollapsed : internalCollapsed;

  const handleToggle = () => {
    if (onToggle) {
      onToggle();
    } else {
      setInternalCollapsed(!internalCollapsed);
    }
  };

  const userRole = session?.user?.role?.toLowerCase() || 'patient';
  const currentPath = location.pathname;

  const hasAccess = (link: SidebarLink) => {
    return link.access.includes(userRole);
  };

  const isActive = (href: string) => {
    if (href === '/') {
      return currentPath === href;
    }
    return currentPath.startsWith(href);
  };

  // Save collapse state to localStorage
  useEffect(() => {
    const saved = localStorage.getItem('sidebar-collapsed');
    if (saved !== null && externalCollapsed === undefined) {
      setInternalCollapsed(saved === 'true');
    }
  }, [externalCollapsed]);

  useEffect(() => {
    if (externalCollapsed === undefined) {
      localStorage.setItem('sidebar-collapsed', String(internalCollapsed));
    }
  }, [internalCollapsed, externalCollapsed]);

  return (
    <aside
      className={cn(
        'flex h-screen flex-col border-gray-200 border-r bg-white transition-all duration-300',
        isCollapsed ? 'w-20' : 'w-64'
      )}
    >
      {/* Logo Section */}
      <div className='flex h-16 items-center justify-between border-gray-200 border-b px-4'>
        <div className='flex items-center gap-2'>
          <div className='rounded-md bg-blue-600 p-1.5 text-white'>
            <SquareActivity size={22} />
          </div>
          {!isCollapsed && (
            <Link
              className='font-bold text-base 2xl:text-xl'
              search={{ locale: 'en' }}
              to='/'
            >
              Smart Clinic HMS
            </Link>
          )}
        </div>

        <button
          aria-label={isCollapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          className='rounded-lg p-1 text-gray-500 hover:bg-gray-100'
          onClick={handleToggle}
          type='button'
        >
          {isCollapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
        </button>
      </div>

      {/* Navigation Links */}
      <nav className='flex-1 overflow-y-auto py-4'>
        <div className='space-y-6 px-3'>
          {SIDEBAR_LINKS.map(section => {
            const visibleLinks = section.links.filter(hasAccess);

            if (visibleLinks.length === 0) return null;

            return (
              <div
                className='space-y-2'
                key={section.label}
              >
                {!isCollapsed && (
                  <span className='block px-3 font-semibold text-gray-400 text-xs uppercase tracking-wider'>
                    {section.label}
                  </span>
                )}

                {isCollapsed && <div className='my-2 h-px bg-gray-200' />}

                {visibleLinks.map(link => {
                  const active = isActive(link.href);

                  return (
                    <Link
                      className={cn(
                        'group flex items-center gap-3 rounded-lg px-3 py-2 font-medium text-sm transition-all duration-200',
                        active ? 'bg-blue-50 text-blue-700' : 'text-gray-700 hover:bg-gray-100 hover:text-gray-900',
                        isCollapsed && 'justify-center'
                      )}
                      key={link.name}
                      title={isCollapsed ? link.name : undefined}
                      to={link.href}
                    >
                      <link.icon
                        className={cn(
                          'h-5 w-5 flex-shrink-0',
                          active ? 'text-blue-600' : 'text-gray-500 group-hover:text-gray-700'
                        )}
                      />
                      {!isCollapsed && <span>{link.name}</span>}

                      {/* Active indicator for collapsed mode */}
                      {isCollapsed && active && (
                        <div className='absolute left-0 h-8 w-0.5 rounded-r-full bg-blue-600' />
                      )}
                    </Link>
                  );
                })}
              </div>
            );
          })}
        </div>
      </nav>

      {/* Footer with User Info & Logout */}
      <div className='border-gray-200 border-t p-3'>
        {!isCollapsed && session?.user && (
          <div className='mb-3 rounded-lg bg-gray-50 p-3'>
            <p className='font-medium text-gray-900 text-sm'>{session.user.name || session.user.email}</p>
            <p className='text-gray-500 text-xs capitalize'>{userRole}</p>
          </div>
        )}

        <div className={cn(isCollapsed && 'flex justify-center')}>
          <LogoutButton variant={isCollapsed ? 'ghost' : 'default'} />
        </div>
      </div>
    </aside>
  );
};
