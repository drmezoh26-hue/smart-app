// src/components/hotkeys.tsx
import {
  type HotkeyCallback,
  type HotkeyMeta,
  type HotkeyOptions,
  type HotkeyRegistrationView,
  HotkeysProvider,
  useHotkey,
  useHotkeyRegistrations,
  useHotkeySequences,
  useHotkeys
} from '@tanstack/react-hotkeys';
import { useQueryClient } from '@tanstack/react-query';
import { useNavigate, useRouter } from '@tanstack/react-router';
import * as React from 'react';
import { toast } from 'sonner';

// Extend HotkeyMeta with our custom properties
declare module '@tanstack/react-hotkeys' {
  interface HotkeyMeta {
    name?: string;
    description?: string;
    icon?: React.ReactNode;
    category?: 'navigation' | 'actions' | 'data' | 'admin';
  }
}

// Define a local interface that includes our augmented HotkeyMeta and the callback
interface AugmentedHotkeyRegistrationView extends HotkeyRegistrationView {
  meta?: HotkeyMeta;
  callback?: HotkeyCallback;
}

// Re-export HotkeysProvider
export { HotkeysProvider };

// Define a proper type for hotkey definitions
interface HotkeyDefinition {
  hotkey: string; // Keep as string, will be split for sequences
  meta?: HotkeyMeta;
  callback: HotkeyCallback;
  options?: HotkeyOptions;
}

// Navigation Hotkeys
export function NavigationHotkeys() {
  const router = useRouter();

  const hotkeys = React.useMemo(
    () => [
      {
        hotkey: 'Mod+D',
        meta: {
          name: 'Dashboard',
          description: 'Navigate to dashboard',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/', search: { locale: 'en' } });
        }
      },
      {
        hotkey: 'Mod+A',
        meta: {
          name: 'Appointments',
          description: 'View all appointments',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/appointments' });
        }
      },
      {
        hotkey: 'Mod+P',
        meta: {
          name: 'Patients',
          description: 'View all patients',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/patients' });
        }
      },
      {
        hotkey: 'Mod+O',
        meta: {
          name: 'Doctors',
          description: 'View all doctors',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/doctors' });
        }
      },
      {
        hotkey: 'Mod+S',
        meta: {
          name: 'Staff',
          description: 'View all staff members',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/staffs' });
        }
      },
      {
        hotkey: 'Mod+B',
        meta: {
          name: 'Billing',
          description: 'View billing overview',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/billing' });
        }
      },
      {
        hotkey: 'Mod+M',
        meta: {
          name: 'Medical Records',
          description: 'View medical records',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/medical-records' });
        }
      },
      {
        hotkey: 'Mod+Shift+S',
        meta: {
          name: 'Settings',
          description: 'Open system settings',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/admin/system-settings' });
        }
      },
      {
        hotkey: 'G H',
        meta: {
          name: 'Go Home',
          description: 'Navigate to home page',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/', search: { locale: 'en' } });
        }
      },
      {
        hotkey: 'G A',
        meta: {
          name: 'Go to Appointments',
          description: 'Navigate to appointments',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/appointments' });
        }
      },
      {
        hotkey: 'G P',
        meta: {
          name: 'Go to Patients',
          description: 'Navigate to patients',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/patients' });
        }
      },
      {
        hotkey: 'G D',
        meta: {
          name: 'Go to Doctors',
          description: 'Navigate to doctors',
          category: 'navigation'
        },
        callback: () => {
          router.navigate({ to: '/record/doctors' });
        }
      }
    ],
    [router]
  );

  // Separate hotkeys into single-key/chord hotkeys and sequences
  const singleHotkeys = React.useMemo(() => hotkeys.filter(h => !h.hotkey.includes(' ')), [hotkeys]);
  const sequenceHotkeys = React.useMemo(() => hotkeys.filter(h => h.hotkey.includes(' ')), [hotkeys]);

  useHotkeys(
    singleHotkeys.map(h => ({
      hotkey: h.hotkey,
      callback: h.callback,
      options: { meta: h.meta, ...h.options }
    }))
  );

  useHotkeySequences(
    sequenceHotkeys.map(h => ({
      sequence: h.hotkey.split(' '), // Split string into array for sequences
      callback: h.callback,
      options: { meta: h.meta, ...h.options }
    }))
  );

  return null;
}

