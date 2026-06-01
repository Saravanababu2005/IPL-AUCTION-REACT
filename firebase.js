import { initializeApp } from "firebase/app";
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signInWithRedirect,
  getRedirectResult,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updateProfile,
  signOut,
  onAuthStateChanged,
  sendPasswordResetEmail,
} from "firebase/auth";

const firebaseConfig = {
  apiKey:            "AIzaSyAzUWt5B0GJandwOISlzisjYzQZxFuWnLM",
  authDomain:        "auction-a9ee9.firebaseapp.com",
  projectId:         "auction-a9ee9",
  storageBucket:     "auction-a9ee9.firebasestorage.app",
  messagingSenderId: "894400997338",
  appId:             "1:894400997338:web:9bd56945835000493ac2e3",
};

const app      = initializeApp(firebaseConfig);
export const auth     = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

/* ── Auth helpers ── */

export async function loginWithGoogle() {
  // Use popup on localhost (works fine), redirect on network IP (HTTP blocks popup)
  const isLocalhost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
  if (isLocalhost) {
    const result = await signInWithPopup(auth, googleProvider);
    return result.user;
  } else {
    // Redirect flow — result handled by onAuthStateChanged after redirect
    await signInWithRedirect(auth, googleProvider);
    return null; // page will redirect, result comes back via onAuthStateChanged
  }
}

export async function loginWithEmail(email, password) {
  const result = await signInWithEmailAndPassword(auth, email, password);
  return result.user;
}

export async function registerWithEmail(email, password, username) {
  const result = await createUserWithEmailAndPassword(auth, email, password);
  await updateProfile(result.user, { displayName: username });
  return result.user;
}

export async function logout() {
  await signOut(auth);
}

export async function resetPassword(email) {
  await sendPasswordResetEmail(auth, email);
}

export function onAuthChange(callback) {
  return onAuthStateChanged(auth, callback);
}
