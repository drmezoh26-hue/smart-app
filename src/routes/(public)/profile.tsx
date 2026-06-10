// src/routes/profile/index.tsx
'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { createFileRoute, useNavigate } from '@tanstack/react-router';
import { Bell, Edit2, Key, LogOut, Shield, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';

import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Skeleton } from '@/components/ui/skeleton';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useSession } from '@/lib/auth/client';
import {
  changePasswordFn,
  getCurrentUserFn,
  getUserPreferencesFn,
  updateUserPreferencesFn,
  updateUserProfileFn
} from '@/server/user';
import type { User } from '@/types/interfaces';

import { getSession } from '../../lib/auth/functions';

// Types
interface ProfileFormData {
  name: string;
  email: string;
  phone?: string;
  image?: string;
}

interface ChangePasswordData {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

interface ClinicPreferences {
  notificationsEnabled: boolean;
  emailNotifications: boolean;
  smsNotifications: boolean;
  twoFactorEnabled: boolean;
}

export const Route = createFileRoute('/(public)/profile')({
  component: ProfilePage,
  loader: async ({ context }) => {
    const { queryClient } = context;
    const sessionData = await getSession();

    if (!sessionData?.user?.id) {
      return { user: null };
    }
    const session = sessionData;

    // Prefetch user data
    await queryClient.prefetchQuery({
      queryKey: ['user', 'profile', session.user.id],
      queryFn: () => getCurrentUserFn({ data: undefined })
    });

    // Prefetch user preferences
    await queryClient.prefetchQuery({
      queryKey: ['user', 'preferences', session.user.id],
      queryFn: () => getUserPreferencesFn({ data: undefined })
    });

    return { user: session.user };
  }
});

function ProfilePage() {
  const routeData = Route.useLoaderData();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const { data: sessionData, refetch: refetchSession } = useSession();
  const [activeTab, setActiveTab] = useState('profile');
  const [isEditing, setIsEditing] = useState(false);

  const [profileForm, setProfileForm] = useState<ProfileFormData>({
    name: '',
    email: '',
    phone: '',
    image: ''
  });

  const [preferences, setPreferences] = useState<ClinicPreferences>({
    notificationsEnabled: true,
    emailNotifications: true,
    smsNotifications: false,
    twoFactorEnabled: false
  });

  const [passwordForm, setPasswordForm] = useState<ChangePasswordData>({
    currentPassword: '',
    newPassword: '',
    confirmPassword: ''
  });

  // Get session user from both route data and live session
  const sessionUser = routeData.user || sessionData?.user;
  const session = sessionUser;

  useEffect(() => {
    if (session) {
      setProfileForm({
        name: session.name || '',
        email: session.email || '',
        image: session.image || ''
      });
    }
  }, [session]);

  // Load preferences
  const { data: preferencesData, isLoading: preferencesLoading } = useQuery({
    queryKey: ['user', 'preferences', session?.id || ''],
    queryFn: () => getUserPreferencesFn({ data: undefined }),
    enabled: !!session?.id
  });

  useEffect(() => {
    if (preferencesData?.data) {
      setPreferences({
        notificationsEnabled: preferencesData.data.notificationsEnabled ?? true,
        emailNotifications: preferencesData.data.emailNotifications ?? true,
        smsNotifications: preferencesData.data.smsNotifications ?? false,
        twoFactorEnabled: preferencesData.data.twoFactorEnabled ?? false
      });
    }
  }, [preferencesData]);

  // Fetch user details
  const { data: userData, isLoading: userLoading } = useQuery({
    queryKey: ['user', 'profile', session?.id || ''],
    queryFn: () => getCurrentUserFn({ data: undefined }),
    enabled: !!session?.id
  });

  // Update profile mutation
  const updateProfileMutation = useMutation({
    mutationFn: (data: ProfileFormData) =>
      updateUserProfileFn({
        data: {
          name: data.name,
          image: data.image,
          phone: data.phone
        }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'profile', session?.id] });
      refetchSession();
      setIsEditing(false);
      toast.success('Profile updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update profile: ${error.message}`);
    }
  });