// Data Management Hotkeys
export function DataHotkeys() {
  const queryClient = useQueryClient();

  const hotkeys: HotkeyDefinition[] = React.useMemo(
    () => [
      {
        hotkey: 'Mod+R',
        meta: {
          name: 'Refresh Data',
          description: 'Refresh current page data',
          category: 'data'
        },
        callback: async (e: KeyboardEvent) => {
          e.preventDefault();
          await queryClient.refetchQueries();
          toast.success('Data refreshed');
        }
      },
      {
        hotkey: 'Mod+Shift+R',
        meta: {
          name: 'Hard Refresh',
          description: 'Clear cache and refresh all data',
          category: 'data'
        },
        callback: async (e: KeyboardEvent) => {
          e.preventDefault();
          queryClient.clear();
          await queryClient.refetchQueries();
          toast.success('Cache cleared and data refreshed');
        }
      },
      {
        hotkey: 'Mod+F',
        meta: {
          name: 'Focus Search',
          description: 'Focus the search input',
          category: 'data'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          const searchInput = document.querySelector(
            'input[type="search"], input[placeholder*="Search"]'
          ) as HTMLInputElement;
          if (searchInput) {
            searchInput.focus();
          }
        }
      },
      {
        hotkey: 'Escape',
        meta: {
          name: 'Clear Search',
          description: 'Clear search input and blur',
          category: 'data'
        },
        callback: (_e: KeyboardEvent) => {
          const searchInput = document.activeElement as HTMLInputElement;
          if (searchInput?.type === 'search' || searchInput?.placeholder?.includes('Search')) {
            searchInput.value = '';
            searchInput.dispatchEvent(new Event('input', { bubbles: true }));
            searchInput.blur();
          }
        }
      }
    ],
    [queryClient]
  );

  // Map hotkeys to the format expected by useHotkeys
  const mappedHotkeys = hotkeys.map(h => ({
    hotkey: h.hotkey,
    callback: h.callback,
    options: { meta: h.meta, ...h.options }
  }));
  useHotkeys(mappedHotkeys);

  return null;
}

// Action Hotkeys (Create, Edit, Delete, etc.)
interface ActionHotkeysProps {
  onCreate?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSave?: () => void;
  onCancel?: () => void;
  isEditing?: boolean;
  disabled?: boolean;
}

export function ActionHotkeys({
  onCreate,
  onEdit,
  onDelete,
  onSave,
  onCancel,
  isEditing = false,
  disabled = false
}: ActionHotkeysProps) {
  const hotkeys: HotkeyDefinition[] = React.useMemo(() => {
    const keys: HotkeyDefinition[] = [];

    if (onCreate && !isEditing) {
      keys.push({
        hotkey: 'Mod+N',
        meta: {
          name: 'Create New',
          description: 'Create a new record',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          if (!disabled) onCreate();
        }
      });
    }

    if (onEdit && !isEditing) {
      keys.push({
        hotkey: 'Mod+E',
        meta: {
          name: 'Edit',
          description: 'Edit current record',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          if (!disabled) onEdit();
        }
      });
    }

    if (onDelete && !isEditing) {
      keys.push({
        hotkey: 'Mod+Delete',
        meta: {
          name: 'Delete',
          description: 'Delete current record',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          if (!disabled && confirm('Are you sure you want to delete this item?')) {
            onDelete();
          }
        }
      });
    }

    if (onSave && isEditing) {
      keys.push({
        hotkey: 'Mod+S',
        meta: {
          name: 'Save',
          description: 'Save changes',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          if (!disabled) onSave();
        }
      });
    }

    if (onCancel && isEditing) {
      keys.push({
        hotkey: 'Escape',
        meta: {
          name: 'Cancel',
          description: 'Cancel editing',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          if (!disabled) onCancel();
        }
      });
    }

    return keys;
  }, [onCreate, onEdit, onDelete, onSave, onCancel, isEditing, disabled]);

  // Map hotkeys to the format expected by useHotkeys
  const mappedHotkeys = hotkeys.map(h => ({
    hotkey: h.hotkey,
    callback: h.callback,
    options: { meta: h.meta, ...h.options }
  }));
  useHotkeys(mappedHotkeys);

  return null;
}

// Modal/Dialog Hotkeys
interface ModalHotkeysProps {
  onClose: () => void;
  onConfirm?: () => void;
  isOpen?: boolean;
}

