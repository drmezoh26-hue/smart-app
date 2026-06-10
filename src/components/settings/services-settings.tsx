'use client';

import { usePowerSync } from '@powersync/react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { deleteService, getServicesFn as getServices, updateService } from '@/server/admin';

import type { Services } from '../../types/interfaces';
import { AddService } from '../dialogs/add-service';
import { Table, type TableColumn } from '../tables/table';
import { Button } from '../ui/button';
import { CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '../ui/dialog';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';

export const ServiceSettings = () => {
  const [editingService, setEditingService] = useState<Services | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);

  const queryClient = useQueryClient();
  const powerSync = usePowerSync();

  const { data, isLoading, refetch } = useQuery({
    queryKey: ['services'],
    queryFn: () => getServices()
  });

  const handleUpdateService = async (updatedData: Partial<Services>) => {
    if (!editingService) return;

    try {
      const result = await updateService({
        data: {
          id: editingService.id,
          data: {
            ...updatedData
          }
        }
      });

      if (result.success) {
        toast.success('Service updated successfully');

        // Sync to PowerSync
        if (powerSync && result.data) {
          await powerSync.execute(
            `UPDATE services
             SET serviceName = ?, description = ?, price = ?, updatedAt = ?
             WHERE id = ?`,
            [result.data.serviceName, result.data.description, result.data.price, Date.now(), result.data.id]
          );
        }

        queryClient.invalidateQueries({ queryKey: ['services'] });
        setIsEditDialogOpen(false);
        setEditingService(null);
      } else {
        toast.error(result.message || 'Failed to update service');
      }
    } catch (error) {
      console.error('Error updating service:', error);
      toast.error('Something went wrong');
    }
  };

  const handleDeleteService = async () => {
    if (!deletingId) return;

    try {
      const result = await deleteService({ data: { id: deletingId } });

      if (result.success) {
        toast.success('Service deleted successfully');

        // Sync to PowerSync
        if (powerSync) {
          await powerSync.execute('DELETE FROM services WHERE id = ?', [deletingId]);
        }

        queryClient.invalidateQueries({ queryKey: ['services'] });
        setIsDeleteDialogOpen(false);
        setDeletingId(null);
      } else {
        toast.error(result.message || 'Failed to delete service');
      }
    } catch (error) {
      console.error('Error deleting service:', error);
      toast.error('Something went wrong');
    }
  };

  const columns: TableColumn<Services>[] = [
    {
      header: 'ID',
      key: 'id',
      sortable: true,
      className: 'hidden md:table-cell'
    },
    {
      header: 'Service Name',
      key: 'serviceName',
      sortable: true,
      className: 'hidden md:table-cell'
    },
    {
      header: 'Price',
      key: 'price',
      sortable: true,
      className: 'hidden md:table-cell',
      cell: value => `$${Number.parseFloat(value).toFixed(2)}`
    },
    {
      header: 'Description',
      key: 'description',
      sortable: false,
      className: 'hidden xl:table-cell',
      cell: value => <p className='line-clamp-2 max-w-md'>{value || 'No description'}</p>
    },
    {
      header: 'Actions',
      key: 'actions',
      sortable: false,
      cell: (_, row) => (
        <div className='flex items-center gap-2'>
          <Button
            className='text-blue-600 hover:text-blue-700'
            onClick={e => {
              e.stopPropagation();
              setEditingService(row);
              setIsEditDialogOpen(true);
            }}
            size='sm'
            variant='ghost'
          >
            <Edit className='h-4 w-4' />
          </Button>
          <Button
            className='text-red-600 hover:text-red-700'
            onClick={e => {
              e.stopPropagation();
              setDeletingId(row.id);
              setIsDeleteDialogOpen(true);
            }}
            size='sm'
            variant='ghost'
          >
            <Trash2 className='h-4 w-4' />
          </Button>
        </div>
      )
    }
  ];

  return (
    <>
      <CardHeader className='flex flex-row items-center justify-between'>
        <div>
          <CardTitle className='capitalize'>Services</CardTitle>
          <CardDescription>Manage medical services, pricing, and descriptions from this section.</CardDescription>
        </div>
        <AddService onSuccess={() => refetch()} />
      </CardHeader>

      <CardContent>
        <Table
          columns={columns}
          data={data?.data || []}
          emptyMessage="No services found. Click 'Add Service' to create one."
          loading={isLoading}
          pageSize={10}
          showPagination={true}
          showSearch={true}
        />
      </CardContent>

      {/* Edit Service Dialog */}
      <Dialog
        onOpenChange={setIsEditDialogOpen}
        open={isEditDialogOpen}
      >
        <DialogContent className='sm:max-w-[425px]'>
          <DialogHeader>
            <DialogTitle>Edit Service</DialogTitle>
            <DialogDescription>Update the service details below.</DialogDescription>
          </DialogHeader>
          {editingService && (
            <form
              className='space-y-4'
              onSubmit={e => {
                e.preventDefault();
                const formData = new FormData(e.currentTarget);
                handleUpdateService({
                  serviceName: formData.get('serviceName') as string,
                  description: formData.get('description') as string,
                  price: Number.parseFloat(formData.get('price') as string)
                });
              }}
            >
              <div>
                <Label htmlFor='serviceName'>Service Name</Label>
                <Input
                  defaultValue={editingService.serviceName}
                  id='serviceName'
                  name='serviceName'
                  required
                />
              </div>
              <div>
                <Label htmlFor='price'>Price ($)</Label>
                <Input
                  defaultValue={editingService.price}
                  id='price'
                  name='price'
                  required
                  step='0.01'
                  type='number'
                />
              </div>
              <div>
                <Label htmlFor='description'>Description</Label>
                <Textarea
                  defaultValue={editingService.description || ''}
                  id='description'
                  name='description'
                  rows={3}
                />
              </div>
              <DialogFooter>
                <Button
                  onClick={() => setIsEditDialogOpen(false)}
                  type='button'
                  variant='outline'
                >
                  Cancel
                </Button>
                <Button type='submit'>Save Changes</Button>
              </DialogFooter>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog
        onOpenChange={setIsDeleteDialogOpen}
        open={isDeleteDialogOpen}
      >
        <DialogContent className='sm:max-w-[425px]'>
          <DialogHeader>
            <DialogTitle>Confirm Deletion</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete this service? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              onClick={() => setIsDeleteDialogOpen(false)}
              type='button'
              variant='outline'
            >
              Cancel
            </Button>
            <Button
              onClick={handleDeleteService}
              type='button'
              variant='destructive'
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};
