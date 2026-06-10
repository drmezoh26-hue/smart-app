import { createMiddleware, createServerFn, createServerOnlyFn } from '@tanstack/react-start';
import { getRequest, getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server';

import { auth } from '.';

/**
 * This server function is meant to be called via authQueryOptions() in queries.ts,
 * which is used in the _auth layout route to protect all child routes under it (e.g. _auth/app/*)
 *
 * For securing server functions or API routes,
 * consider using authMiddleware from middleware.ts instead.
 */
export const $getUser = createServerFn({ method: 'GET' }).handler(async () => {
  const user = await _getUser();
  return user;
});

type GetUserServerQuery = {
  disableCookieCache?: boolean | undefined;
  disableRefresh?: boolean | undefined;
};

/**
 * Server-only util, meant to be used by the $getUser server function and auth middleware so logic can be shared with optional query params.
 *
 * For server app logic, consider using authMiddleware instead.
 */
export const _getUser = createServerOnlyFn(async (query?: GetUserServerQuery) => {
  const session = await auth.api.getSession({
    headers: getRequest().headers,
    query,
    returnHeaders: true
  });

  // Forward any Set-Cookie headers to the client, e.g. for session/cache refresh
  const cookies = session.headers?.getSetCookie();
  if (cookies?.length) {
    setResponseHeader('Set-Cookie', cookies);
  }

  return session.response?.user ?? null;
});

export const getSession = createServerFn({ method: 'GET' }).handler(async () => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });

  return session;
});

export const ensureSession = createServerFn({ method: 'GET' }).handler(async () => {
  const headers = getRequestHeaders();
  const session = await auth.api.getSession({ headers });

  if (!session) {
    throw new Error('Unauthorized');
  }

  return session;
});

export const authMiddleware = createMiddleware().server(async ({ next, request }) => {
  const session = await auth.api.getSession({
    headers: request.headers
  });
  return next({
    context: { session }
  });
});

export const getUser = createServerFn({ method: 'GET' })
  .middleware([authMiddleware])
  .handler(async ({ context }) => {
    return context.session;
  });

export const getServerSession = createServerFn({ method: 'GET' }).handler(async () => {
  const headers = getRequestHeaders();
  const serverSession = await auth.api.getSession({ headers });
  if (!serverSession) {
    return null;
  }

  return {
    session: serverSession,
    user: serverSession.user
  };
});