export function ModalHotkeys({ onClose, onConfirm, isOpen = true }: ModalHotkeysProps) {
  const hotkeys: HotkeyDefinition[] = React.useMemo(() => {
    const keys: HotkeyDefinition[] = [];

    if (isOpen) {
      keys.push({
        hotkey: 'Escape',
        meta: {
          name: 'Close',
          description: 'Close modal',
          category: 'actions'
        },
        callback: (e: KeyboardEvent) => {
          e.preventDefault();
          onClose();
        }
      });

      if (onConfirm) {
        keys.push({
          hotkey: 'Mod+Enter',
          meta: {
            name: 'Confirm',
            description: 'Confirm action',
            category: 'actions'
          },
          callback: (e: KeyboardEvent) => {
            e.preventDefault();
            onConfirm();
          }
        });
      }
    }

    return keys;
  }, [onClose, onConfirm, isOpen]);

  // Map hotkeys to the format expected by useHotkeys
  const mappedHotkeys = hotkeys.map(h => ({
    hotkey: h.hotkey,
    callback: h.callback,
    options: { meta: h.meta, ...h.options }
  }));
  useHotkeys(mappedHotkeys);

  return null;
}

// Full Hotkey Configuration Component
export function AppHotkeys() {
  const navigate = useNavigate();

  // Global hotkeys that work everywhere
  useHotkey(
    'Mod+K',
    (e: KeyboardEvent, hotkey: string) => {
      e.preventDefault();
      const event = new CustomEvent('open-command-palette');
      window.dispatchEvent(event);
    },
    {
      meta: {
        name: 'Command Palette',
        description: 'Open command palette',
        category: 'navigation'
      } as HotkeyMeta
    }
  );

  useHotkey(
    'Control+0',
    (e: KeyboardEvent, hotkey: string) => {
      e.preventDefault();
      const event = new CustomEvent('show-help-modal');
      window.dispatchEvent(event);
    },
    {
      meta: {
        name: 'Help',
        description: 'Show keyboard shortcuts help',
        category: 'navigation'
      } as HotkeyMeta
    }
  );

  useHotkey(
    'Mod+Shift+L',
    (e: KeyboardEvent, hotkey: string) => {
      e.preventDefault();
      navigate({ to: '/sign-in' });
    },
    {
      meta: {
        name: 'Login',
        description: 'Navigate to login page',
        category: 'navigation'
      } as HotkeyMeta
    }
  );

  return (
    <>
      <NavigationHotkeys />
      <DataHotkeys />
    </>
  );
}

// Helper function to format hotkey strings for display
function formatHotkeyDisplay(hotkey: string): string {
  return hotkey
    .replace(/mod/gi, '⌘')
    .replace(/shift/gi, '⇧')
    .replace(/alt/gi, '⌥')
    .replace(/ctrl/gi, '⌃')
    .replace(/enter/gi, '⏎')
    .replace(/delete/gi, '⌫')
    .replace(/escape/gi, '⎋')
    .toUpperCase();
}

