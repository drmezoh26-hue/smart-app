import React from 'react';

import { getPowerSyncInstance } from '../../integrations/powersync/provider';

export interface SyncOperation {
  table: string;
  data: Record<string, unknown>;
  operation: 'PUT' | 'PATCH' | 'DELETE';
}

export async function syncToPowerSync(
  table: string,
  data: Record<string, unknown>,
  operation: 'PUT' | 'PATCH' | 'DELETE' = 'PUT'
) {
  try {
    const powerSync = getPowerSyncInstance();

    switch (operation) {
      case 'PUT':
      case 'PATCH': {
        // Convert timestamps to numbers if they're dates
        const syncedData: Record<string, unknown> = {
          ...data,
          updatedAt: data.updatedAt instanceof Date ? data.updatedAt.getTime() : data.updatedAt,
          createdAt: data.createdAt instanceof Date ? data.createdAt.getTime() : data.createdAt,
          dateOfBirth: data.dateOfBirth instanceof Date ? data.dateOfBirth.getTime() : data.dateOfBirth,
          appointmentDate: data.appointmentDate instanceof Date ? data.appointmentDate.getTime() : data.appointmentDate,
          billDate: data.billDate instanceof Date ? data.billDate.getTime() : data.billDate,
          paymentDate: data.paymentDate instanceof Date ? data.paymentDate.getTime() : data.paymentDate,
          takenAt: data.takenAt instanceof Date ? data.takenAt.getTime() : data.takenAt,
          _sync_timestamp: Date.now()
        };

        // Get column names from the data
        const columns = Object.keys(syncedData);
        const placeholders = columns.map(() => '?').join(',');
        const values = columns.map(col => syncedData[col]);

        await powerSync.execute(
          `INSERT OR REPLACE INTO ${table} (${columns.join(',')}) VALUES (${placeholders})`,
          values
        );
        break;
      }

      case 'DELETE':
        await powerSync.execute(`DELETE FROM ${table} WHERE id = ?`, [data.id]);
        break;
    }

    // Trigger sync if online
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      await powerSync.waitForFirstSync();
    }

    return true;
  } catch (error) {
    console.error(`Failed to sync ${operation} on ${table}:`, error);
    return false;
  }
}

export async function syncBulkToPowerSync(operations: SyncOperation[]) {
  const powerSync = getPowerSyncInstance();

  try {
    // Start a transaction for bulk operations
    await powerSync.execute('BEGIN TRANSACTION');

    for (const op of operations) {
      await syncToPowerSync(op.table, op.data, op.operation);
    }

    await powerSync.execute('COMMIT');

    // Trigger sync if online
    if (typeof navigator !== 'undefined' && navigator.onLine) {
      await powerSync.waitForFirstSync();
    }

    return true;
  } catch (error) {
    await powerSync.execute('ROLLBACK');
    console.error('Failed to sync bulk operations:', error);
    return false;
  }
}

export async function getOfflineData<T = Record<string, unknown>>(table: string, id?: string): Promise<T | T[] | null> {
  const powerSync = getPowerSyncInstance();

  try {
    if (id) {
      const result = await powerSync.get(`SELECT * FROM ${table} WHERE id = ?`, [id]);
      return result as T | null;
    }
    const results = await powerSync.getAll(`SELECT * FROM ${table}`);
    return results as T[];
  } catch (error) {
    console.error(`Failed to get data from ${table}:`, error);
    return null;
  }
}

// React hooks for offline data
export function useOfflineQuery<T = Record<string, unknown>>(table: string, id?: string) {
  const [data, setData] = React.useState<T | T[] | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    let mounted = true;

    async function loadData() {
      try {
        setLoading(true);
        const result = await getOfflineData<T>(table, id);
        if (mounted) {
          setData(result);
          setError(null);
        }
      } catch (err) {
        if (mounted) {
          setError(err as Error);
        }
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    }

    loadData();

    return () => {
      mounted = false;
    };
  }, [table, id]);

  return { data, loading, error };
}
