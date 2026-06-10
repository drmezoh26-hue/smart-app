import { PowerSyncContext } from '@powersync/react';
import { PowerSyncDatabase, WASQLiteOpenFactory } from '@powersync/web';
import type { ReactNode } from 'react';
import React from 'react';

import { AppSchema } from '#/lib/powersync/AppSchema';
import { BackendConnector } from '#/lib/powersync/BackendConnector';

let dbInstance: PowerSyncDatabase | null = null;

export function getPowerSyncInstance(): PowerSyncDatabase {
  if (!dbInstance) {
    throw new Error('PowerSync not initialized. Make sure PowerSyncProvider is mounted.');
  }
  return dbInstance;
}

async function initializePowerSync() {
  const db = new PowerSyncDatabase({
    database: new WASQLiteOpenFactory({
      dbFilename: 'powersync.db'
    }),
    schema: AppSchema,
    flags: {
      disableSSRWarning: true
    }
  });

  // Initialize the database
  await db.init();

  // Connect to the backend
  await db.connect(new BackendConnector());

  return db;
}

export default function PowerSyncProvider({ children }: { children: ReactNode }) {
  const [db, setDb] = React.useState<PowerSyncDatabase | null>(null);
  const [error, setError] = React.useState<Error | null>(null);

  React.useEffect(() => {
    let mounted = true;

    initializePowerSync()
      .then(database => {
        if (mounted) {
          dbInstance = database;
          setDb(database);
        }
      })
      .catch(err => {
        console.error('Failed to initialize PowerSync:', err);
        if (mounted) {
          setError(err);
        }
      });

    return () => {
      mounted = false;
      if (dbInstance) {
        dbInstance.disconnect?.();
      }
    };
  }, []);

  if (error) {
    return <div>Failed to initialize offline database: {error.message}</div>;
  }

  if (!db) {
    return <div>Initializing offline database...</div>;
  }

  return <PowerSyncContext.Provider value={db}>{children}</PowerSyncContext.Provider>;
}
