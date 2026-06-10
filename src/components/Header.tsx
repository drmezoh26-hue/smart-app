import { Link, useLocation } from '@tanstack/react-router';
import { useState } from 'react';

import UserMenu from './user-menu';

export default function Header() {
  const location = useLocation();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const links = [
    { to: '/', label: 'Home', icon: '🏠' },
    { to: '/record/appointments', label: 'Dashboard', icon: '📊' },
    { to: '/record/patients', label: 'Patients', icon: '👶' },
    { to: '/record/appointments', label: 'Appointments', icon: '📅' },
    { to: '/record/medical-records', label: 'Medical Records', icon: '💊' }
  ] as const;

  const isActive = (path: string) => {
    return location.pathname === path;
  };

  return (
    <header className='sticky top-0 z-50 border-(--line) border-b bg-white/80 shadow-sm backdrop-blur-md'>
      <div className='page-wrap mx-auto max-w-7xl px-4'>
        <div className='flex h-16 items-center justify-between'>
          {/* Logo and Brand */}
          <Link
            className='flex items-center gap-2 transition-opacity hover:opacity-80'
            search={{ locale: 'en' }}
            to='/'
          >
            <div className='flex h-8 w-8 items-center justify-center rounded-lg bg-linear-to-br from-blue-500 to-cyan-500 shadow-md'>
              <span className='text-lg'>🏥</span>
            </div>
            <div className='hidden sm:block'>
              <span className='font-bold text-(--sea-ink)'>Smart Clinic</span>
              <span className='ml-1.5 rounded-full bg-green-100 px-2 py-0.5 font-medium text-green-700 text-xs'>
                Pediatric
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className='hidden md:flex md:items-center md:gap-1'>
            {links.map(({ to, label, icon }) => {
              const active = isActive(to);
              return (
                <Link
                  className={`relative rounded-lg px-3 py-2 font-medium text-sm transition-all duration-200 ${
                    active
                      ? 'bg-(--primary-bg) text-primary'
                      : 'text-(--sea-ink-soft) hover:bg-(--link-bg-hover) hover:text-(--sea-ink)'
                  }`}
                  key={to}
                  to={to}
                >
                  <div className='flex items-center gap-2'>
                    <span className='text-base'>{icon}</span>
                    <span>{label}</span>
                  </div>
                  {active && <div className='absolute right-0 -bottom-px left-0 h-0.5 rounded-full bg-primary' />}
                </Link>
              );
            })}
          </nav>

          {/* Right Section */}
          <div className='flex items-center gap-3'>
            {/* Quick Actions */}
            <div className='hidden items-center gap-2 sm:flex'>
              <button
                aria-label='Notifications'
                className='relative rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:bg-(--link-bg-hover) hover:text-(--sea-ink) focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'
                onClick={() => {
                  // Handle notifications click
                  console.log('Notifications clicked');
                }}
                type='button'
              >
                <svg
                  className='h-5 w-5'
                  fill='none'
                  stroke='currentColor'
                  viewBox='0 0 24 24'
                >
                  <title>Notifications Icon</title>
                  <path
                    d='M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                  />
                </svg>
                <span className='absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-red-500 ring-2 ring-white' />
              </button>
              <button
                aria-label='Search'
                className='rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:bg-(--link-bg-hover) hover:text-(--sea-ink) focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'
                onClick={() => {
                  // Handle search click
                  console.log('Search clicked');
                }}
                type='button'
              >
                <svg
                  className='h-5 w-5'
                  fill='none'
                  stroke='currentColor'
                  viewBox='0 0 24 24'
                >
                  <title>Search Icon</title>
                  <path
                    d='M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                  />
                </svg>
              </button>
            </div>

            {/* User Menu */}
            <UserMenu />

            {/* Mobile Menu Button */}
            <button
              aria-expanded={isMobileMenuOpen}
              aria-label='Toggle menu'
              className='rounded-lg p-2 text-(--sea-ink-soft) transition-all hover:bg-(--link-bg-hover) hover:text-(--sea-ink) focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2 md:hidden'
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              type='button'
            >
              <svg
                className='h-6 w-6'
                fill='none'
                stroke='currentColor'
                viewBox='0 0 24 24'
              >
                <title>Mobile Menu Icon</title>
                {isMobileMenuOpen ? (
                  <path
                    d='M6 18L18 6M6 6l12 12'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                  />
                ) : (
                  <path
                    d='M4 6h16M4 12h16M4 18h16'
                    strokeLinecap='round'
                    strokeLinejoin='round'
                    strokeWidth={2}
                  />
                )}
              </svg>
            </button>
          </div>
        </div>

        {/* Mobile Navigation */}
        {isMobileMenuOpen && (
          <nav className='slide-in-from-top-5 animate-in border-(--line) border-t py-4 md:hidden'>
            <div className='flex flex-col space-y-1'>
              {links.map(({ to, label, icon }) => {
                const active = isActive(to);
                return (
                  <Link
                    className={`flex items-center gap-3 rounded-lg px-4 py-3 font-medium text-sm transition-all ${
                      active
                        ? 'bg-(--primary-bg) text-primary'
                        : 'text-(--sea-ink-soft) hover:bg-(--link-bg-hover) hover:text-(--sea-ink)'
                    }`}
                    key={to}
                    onClick={() => setIsMobileMenuOpen(false)}
                    to={to}
                  >
                    <span className='text-xl'>{icon}</span>
                    <span>{label}</span>
                    {active && <span className='ml-auto text-primary text-xs'>●</span>}
                  </Link>
                );
              })}

              {/* Mobile Quick Actions */}
              <div className='mt-4 flex gap-2 border-(--line) border-t pt-4'>
                <button
                  className='flex-1 rounded-lg border border-(--line) px-4 py-2 text-(--sea-ink-soft) text-sm transition-all hover:bg-(--link-bg-hover) focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'
                  onClick={() => {
                    console.log('Notifications clicked');
                    setIsMobileMenuOpen(false);
                  }}
                  type='button'
                >
                  🔔 Notifications
                </button>
                <button
                  className='flex-1 rounded-lg border border-(--line) px-4 py-2 text-(--sea-ink-soft) text-sm transition-all hover:bg-(--link-bg-hover) focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2'
                  onClick={() => {
                    console.log('Search clicked');
                    setIsMobileMenuOpen(false);
                  }}
                  type='button'
                >
                  🔍 Search
                </button>
              </div>
            </div>
          </nav>
        )}
      </div>
    </header>
  );
}