  // Change password mutation
  const changePasswordMutation = useMutation({
    mutationFn: (data: ChangePasswordData) => {
      if (data.newPassword !== data.confirmPassword) {
        throw new Error('New passwords do not match');
      }
      return changePasswordFn({
        data: {
          currentPassword: data.currentPassword,
          newPassword: data.newPassword
        }
      });
    },
    onSuccess: () => {
      setPasswordForm({
        currentPassword: '',
        newPassword: '',
        confirmPassword: ''
      });
      toast.success('Password changed successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to change password: ${error.message}`);
    }
  });

  // Update preferences mutation
  const updatePreferencesMutation = useMutation({
    mutationFn: (data: ClinicPreferences) =>
      updateUserPreferencesFn({
        data: {
          notificationsEnabled: data.notificationsEnabled,
          emailNotifications: data.emailNotifications,
          smsNotifications: data.smsNotifications,
          twoFactorEnabled: data.twoFactorEnabled
        }
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user', 'preferences', session?.id || ''] });
      toast.success('Preferences updated successfully!');
    },
    onError: (error: Error) => {
      toast.error(`Failed to update preferences: ${error.message}`);
    }
  });

  const handleProfileSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    updateProfileMutation.mutate(profileForm);
  };

  const handlePasswordSubmit = (e: React.SubmitEvent) => {
    e.preventDefault();
    changePasswordMutation.mutate(passwordForm);
  };

  const handlePreferenceChange = (key: keyof ClinicPreferences, value: boolean) => {
    const newPreferences = { ...preferences, [key]: value };
    setPreferences(newPreferences);
    updatePreferencesMutation.mutate(newPreferences);
  };

  const handleSignOut = async () => {
    const { signOut } = await import('@/lib/auth/client');
    await signOut();
    await navigate({ to: '/sign-in' });
  };

  const getInitials = (name: string) =>
    name
      .split(' ')
      .map(n => n[0])
      .join('')
      .toUpperCase()
      .slice(0, 2);

  const getRoleBadgeColor = (role?: string) => {
    switch (role?.toLowerCase()) {
      case 'admin':
        return 'bg-red-100 text-red-700 dark:bg-red-900/20 dark:text-red-400';
      case 'doctor':
        return 'bg-blue-100 text-blue-700 dark:bg-blue-900/20 dark:text-blue-400';
      case 'staff':
      case 'nurse':
        return 'bg-green-100 text-green-700 dark:bg-green-900/20 dark:text-green-400';
      default:
        return 'bg-gray-100 text-gray-700 dark:bg-gray-800 dark:text-gray-400';
    }
  };

  if ((userLoading || preferencesLoading) && !userData) {
    return (
      <div className='container mx-auto max-w-5xl space-y-6 p-6'>
        <Skeleton className='h-8 w-48' />
        <Card>
          <CardContent className='pt-6'>
            <Skeleton className='h-40 w-full' />
          </CardContent>
        </Card>
      </div>
    );
  }

  // Use the User interface from types to avoid 'any'
  const currentUser = (userData?.data || session) as User;
  const isLoading =
    updateProfileMutation.isPending || changePasswordMutation.isPending || updatePreferencesMutation.isPending;

  return (
    <div className='container mx-auto max-w-5xl space-y-6 p-6'>
      <div className='space-y-2'>
        <h1 className='font-bold text-3xl tracking-tight'>Profile Settings</h1>
        <p className='text-muted-foreground'>Manage your account settings and clinical preferences</p>
      </div>

      <Tabs
        className='space-y-6'
        onValueChange={setActiveTab}
        value={activeTab}
      >
        <TabsList className='grid w-full max-w-md grid-cols-3'>
          <TabsTrigger value='profile'>Profile</TabsTrigger>
          <TabsTrigger value='security'>Security</TabsTrigger>
          <TabsTrigger value='preferences'>Preferences</TabsTrigger>
        </TabsList>

        {/* Profile Tab */}
        <TabsContent
          className='space-y-6'
          value='profile'
        >
          <Card>
            <CardContent className='pt-6'>
              <div className='flex flex-col items-center gap-6 sm:flex-row sm:items-start'>
                <Avatar
                  className='h-24 w-24'
                  key={currentUser?.image}
                >
                  <AvatarImage src={currentUser?.image || ''} />
                  <AvatarFallback className='bg-linear-to-br from-blue-500 to-teal-500 text-2xl text-white'>
                    {getInitials(currentUser?.name || 'User')}
                  </AvatarFallback>
                </Avatar>
                <div className='flex-1 text-center sm:text-left'>
                  <div className='flex flex-col items-center gap-2 sm:flex-row sm:items-center sm:justify-between'>
                    <div>
                      <h2 className='font-bold text-2xl'>{currentUser?.name}</h2>
                      <Badge className={getRoleBadgeColor(currentUser?.role || 'staff')}>
                        {(currentUser?.role || 'STAFF').toUpperCase()}
                      </Badge>
                    </div>
                    <Button
                      onClick={() => setIsEditing(!isEditing)}
                      variant='outline'
                    >
                      {isEditing ? <X className='mr-2 h-4 w-4' /> : <Edit2 className='mr-2 h-4 w-4' />}
                      {isEditing ? 'Cancel' : 'Edit Profile'}
                    </Button>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Personal Information</CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className='space-y-4'
                onSubmit={handleProfileSubmit}
              >
                <div className='grid gap-4 md:grid-cols-2'>
                  <div className='space-y-2'>
                    <Label>Full Name</Label>
                    <Input
                      disabled={!isEditing}
                      onChange={e => setProfileForm({ ...profileForm, name: e.target.value })}
                      placeholder='Your full name'
                      value={profileForm.name}
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label>Email</Label>
                    <Input
                      disabled
                      placeholder='email@example.com'
                      value={profileForm.email}
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label>Phone Number</Label>
                    <Input
                      disabled={!isEditing}
                      onChange={e =>
                        setProfileForm({
                          ...profileForm,
                          phone: e.target.value
                        })
                      }
                      placeholder='+1 (555) 000-0000'
                      value={profileForm.phone || ''}
                    />
                  </div>
                  <div className='space-y-2'>
                    <Label>Profile Image URL</Label>
                    <Input
                      disabled={!isEditing}
                      onChange={e =>
                        setProfileForm({
                          ...profileForm,
                          image: e.target.value
                        })
                      }
                      placeholder='https://example.com/avatar.jpg'
                      value={profileForm.image || ''}
                    />
                  </div>
                </div>
                {isEditing && (
                  <Button
                    disabled={isLoading}
                    type='submit'
                  >
                    {isLoading ? 'Saving...' : 'Save Changes'}
                  </Button>
                )}
              </form>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Security Tab */}
        <TabsContent value='security'>
          <Card className='mb-6'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Key className='h-5 w-5' /> Change Password
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form
                className='space-y-4'
                onSubmit={handlePasswordSubmit}
              >
                <div className='space-y-2'>
                  <Label>Current Password</Label>
                  <Input
                    onChange={e =>
                      setPasswordForm({
                        ...passwordForm,
                        currentPassword: e.target.value
                      })
                    }
                    placeholder='Enter your current password'
                    required
                    type='password'
                    value={passwordForm.currentPassword}
                  />
                </div>
                <div className='space-y-2'>
                  <Label>New Password</Label>
                  <Input
                    onChange={e =>
                      setPasswordForm({
                        ...passwordForm,
                        newPassword: e.target.value
                      })
                    }
                    placeholder='Enter new password'
                    required
                    type='password'
                    value={passwordForm.newPassword}
                  />
                </div>
                <div className='space-y-2'>
                  <Label>Confirm New Password</Label>
                  <Input
                    onChange={e =>
                      setPasswordForm({
                        ...passwordForm,
                        confirmPassword: e.target.value
                      })
                    }
                    placeholder='Confirm new password'
                    required
                    type='password'
                    value={passwordForm.confirmPassword}
                  />
                </div>
                <Button
                  disabled={isLoading}
                  type='submit'
                  variant='outline'
                >
                  {isLoading ? 'Updating...' : 'Update Password'}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Shield className='h-5 w-5' /> Security Options
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-4'>
              <div className='flex items-center justify-between'>
                <div className='space-y-0.5'>
                  <Label>Two-Factor Authentication</Label>
                  <p className='text-muted-foreground text-sm'>Add an extra layer of security to your account.</p>
                </div>
                <Switch
                  checked={preferences.twoFactorEnabled}
                  disabled={isLoading}
                  onCheckedChange={val => handlePreferenceChange('twoFactorEnabled', val)}
                />
              </div>
              <Separator />
              <Button
                onClick={handleSignOut}
                variant='destructive'
              >
                <LogOut className='mr-2 h-4 w-4' /> Sign Out
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Preferences Tab */}
        <TabsContent value='preferences'>
          <Card>
            <CardHeader>
              <CardTitle className='flex items-center gap-2'>
                <Bell className='h-5 w-5' /> Notification Preferences
              </CardTitle>
            </CardHeader>
            <CardContent className='space-y-6'>
              <div className='flex items-center justify-between'>
                <div className='space-y-0.5'>
                  <Label>Enable Notifications</Label>
                  <p className='text-muted-foreground text-sm'>
                    Receive alerts about appointments and patient updates.
                  </p>
                </div>
                <Switch
                  checked={preferences.notificationsEnabled}
                  disabled={isLoading}
                  onCheckedChange={val => handlePreferenceChange('notificationsEnabled', val)}
                />
              </div>
              <Separator />
              <div className='flex items-center justify-between'>
                <div className='space-y-0.5'>
                  <Label>Email Notifications</Label>
                  <p className='text-muted-foreground text-sm'>Receive daily summaries via email.</p>
                </div>
                <Switch
                  checked={preferences.emailNotifications}
                  disabled={isLoading}
                  onCheckedChange={val => handlePreferenceChange('emailNotifications', val)}
                />
              </div>
              <Separator />
              <div className='flex items-center justify-between'>
                <div className='space-y-0.5'>
                  <Label>SMS Alerts</Label>
                  <p className='text-muted-foreground text-sm'>Get urgent alerts on your phone.</p>
                </div>
                <Switch
                  checked={preferences.smsNotifications}
                  disabled={isLoading}
                  onCheckedChange={val => handlePreferenceChange('smsNotifications', val)}
                />
              </div>
            </CardContent>
          </Card>

          <Card className='mt-6 border-destructive/20'>
            <CardHeader>
              <CardTitle className='flex items-center gap-2 text-destructive'>
                <Shield className='h-5 w-5' /> Danger Zone
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className='mb-4 text-muted-foreground text-sm'>
                Once you sign out, you'll need to log in again to access your account.
              </p>
              <Button
                onClick={handleSignOut}
                variant='destructive'
              >
                <LogOut className='mr-2 h-4 w-4' /> Sign Out
              </Button>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
