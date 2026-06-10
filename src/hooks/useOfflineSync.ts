import { usePowerSync } from '@powersync/react';
import { useCallback, useEffect, useState } from 'react';

export function useOfflineSync() {
  const powerSync = usePowerSync();
  const [syncing, setSyncing] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);

  useEffect(() => {
    const handleStatusChange = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', handleStatusChange);
    window.addEventListener('offline', handleStatusChange);
    return () => {
      window.removeEventListener('online', handleStatusChange);
      window.removeEventListener('offline', handleStatusChange);
    };
  }, []);

  const syncNow = useCallback(async () => {
    if (!powerSync || !isOnline) return;

    setSyncing(true);
    try {
      await powerSync.waitForFirstSync();
    } catch (error) {
      console.error('Manual sync failed:', error);
    } finally {
      setSyncing(false);
    }
  }, [powerSync, isOnline]);

  const executeOffline = useCallback(
    async <T>(query: string, params: unknown[] = []): Promise<T[]> => {
      if (!powerSync) throw new Error('PowerSync not available');

      const result = await powerSync.getAll(query, params);
      return result as T[];
    },
    [powerSync]
  );

  const executeOfflineOne = useCallback(
    async <T>(query: string, params: unknown[] = []): Promise<T | null> => {
      if (!powerSync) throw new Error('PowerSync not available');

      const result = await powerSync.get(query, params);
      return result as T | null;
    },
    [powerSync]
  );

  return {
    powerSync,
    syncing,
    syncNow,
    executeOffline,
    executeOfflineOne,
    isOnline
  };
}