// Keyboard Shortcuts Help Modal
export function KeyboardShortcutsHelp() {
  const [isOpen, setIsOpen] = React.useState(false);
  const registrations = useHotkeyRegistrations();

  React.useEffect(() => {
    const handleOpen = () => setIsOpen(true);
    window.addEventListener('show-help-modal', handleOpen);
    return () => window.removeEventListener('show-help-modal', handleOpen);
  }, []);

  if (!isOpen) return null;

  // Group registrations by category
  const registrationsData = registrations.hotkeys as unknown as AugmentedHotkeyRegistrationView[];

  const groupedHotkeys = registrationsData.reduce(
    (acc, reg) => {
      const category = reg.options?.meta?.category || 'other';
      if (!acc[category]) acc[category] = [];
      acc[category].push(reg);
      return acc;
    },
    {} as Record<string, AugmentedHotkeyRegistrationView[]>
  );

  const categoryLabels: Record<string, string> = {
    navigation: 'Navigation',
    actions: 'Actions',
    data: 'Data Management',
    admin: 'Administration',
    other: 'Other'
  };

  return (
    <div
      className='fixed inset-0 z-50 flex items-center justify-center bg-black/50'
      onClick={() => setIsOpen(false)}
    >
      <div
        className='max-h-[80vh] w-full max-w-2xl overflow-y-auto rounded-lg bg-white p-6 shadow-xl'
        onClick={e => e.stopPropagation()}
      >
        <div className='mb-4 flex items-center justify-between'>
          <h2 className='font-bold text-2xl'>Keyboard Shortcuts</h2>
          <button
            className='rounded-lg p-1 hover:bg-gray-100'
            onClick={() => setIsOpen(false)}
            type='button'
          >
            <span className='sr-only'>Close</span>
            <svg
              className='h-5 w-5'
              fill='none'
              stroke='currentColor'
              viewBox='0 0 24 24'
            >
              <title>Close</title>
              <path
                d='M6 18L18 6M6 6l12 12'
                strokeLinecap='round'
                strokeLinejoin='round'
                strokeWidth={2}
              />
            </svg>
          </button>
        </div>

        <div className='space-y-6'>
          {Object.entries(groupedHotkeys).map(([category, hotkeysList]) => (
            <div key={category}>
              <h3 className='mb-3 font-semibold text-gray-700 text-lg'>{categoryLabels[category] || category}</h3>
              <div className='space-y-2'>
                {hotkeysList.map((reg, idx) => (
                  <div
                    className='flex items-center justify-between rounded-lg border border-gray-100 bg-gray-50 p-3'
                    key={`${reg.hotkey}-${idx}`}
                  >
                    <div>
                      <p className='font-medium'>{reg.options?.meta?.name || reg.hotkey}</p>
                      <p className='text-gray-500 text-sm'>{reg.options?.meta?.description}</p>
                    </div>
                    <kbd className='rounded-md bg-white px-2 py-1 font-mono font-semibold text-gray-800 text-sm shadow-sm'>
                      {formatHotkeyDisplay(reg.hotkey)}
                    </kbd>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>

        <div className='mt-6 border-t pt-4 text-center text-gray-500 text-sm'>
          Press <kbd className='rounded bg-gray-100 px-1.5 py-0.5 font-mono'>ESC</kbd> to close
        </div>
      </div>
    </div>
  );
}

// Command Palette Component
export function CommandPalette() {
  const [isOpen, setIsOpen] = React.useState(false);
  const [search, setSearch] = React.useState('');
  const inputRef = React.useRef<HTMLInputElement>(null);
  const registrations = useHotkeyRegistrations();

  React.useEffect(() => {
    const handleOpen = () => {
      setIsOpen(true);
      setTimeout(() => inputRef.current?.focus(), 50);
    };
    window.addEventListener('open-command-palette', handleOpen);
    return () => window.removeEventListener('open-command-palette', handleOpen);
  }, []);

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen) {
        setIsOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen) return null;

  // Filter hotkeys based on search
  const registrationsData = registrations.hotkeys as unknown as AugmentedHotkeyRegistrationView[];

  const filteredHotkeys = registrationsData.filter(reg => {
    const name = reg.options?.meta?.name || '';
    const description = reg.options?.meta?.description || '';
    return (
      name.toLowerCase().includes(search.toLowerCase()) ||
      description.toLowerCase().includes(search.toLowerCase()) ||
      reg.hotkey.toLowerCase().includes(search.toLowerCase())
    );
  });

  return (
    <div
      className='fixed inset-0 z-50 flex items-start justify-center bg-black/50 pt-20'
      onClick={() => setIsOpen(false)}
    >
      <div
        className='w-full max-w-lg rounded-lg bg-white shadow-xl'
        onClick={e => e.stopPropagation()}
      >
        <div className='border-b p-4'>
          <input
            className='w-full text-lg outline-none placeholder:text-gray-400'
            onChange={e => setSearch(e.target.value)}
            placeholder='Search commands...'
            ref={inputRef}
            type='text'
            value={search}
          />
        </div>

        <div className='max-h-96 overflow-y-auto p-2'>
          {filteredHotkeys.length === 0 ? (
            <div className='p-4 text-center text-gray-500'>No commands found</div>
          ) : (
            filteredHotkeys.map((reg, idx) => {
              return (
                <button
                  className='flex w-full items-center justify-between rounded-lg p-3 text-left hover:bg-gray-100'
                  key={`${reg.hotkey}-${idx}`}
                  onClick={() => {
                    if (reg.callback) {
                      reg.callback(new KeyboardEvent('keydown'), {
                        hotkey: reg.hotkey,
                        parsedHotkey: reg.parsedHotkey
                      });
                    }
                    setIsOpen(false);
                  }}
                  type='button'
                >
                  {' '}
                  {/* hotkey is now string */}
                  <div>
                    <p className='font-medium'>{reg.options?.meta?.name || reg.hotkey}</p>
                    <p className='text-gray-500 text-sm'>{reg.options?.meta?.description}</p>
                  </div>
                  <kbd className='rounded-md bg-gray-100 px-2 py-1 font-mono text-sm'>
                    {formatHotkeyDisplay(reg.hotkey)}
                  </kbd>
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
