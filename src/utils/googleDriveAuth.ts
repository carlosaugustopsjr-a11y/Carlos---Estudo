import { getApp, getApps, initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';

export const AUTHORIZED_USER_EMAIL = 'carlosaugustopsjr@gmail.com';
export const AUTHORIZED_DRIVE_FOLDER_ID = '1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI';
export const AUTHORIZED_DRIVE_FOLDER_URL =
  'https://drive.google.com/drive/folders/1OuZHlc8TJZDfvOKoo6CecmzR6IIkbEKI';

// Minimum scopes:
// - drive.readonly: read authorized study folder and original PDFs without altering them
// - drive.file: create and manage ONLY app-owned cache & sync files in Google Drive
export const SCOPES = [
  'https://www.googleapis.com/auth/drive.readonly',
  'https://www.googleapis.com/auth/drive.file',
] as const;

export function isAuthorizedPersonalAccount(email?: string | null): boolean {
  if (!email) return false;
  return email.trim().toLowerCase() === AUTHORIZED_USER_EMAIL.toLowerCase();
}

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
const auth = getAuth(app);

const provider = new GoogleAuthProvider();
for (const scope of SCOPES) {
  provider.addScope(scope);
}
// Use login_hint + include_granted_scopes (never force prompt: 'select_account' or 'consent') so all Drive permissions stay active seamlessly
provider.setCustomParameters({
  login_hint: AUTHORIZED_USER_EMAIL,
  include_granted_scopes: 'true',
});

// Strict in-memory token storage (never persisted in localStorage or sessionStorage)
let isSigningIn = false;
let cachedAccessToken: string | null = null;
let tokenExpiresAt = 0;
let silentRefreshTimer: number | null = null;
let gsiScriptPromise: Promise<boolean> | null = null;
let silentRefreshInFlight: Promise<string | null> | null = null;
let onTokenRefreshedCallback: ((user: DriveAuthUser, accessToken: string) => void) | null = null;

interface GisTokenResponse {
  access_token?: string;
  expires_in?: number;
  error?: string;
  error_description?: string;
}

interface GisTokenClient {
  requestAccessToken: (overrideConfig?: { prompt?: string; hint?: string }) => void;
}

interface GoogleIdentityNamespace {
  accounts?: {
    oauth2?: {
      initTokenClient: (config: {
        client_id: string;
        scope: string;
        hint?: string;
        prompt?: string;
        include_granted_scopes?: boolean;
        callback: (response: GisTokenResponse) => void;
        error_callback?: (err: { type?: string; message?: string }) => void;
      }) => GisTokenClient;
    };
  };
}

export interface DriveAuthUser {
  uid: string;
  email: string | null;
  displayName: string | null;
  photoURL: string | null;
}

function mapUser(user: User): DriveAuthUser {
  return {
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
  };
}

function clearRefreshTimer(): void {
  if (silentRefreshTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(silentRefreshTimer);
    silentRefreshTimer = null;
  }
}

function scheduleProactiveSilentRefresh(expiresInSec = 3600): void {
  clearRefreshTimer();
  if (typeof window === 'undefined') return;
  // Refresh 5 minutes before token expires so Google Drive stays continuously synced
  const delayMs = Math.max(60_000, (expiresInSec - 300) * 1000);
  silentRefreshTimer = window.setTimeout(() => {
    void trySilentDriveTokenRefresh();
  }, delayMs);
}

function setInMemoryToken(token: string, expiresInSec = 3500): void {
  cachedAccessToken = token;
  tokenExpiresAt = Date.now() + expiresInSec * 1000;
  scheduleProactiveSilentRefresh(expiresInSec);
}

function loadGoogleIdentityScript(): Promise<boolean> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.resolve(false);
  }
  const win = window as unknown as { google?: GoogleIdentityNamespace };
  if (win.google?.accounts?.oauth2?.initTokenClient) {
    return Promise.resolve(true);
  }
  if (gsiScriptPromise) return gsiScriptPromise;

  gsiScriptPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(
      'script[src="https://accounts.google.com/gsi/client"]'
    );
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      window.setTimeout(() => {
        const ready = Boolean(
          (window as unknown as { google?: GoogleIdentityNamespace }).google?.accounts?.oauth2
            ?.initTokenClient
        );
        resolve(ready);
      }, 3000);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://accounts.google.com/gsi/client';
    script.async = true;
    script.defer = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.head.appendChild(script);
  });

  return gsiScriptPromise;
}

