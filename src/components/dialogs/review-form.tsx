'use client';

import { usePowerSync } from '@powersync/react';
import { useQueryClient } from '@tanstack/react-query';
import { useRouter } from '@tanstack/react-router';
import { useSelector } from '@tanstack/react-store';
import { Plus, Star } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { useSession } from '@/lib/auth/client';
import { cn } from '@/lib/utils';
import { createReview } from '@/server/general';

import { useAppForm } from '../ui/tanstack-form';

// const reviewSchema = z.object({
//   patientId: z.string(),
//   staffId: z.string(),
//   rating: z.number().min(1).max(5),
//   comment: z.string().optional()
// });

// type ReviewFormValues = z.infer<typeof reviewSchema>;

interface ReviewFormProps {
  staffId: string;
  onSuccess?: () => void;
}

export const ReviewForm = ({ staffId, onSuccess }: ReviewFormProps) => {
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [hoveredRating, setHoveredRating] = useState(0);
  const queryClient = useQueryClient();
  const router = useRouter();
  const { data: session } = useSession();
  const powerSync = usePowerSync();

  const form = useAppForm({
    defaultValues: {
      patientId: session?.user?.id || '',
      staffId: staffId,
      rating: 5,
      comment: ''
    },
    onSubmit: async ({ value }) => {
      try {
        setLoading(true);
        const response = await createReview({ data: value });

        if (response.success) {
          toast.success(response.message || 'Review submitted successfully');

          // Sync to PowerSync
          if (powerSync && response.data) {
            await powerSync.execute(
              `INSERT INTO ratings (
								id, staffId, patientId, rating, comment, createdAt, updatedAt
							) VALUES (?, ?, ?, ?, ?, ?, ?)`,
              [
                response.data.id,
                staffId,
                session?.user?.id,
                value.rating,
                value.comment || null,
                Date.now(),
                Date.now()
              ]
            );
          }

          queryClient.invalidateQueries({ queryKey: ['ratings', staffId] });
          router.invalidate();
          form.reset();
          setOpen(false);
          onSuccess?.();
        } else {
          toast.error(response.message || 'Failed to submit review');
        }
      } catch (_error) {
        toast.error('Failed to create review');
      } finally {
        setLoading(false);
      }
    }
  });

  const rating = useSelector(form.store, state => state.values.rating);

  return (
    <Dialog
      onOpenChange={setOpen}
      open={open}
    >
      <DialogTrigger asChild>
        <Button
          className='rounded-lg bg-black/10 px-4 py-2 font-light text-black hover:bg-transparent'
          size='sm'
          variant='ghost'
        >
          <Plus className='mr-1 h-4 w-4' /> Add New Review
        </Button>
      </DialogTrigger>

      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Review</DialogTitle>
          <DialogDescription>Please fill in the form below to add a new review.</DialogDescription>
        </DialogHeader>

        <form
          className='space-y-6'
          onSubmit={e => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
        >
          <form.Field name='rating'>
            {field => (
              <div>
                <Label>Rating</Label>
                <div className='flex items-center gap-2'>
                  {[1, 2, 3, 4, 5].map(star => (
                    <button
                      className='focus:outline-none'
                      key={star}
                      onClick={() => field.handleChange(star)}
                      onMouseEnter={() => setHoveredRating(star)}
                      onMouseLeave={() => setHoveredRating(0)}
                      type='button'
                    >
                      <Star
                        className={cn(
                          'h-8 w-8 transition-all',
                          star <= (hoveredRating || rating) ? 'fill-yellow-500 text-yellow-500' : 'text-gray-400'
                        )}
                      />
                    </button>
                  ))}
                </div>
                {field.state.meta.errors && (
                  <p className='text-red-500 text-sm'>{field.state.meta.errors.join(', ')}</p>
                )}
              </div>
            )}
          </form.Field>

          <form.Field name='comment'>
            {field => (
              <div>
                <Label htmlFor={field.name}>Comment</Label>
                <Textarea
                  disabled={loading}
                  id={field.name}
                  onChange={e => field.handleChange(e.target.value)}
                  placeholder='Write your review here...'
                  rows={4}
                  value={field.state.value || ''}
                />
              </div>
            )}
          </form.Field>

          <form.Subscribe>
            {({ canSubmit, isSubmitting }) => (
              <Button
                className='w-full'
                disabled={!canSubmit || loading || isSubmitting}
                type='submit'
              >
                {loading ? 'Submitting...' : 'Submit'}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
};
