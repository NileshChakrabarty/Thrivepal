'use client';
// Better Auth on the browser: sign up, sign in, sign out, session, delete account.
import { createAuthClient } from 'better-auth/react';

export const authClient = createAuthClient();
export const { useSession, signIn, signUp, signOut } = authClient;
