'use client';

import { useRouter } from '@tanstack/react-router';
import { LogOut } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { authClient } from '#/lib/auth/client';

import { Button } from './ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from './ui/dialog';

interface LogoutButtonProps {
  variant?: 'link' | 'default' | 'outline' | 'secondary' | 'ghost' | 'destructive' | null;
}

export const LogoutButton = ({ variant = 'outline' }: LogoutButtonProps) => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);
  const [isOpen, setIsOpen] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await authClient.signOut();
      toast.success('Logged out successfully');
      router.navigate({ to: '/sign-in' });
    } catch (error) {
      console.error('Logout error:', error);
      toast.error('Failed to logout. Please try again.');
    } finally {
      setIsLoading(false);
      setIsOpen(false);
    }
  };

  return (
    <Dialog
      onOpenChange={setIsOpen}
      open={isOpen}
    >
      <DialogTrigger asChild>
        <Button
          className='bottom-0 w-fit gap-2 px-0 md:px-4'
          variant={variant}
        >
          <LogOut />
          <span className='hidden lg:block'>Logout</span>
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Confirm Logout</DialogTitle>
          <DialogDescription>
            Are you sure you want to logout? You will need to sign in again to access your account.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <DialogClose asChild>
            <Button
              disabled={isLoading}
              variant='outline'
            >
              Cancel
            </Button>
          </DialogClose>
          <Button
            disabled={isLoading}
            onClick={handleLogout}
            variant='destructive'
          >
            {isLoading ? 'Logging out...' : 'Logout'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};

// Simple logout button without confirmation
export const SimpleLogoutButton = () => {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(false);

  const handleLogout = async () => {
    try {
      setIsLoading(true);
      await authClient.signOut();
      router.navigate({ to: '/sign-in' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Button
      className='gap-2'
      disabled={isLoading}
      onClick={handleLogout}
      variant='outline'
    >
      <LogOut />
      {isLoading ? 'Logging out...' : 'Logout'}
    </Button>
  );
};
