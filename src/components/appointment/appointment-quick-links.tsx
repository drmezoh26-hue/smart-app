'use client';

import { Link, useSearch } from '@tanstack/react-router';

import { ReviewForm } from '@/components/dialogs/review-form';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useSession } from '@/lib/auth/client';
import { cn } from '@/lib/utils';

interface QuickLink {
  name: string;
  href: string;
  icon?: string;
  color: string;
  category: string;
}

const quickLinks: QuickLink[] = [
  { name: 'Charts', href: '?cat=charts', color: 'gray', category: 'charts' },
  { name: 'Appointments', href: '?cat=appointments', color: 'violet', category: 'appointments' },
  { name: 'Diagnosis', href: '?cat=diagnosis', color: 'blue', category: 'diagnosis' },
  { name: 'Bills', href: '?cat=billing', color: 'green', category: 'billing' },
  { name: 'Medical History', href: '?cat=medical-history', color: 'red', category: 'medical-history' },
  { name: 'Payments', href: '?cat=payments', color: 'purple', category: 'payments' },
  { name: 'Lab Test', href: '?cat=lab-test', color: 'purple', category: 'lab-test' },
  { name: 'Vital Signs', href: '?cat=appointments#vital-signs', color: 'purple', category: 'vital-signs' }
];

const colorClasses: Record<string, string> = {
  gray: 'bg-gray-100 text-gray-600 hover:bg-gray-200',
  violet: 'bg-violet-100 text-violet-600 hover:bg-violet-200',
  blue: 'bg-blue-100 text-blue-600 hover:bg-blue-200',
  green: 'bg-green-100 text-green-600 hover:bg-green-200',
  red: 'bg-red-100 text-red-600 hover:bg-red-200',
  purple: 'bg-purple-100 text-purple-600 hover:bg-purple-200'
};

interface AppointmentQuickLinksProps {
  staffId: string;
  onCategoryChange?: (category: string) => void;
}

export const AppointmentQuickLinks = ({ staffId, onCategoryChange }: AppointmentQuickLinksProps) => {
  const search = useSearch({ from: '__root__' }) as { cat?: string };
  const { data: session } = useSession();
  const currentCategory = search?.cat || 'appointments';
  const isPatient = session?.user?.role?.toLowerCase() === 'patient';

  const handleLinkClick = (category: string) => {
    if (onCategoryChange) {
      onCategoryChange(category);
    }
  };

  return (
    <Card className='w-full rounded-xl bg-white shadow-none'>
      <CardHeader>
        <CardTitle>Quick Links</CardTitle>
      </CardHeader>
      <CardContent className='flex flex-wrap gap-2'>
        {quickLinks.map(link => (
          <Link
            className={cn(
              'rounded-lg px-4 py-2 transition-all duration-200',
              colorClasses[link.color],
              currentCategory === link.category && 'ring-2 ring-offset-2'
            )}
            from='/record/appointments/$id'
            key={link.name}
            onClick={() => handleLinkClick(link.category)}
            search={{ cat: link.category }}
          >
            {link.name}
          </Link>
        ))}

        {!isPatient && <ReviewForm staffId={staffId} />}
      </CardContent>
    </Card>
  );
};