/**
 * Attempts to silently obtain/renew a Google Drive OAuth access token in memory
 * using Google Identity Services with prompt: '' (zero popup when already authorized).
 */
export async function trySilentDriveTokenRefresh(): Promise<string | null> {
  if (cachedAccessToken && tokenExpiresAt > 0 && Date.now() < tokenExpiresAt - 180_000) {
    return cachedAccessToken;
  }
  if (silentRefreshInFlight) {
    return silentRefreshInFlight;
  }

  const clientId = (firebaseConfig as { oAuthClientId?: string }).oAuthClientId;
  if (!clientId || typeof window === 'undefined') return null;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null;

  const currentUser = auth.currentUser;
  if (!currentUser || !isAuthorizedPersonalAccount(currentUser.email)) {
    return null;
  }

  silentRefreshInFlight = (async () => {
    const loaded = await loadGoogleIdentityScript();
    if (!loaded) return null;

    const oauth2 = (window as unknown as { google?: GoogleIdentityNamespace }).google?.accounts
      ?.oauth2;
    if (!oauth2?.initTokenClient) return null;

    return new Promise<string | null>((resolve) => {
      let settled = false;
      const finish = (token: string | null) => {
        if (settled) return;
        settled = true;
        resolve(token);
      };

      const timeout = window.setTimeout(() => finish(null), 6500);

      try {
        const tokenClient = oauth2.initTokenClient({
          client_id: clientId,
          scope: SCOPES.join(' '),
          hint: AUTHORIZED_USER_EMAIL,
          prompt: '',
          callback: (resp: GisTokenResponse) => {
            window.clearTimeout(timeout);
            if (resp.access_token && !resp.error) {
              setInMemoryToken(resp.access_token, Number(resp.expires_in) || 3500);
              if (auth.currentUser && isAuthorizedPersonalAccount(auth.currentUser.email)) {
                onTokenRefreshedCallback?.(mapUser(auth.currentUser), resp.access_token);
              }
              finish(resp.access_token);
            } else {
              finish(null);
            }
          },
          error_callback: () => {
            window.clearTimeout(timeout);
            finish(null);
          },
        });

        tokenClient.requestAccessToken({ prompt: '', hint: AUTHORIZED_USER_EMAIL });
      } catch {
        window.clearTimeout(timeout);
        finish(null);
      }
    });
  })().finally(() => {
    silentRefreshInFlight = null;
  });

  return silentRefreshInFlight;
}

