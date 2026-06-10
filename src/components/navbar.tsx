// src/components/navbar.tsx

import { Link, useRouter, useRouterState } from '@tanstack/react-router';
import { Bell, LogOut, User as UserIcon } from 'lucide-react';
import { useState } from 'react';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import { useSession } from '@/lib/auth/client';

function getInitials(name: string): string {
  return name
    .split(' ')
    .map(n => n[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);
}

export function Navbar() {
  const { data: session, isPending } = useSession();
  const router = useRouter();
  const location = useRouterState();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const pathname = location.location.pathname;

  function formatPathName(pathname: string): string {
    if (!pathname) return 'Overview';

    const splitRoute = pathname.split('/');
    const lastIndex = splitRoute.length - 1 > 2 ? 2 : splitRoute.length - 1;
    const pathName = splitRoute[lastIndex];
    const formattedPath = pathName.replace(/-/g, ' ');

    return formattedPath.charAt(0).toUpperCase() + formattedPath.slice(1);
  }

  const path = formatPathName(pathname);

  const handleLogout = async () => {
    try {
      setIsLoggingOut(true);
      const { signOut } = await import('@/lib/auth/client');
      await signOut();
      router.invalidate();
      router.navigate({ to: '/sign-in' });
    } catch (error) {
      console.error('Logout failed:', error);
    } finally {
      setIsLoggingOut(false);
    }
  };

  const user = session?.user;
  const userInitials = user?.name ? getInitials(user.name) : 'U';
  const userEmail = user?.email || '';
  const userName = user?.name || 'User';

  if (isPending) {
    return (
      <div className='flex justify-between bg-white p-5 shadow-sm'>
        <Skeleton className='h-8 w-32' />
        <Skeleton className='h-8 w-24' />
      </div>
    );
  }

  return (
    <div className='flex justify-between bg-white p-5 shadow-sm'>
      <h1 className='font-medium text-gray-500 text-xl capitalize'>{path || 'Overview'}</h1>

      <div className='flex items-center gap-4'>
        {/* Notifications */}
        <div className='relative'>
          <Button
            className='relative'
            size='icon'
            variant='ghost'
          >
            <Bell className='h-5 w-5' />
            <span className='absolute -top-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 font-medium text-[10px] text-white'>
              2
            </span>
          </Button>
        </div>

        {/* User Menu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button
              className='relative h-8 w-8 rounded-full'
              variant='ghost'
            >
              <Avatar className='h-8 w-8'>
                <AvatarImage
                  alt={userName}
                  src={user?.image || ''}
                />
                <AvatarFallback className='bg-blue-100 text-blue-600'>{userInitials}</AvatarFallback>
              </Avatar>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align='end'
            className='w-56'
            forceMount
          >
            <DropdownMenuLabel className='font-normal'>
              <div className='flex flex-col space-y-1'>
                <p className='font-medium text-sm leading-none'>{userName}</p>
                <p className='text-muted-foreground text-xs leading-none'>{userEmail}</p>
              </div>
            </DropdownMenuLabel>
            <DropdownMenuSeparator />
            <DropdownMenuItem asChild>
              <Link
                className='cursor-pointer'
                to='/profile'
              >
                <UserIcon className='mr-2 h-4 w-4' />
                <span>Profile</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuItem asChild>
              <Link
                className='cursor-pointer'
                to='/admin/system-settings'
              >
                <UserIcon className='mr-2 h-4 w-4' />
                <span>Settings</span>
              </Link>
            </DropdownMenuItem>
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className='cursor-pointer text-red-600 focus:text-red-600'
              disabled={isLoggingOut}
              onClick={handleLogout}
            >
              <LogOut className='mr-2 h-4 w-4' />
              <span>{isLoggingOut ? 'Logging out...' : 'Log out'}</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </div>
  );
}
