import { createServerFn, createServerOnlyFn } from '@tanstack/react-start';
import { getRequestHeaders, setResponseHeader } from '@tanstack/react-start/server';
import { APIError, betterAuth, generateId } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { admin, customSession } from 'better-auth/plugins';
import { tanstackStartCookies } from 'better-auth/tanstack-start';

import db from '@/lib/db';

import { ac, roles } from './roles';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const config = createServerOnlyFn(() =>
  betterAuth({
    database: prismaAdapter(db, {
      provider: 'postgresql'
    }),
    emailAndPassword: {
      autoSignIn: false,
      enabled: true,
      requireEmailVerification: false
    },
    experimental: { joins: true },
    session: {
      expiresIn: 60 * 60 * 24 * 7,
      updateAge: 60 * 60 * 24,
      storeSessionInDatabase: true,
      cookieCache: {
        enabled: true,
        maxAge: 5 * 60
      }
    },
    account: {
      encryptOAuthTokens: true,
      accountLinking: {
        enabled: true
      }
    },
    plugins: [
      admin({
        ac,
        roles,
        adminRoles: ['ADMIN'] // only "ADMIN" gets full admin access
      }),
      customSession(async ({ user, session }) => {
        const dbUser = await db.user.findUnique({
          where: { id: user.id },
          select: {
            role: true
          }
        });

        return {
          ...session,
          user: {
            ...user,
            role: dbUser?.role ?? 'PATIENT'
          }
        };
      }),
      tanstackStartCookies()
    ],

    advanced: {
      database: {
        generateId: () => generateId(),
        defaultFindManyLimit: 100
      },
      useSecureCookies: false,
      cookiePrefix: 'auth',
      crossSubDomainCookies: {
        enabled: true,
        domain: 'localhost'
      }
    },
    logger: {
      level: process.env.NODE_ENV === 'production' ? 'error' : 'info',
      disabled: false
    },
    user: {
      additionalFields: {
        // role: {
        //   type: ["admin", "doctor", "staff", "patient"],
        //   required: false,
        //   defaultValue: "DOCTOR",
        //   input: false,
        // },
        clinicId: {
          type: 'string',
          required: false,
          input: false
        },
        phone: {
          type: 'string',
          required: false,
          input: true
        },
        address: {
          type: 'string',
          required: false,
          input: true
        },
        isAdmin: {
          type: 'boolean',
          required: false,
          defaultValue: false,
          input: false
        }
      },
      deleteUser: {
        enabled: true,
        beforeDelete: async user => {
          const fullUser = await db.user.findUnique({
            where: { id: user.id },
            select: { role: true }
          });

          if (fullUser?.role?.toLowerCase() === 'admin') {
            throw new APIError('BAD_REQUEST', {
              message: "Admin accounts can't be deleted"
            });
          }
        }
      },
      changeEmail: {
        enabled: true
      }
    },
    rateLimit: {
      enabled: true,
      window: 60,
      max: 100,
      storage: 'database',
      modelName: 'rateLimit',
      customRules: {
        '/get-session': {
          window: 60,
          max: 60
        },
        '/login/email': {
          window: 300,
          max: 5
        },
        '/sign-up/email': {
          window: 300,
          max: 5
        },
        '/forget-password': {
          window: 300,
          max: 3
        },
        '/reset-password': {
          window: 300,
          max: 5
        }
      }
    },
    databaseHooks: {
      user: {
        create: {
          before: async user => {
            const email = user.email?.trim().toLowerCase();
            if (!(email && EMAIL_REGEX.test(email))) {
              throw new APIError('BAD_REQUEST', {
                message: 'Invalid email format'
              });
            }
            return {
              data: {
                ...user,
                email,
                name: user.name?.trim() || 'Unnamed User',
                role: (user.role as string)?.toUpperCase() || 'PATIENT',
                isAdmin: (user.role as string)?.toUpperCase() === 'ADMIN'
              }
            };
          }
        }
      }
    }
  })
);

export const auth = config();

export type Session = typeof auth.$Infer.Session;
export type User = Session['user'] & { role: string };
export type Role = keyof typeof roles;
export type AuthSession = typeof auth.$Infer.Session;

type GetSessionServerQuery = {
  disableCookieCache?: boolean;
  disableRefresh?: boolean;
};

export const getSession = createServerFn({ method: 'GET' }).handler(
  async ({ data: opts }: { data?: { query?: GetSessionServerQuery } }) => {
    const headers = getRequestHeaders();

    const result = await auth.api.getSession({
      headers,
      query: opts?.query,
      returnHeaders: true
    });

    // Forward Set-Cookie headers to the client
    const cookies = result.headers.getSetCookie();
    if (cookies?.length) {
      // Set each cookie individually
      for (const cookie of cookies) {
        setResponseHeader('Set-Cookie', cookie);
      }
    }

    return result.response ?? null;
  }
);