export function initDriveAuth(
  onAuthSuccess?: (user: DriveAuthUser, accessToken: string) => void,
  onAuthDisconnected?: (rememberedEmail?: string | null, unauthorizedEmail?: string | null) => void,
  onSessionAuthenticated?: (user: DriveAuthUser) => void
): () => void {
  onTokenRefreshedCallback = onAuthSuccess ?? null;

  const maybeSilentRenewOnReturn = () => {
    if (isSigningIn) return;
    if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
    if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
    const currentUser = auth.currentUser;
    if (!currentUser || !isAuthorizedPersonalAccount(currentUser.email)) return;
    if (!cachedAccessToken || Date.now() >= tokenExpiresAt - 300_000) {
      void trySilentDriveTokenRefresh();
    }
  };

  if (typeof window !== 'undefined' && typeof document !== 'undefined') {
    document.addEventListener('visibilitychange', maybeSilentRenewOnReturn);
    window.addEventListener('online', maybeSilentRenewOnReturn);
  }

  const unsubscribeAuth = onAuthStateChanged(auth, (user: User | null) => {
    if (user) {
      if (!isAuthorizedPersonalAccount(user.email)) {
        const rejectedEmail = user.email ?? 'conta não autorizada';
        cachedAccessToken = null;
        tokenExpiresAt = 0;
        clearRefreshTimer();
        void auth.signOut();
        onAuthDisconnected?.(null, rejectedEmail);
        return;
      }

      const mapped = mapUser(user);
      // Immediately unlock the persisted authorized session — never trap returning user on a login screen
      onSessionAuthenticated?.(mapped);

      if (cachedAccessToken && Date.now() < tokenExpiresAt - 30_000) {
        onAuthSuccess?.(mapped, cachedAccessToken);
      } else if (!isSigningIn) {
        // Silently renew Drive token in the background (no popup, no consent prompt)
        void trySilentDriveTokenRefresh();
      }
    } else {
      cachedAccessToken = null;
      tokenExpiresAt = 0;
      clearRefreshTimer();
      onAuthDisconnected?.(null, null);
      if (!isSigningIn && typeof navigator !== 'undefined' && navigator.onLine !== false) {
        void trySilentDriveTokenRefresh();
      }
    }
  });

  return () => {
    unsubscribeAuth();
    if (typeof window !== 'undefined' && typeof document !== 'undefined') {
      document.removeEventListener('visibilitychange', maybeSilentRenewOnReturn);
      window.removeEventListener('online', maybeSilentRenewOnReturn);
    }
  };
}

export async function connectGoogleDrive(): Promise<{
  user: DriveAuthUser;
  accessToken: string;
}> {
  try {
    isSigningIn = true;

    // If the authorized user is already signed into Firebase, try silent GIS renewal first (zero popup!)
    if (auth.currentUser && isAuthorizedPersonalAccount(auth.currentUser.email)) {
      const silentToken = await trySilentDriveTokenRefresh();
      if (silentToken) {
        return {
          user: mapUser(auth.currentUser),
          accessToken: silentToken,
        };
      }
    }

    let result;
    try {
      result = await signInWithPopup(auth, provider);
    } catch (popupErr) {
      const code = (popupErr as { code?: string })?.code ?? '';
      const rawMsg = popupErr instanceof Error ? popupErr.message : String(popupErr);
      if (code === 'auth/unauthorized-domain' || rawMsg.includes('auth/unauthorized-domain')) {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'este domínio';
        throw new Error(
          `Para sincronizar o Google Drive neste link, adicione o domínio "${host}" em Firebase Console → Authentication → Settings → Authorized domains.`
        );
      }
      throw popupErr;
    }

    if (!isAuthorizedPersonalAccount(result.user.email)) {
      cachedAccessToken = null;
      tokenExpiresAt = 0;
      clearRefreshTimer();
      await auth.signOut();
      throw new Error(
        `Acesso restrito exclusivamente à conta pessoal autorizada (${AUTHORIZED_USER_EMAIL}). A conta selecionada (${result.user.email ?? 'desconhecida'}) não tem permissão.`
      );
    }

    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error(
        'Não foi possível obter a autorização de acesso ao Google Drive. Tente novamente e conceda as permissões solicitadas.'
      );
    }
    setInMemoryToken(credential.accessToken, 3500);
    return {
      user: mapUser(result.user),
      accessToken: credential.accessToken,
    };
  } finally {
    isSigningIn = false;
  }
}

export function getDriveAccessToken(): string | null {
  if (cachedAccessToken && tokenExpiresAt > 0 && Date.now() >= tokenExpiresAt) {
    cachedAccessToken = null;
  }
  return cachedAccessToken;
}

export function clearCachedDriveToken(): void {
  cachedAccessToken = null;
  tokenExpiresAt = 0;
  clearRefreshTimer();
}

export async function getFirebaseIdToken(): Promise<string | null> {
  const user = auth.currentUser;
  if (!user || !isAuthorizedPersonalAccount(user.email)) {
    return null;
  }
  try {
    return await user.getIdToken();
  } catch {
    return null;
  }
}

export async function disconnectGoogleDrive(): Promise<void> {
  cachedAccessToken = null;
  tokenExpiresAt = 0;
  clearRefreshTimer();
  await auth.signOut();
}
