import { initializeApp } from 'firebase/app';
import { connectAuthEmulator, getAuth } from 'firebase/auth';
import {
	connectFirestoreEmulator,
	initializeFirestore,
	persistentLocalCache,
	persistentMultipleTabManager
} from 'firebase/firestore';

// Public web config, read from .env at build time (see .env.example). It only
// identifies your Firebase project. Access is controlled by firestore.rules.
const env = import.meta.env;
/**
 * `pnpm dev:emulators`: sign-in and data go to the Firebase emulators on this
 * computer (`pnpm emulators`), so the whole app runs without a project.
 */
const emulated = env.VITE_FIREBASE_EMULATORS === '1';
const real = {
	apiKey: env.VITE_FIREBASE_API_KEY as string | undefined,
	authDomain: env.VITE_FIREBASE_AUTH_DOMAIN as string | undefined,
	projectId: env.VITE_FIREBASE_PROJECT_ID as string | undefined,
	storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET as string | undefined,
	messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID as string | undefined,
	appId: env.VITE_FIREBASE_APP_ID as string | undefined
};
// A project id that starts with "demo-" never reaches a real project.
const config = emulated
	? { apiKey: 'emulator', projectId: 'demo-drimo', authDomain: 'demo-drimo.firebaseapp.com' }
	: real;

/**
 * Where this copy's source and setup guide are, for a build without sign-in
 * (the public demo). Optional.
 */
export const sourceUrl = (env.VITE_SOURCE_URL as string | undefined) || null;

/** False until .env is filled in: the demo works without it, sign-in doesn't. */
export const configured = Boolean(config.apiKey && config.projectId);

// The placeholders keep the SDK from throwing at start when nothing is set up.
export const app = initializeApp(
	configured ? config : { apiKey: 'not-configured', projectId: 'not-configured' }
);
export const auth = getAuth(app);
// Persistent cache: logging works offline and syncs when the connection returns.
export const db = initializeFirestore(app, {
	localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }),
	ignoreUndefinedProperties: true
});

if (emulated) {
	connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
	connectFirestoreEmulator(db, '127.0.0.1', 8080);
}
