import { wrapFetchWithSentry } from '@sentry/tanstackstart-react';
import { createServerEntry, default as handler } from '@tanstack/react-start/server-entry';

export default createServerEntry(
  wrapFetchWithSentry({
    fetch(request: Request) {
      return handler.fetch(request);
    }
  })
);
