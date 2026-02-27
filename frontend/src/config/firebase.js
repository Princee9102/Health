/**
 * Firebase Configuration for Doctor Verification System
 * 
 * This file initializes Firebase services for React app.
 * Replace the firebaseConfig object with your Firebase project credentials.
 */

import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from 'firebase/storage';

// Your Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB0PhUw-_HmUZ30sWf1ap2zsJQq8fhGkv0",
  authDomain: "doctor-verification-system.firebaseapp.com",
  projectId: "doctor-verification-system",
  storageBucket: "doctor-verification-system.firebasestorage.app",
  messagingSenderId: "165685009442",
  appId: "1:165685009442:web:abdf0c05756ab0f14dfe7b",
  measurementId: "G-YZH05RNWYD"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firebase services
export const firebaseAuth = getAuth(app);
export const firestore = getFirestore(app);
export const storage = getStorage(app);

// Admin email for verification (use Firebase Custom Claims in production)
export const ADMIN_EMAIL = "admin@healthclinic.com";

export default app;
