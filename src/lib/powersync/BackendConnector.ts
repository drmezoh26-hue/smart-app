import { type AbstractPowerSyncDatabase, type PowerSyncBackendConnector, UpdateType } from '@powersync/web';

// Define your API endpoints
const API_BASE = import.meta.env.VITE_API_URL || 'http://localhost:3000';

export class BackendConnector implements PowerSyncBackendConnector {
  private readonly powersyncUrl = import.meta.env.VITE_POWERSYNC_URL;
  private readonly powersyncToken = import.meta.env.VITE_POWERSYNC_TOKEN;

  async fetchCredentials() {
    if (!this.powersyncUrl || !this.powersyncToken) {
      console.warn('PowerSync credentials not configured');
      return null;
    }

    return {
      endpoint: this.powersyncUrl,
      token: this.powersyncToken
    };
  }

  async uploadData(database: AbstractPowerSyncDatabase): Promise<void> {
    const transaction = await database.getNextCrudTransaction();

    if (!transaction) {
      return;
    }

    try {
      for (const op of transaction.crud) {
        const record = { ...op.opData, id: op.id };

        // Convert table name to API endpoint
        const endpoint = `${API_BASE}/api/sync/${op.table}`;

        switch (op.op) {
          case UpdateType.PUT: {
            // Create or update record remotely
            const putResponse = await fetch(endpoint, {
              method: 'PUT',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.powersyncToken}`
              },
              body: JSON.stringify(record)
            });

            if (!putResponse.ok) {
              throw new Error(`Failed to PUT ${op.table}/${op.id}: ${putResponse.statusText}`);
            }

            console.info(`Successfully synced PUT ${op.table}/${op.id}`);
            break;
          }

          case UpdateType.PATCH: {
            // Partial update
            const patchResponse = await fetch(`${endpoint}/${op.id}`, {
              method: 'PATCH',
              headers: {
                'Content-Type': 'application/json',
                Authorization: `Bearer ${this.powersyncToken}`
              },
              body: JSON.stringify(record)
            });

            if (!patchResponse.ok) {
              throw new Error(`Failed to PATCH ${op.table}/${op.id}: ${patchResponse.statusText}`);
            }

            console.info(`Successfully synced PATCH ${op.table}/${op.id}`);
            break;
          }

          case UpdateType.DELETE: {
            // Delete record remotely
            const deleteResponse = await fetch(`${endpoint}/${op.id}`, {
              method: 'DELETE',
              headers: {
                Authorization: `Bearer ${this.powersyncToken}`
              }
            });

            if (!deleteResponse.ok) {
              throw new Error(`Failed to DELETE ${op.table}/${op.id}: ${deleteResponse.statusText}`);
            }

            console.info(`Successfully synced DELETE ${op.table}/${op.id}`);
            break;
          }
        }
      }

      await transaction.complete();
    } catch (error) {
      console.error('PowerSync uploadData failed:', error);
      // Don't throw here - we want to retry later
      // throw error;
    }
  }
}
