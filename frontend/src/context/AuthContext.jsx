import React, { createContext, useContext, useState, useEffect } from 'react';

import { authAPI } from '../services/api';
import { signInWithEmailAndPassword, createUserWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { firebaseAuth, firestore } from '../config/firebase';

const AuthContext = createContext(null);

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    checkAuth();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const checkAuth = async () => {
    try {
      const token = localStorage.getItem('authToken');
      const storedUser = localStorage.getItem('user');

      if (token && storedUser) {
        setUser(JSON.parse(storedUser));
        // Optionally verify token with backend
        try {
          const response = await authAPI.getProfile();
          setUser(response.data.data);
          localStorage.setItem('user', JSON.stringify(response.data.data));
        } catch (err) {
          // Token invalid, clear storage
          logout();
        }
      }
    } catch (err) {
      console.error('Auth check error:', err);
    } finally {
      setLoading(false);
    }
  };

  const login = async (email, password) => {
    try {
      setError(null);
      // Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const firebaseUser = userCredential.user;

      // Optionally fetch extra user info from Firestore (patients collection)
      let extra = {};
      try {
        const docRef = doc(firestore, 'patients', firebaseUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          extra = docSnap.data();
        }
      } catch (e) {}

      const userObj = {
        uid: firebaseUser.uid,
        email: firebaseUser.email,
        name: firebaseUser.displayName || extra.name || '',
        ...extra,
      };
      setUser(userObj);
      localStorage.setItem('user', JSON.stringify(userObj));
      return { success: true };
    } catch (err) {
      let message = 'Login failed';
      if (err.code === 'auth/user-not-found') {
        message = 'User not found';
      } else if (err.code === 'auth/wrong-password') {
        message = 'Incorrect password';
      } else if (err.message) {
        message = err.message;
      }
      setError(message);
      return { success: false, error: message };
    }
  };

  const register = async (userData) => {
    try {
      setError(null);
      // userData: { name, email, password, ... }
      const { name, email, password, ...rest } = userData;
      const userCredential = await createUserWithEmailAndPassword(firebaseAuth, email, password);
      const firebaseUser = userCredential.user;

      // Optionally update displayName
      if (name) {
        await updateProfile(firebaseUser, { displayName: name });
      }

      // Optionally store extra user info in Firestore (patients collection)
      await setDoc(doc(firestore, 'patients', firebaseUser.uid), {
        name,
        email,
        ...rest,
        createdAt: new Date().toISOString(),
      });

      // Set user in context
      setUser({
        uid: firebaseUser.uid,
        name,
        email,
        ...rest,
      });

      // Optionally store in localStorage
      localStorage.setItem('user', JSON.stringify({
        uid: firebaseUser.uid,
        name,
        email,
        ...rest,
      }));

      return { success: true };
    } catch (err) {
      let message = 'Registration failed';
      if (err.code === 'auth/email-already-in-use') {
        message = 'Email already in use';
      } else if (err.code === 'auth/weak-password') {
        message = 'Password is too weak';
      } else if (err.message) {
        message = err.message;
      }
      setError(message);
      return { success: false, error: message };
    }
  };

  const doctorLogin = async (email, password) => {
    try {
      setError(null);
      console.log('Attempting doctor login with:', { email });
      
      // Step 1: Sign in with Firebase Auth
      const userCredential = await signInWithEmailAndPassword(firebaseAuth, email, password);
      const uid = userCredential.user.uid;
      
      // Step 2: Check if doctor is approved
      const approvedDocRef = doc(firestore, 'approved_doctors', uid);
      const approvedDocSnap = await getDoc(approvedDocRef);
      
      if (!approvedDocSnap.exists()) {
        // Check if pending
        const pendingDocRef = doc(firestore, 'pending_doctors', uid);
        const pendingDocSnap = await getDoc(pendingDocRef);
        
        if (pendingDocSnap.exists()) {
          await firebaseAuth.signOut();
          return { success: false, error: 'Your account is pending approval. Please wait for admin verification.' };
        }
        
        await firebaseAuth.signOut();
        return { success: false, error: 'Doctor account not found or rejected.' };
      }
      
      // Step 3: Get doctor data and create user session
      const doctorData = approvedDocSnap.data();
      const user = {
        id: uid,
        uid: uid,
        email: doctorData.email,
        name: doctorData.name,
        role: 'doctor',
        specialization: doctorData.specialization,
        hospital: doctorData.hospital,
        phone: doctorData.phone,
        experience: doctorData.experience,
        status: 'approved'
      };

      localStorage.setItem('authToken', uid); // Use uid as token for Firebase
      localStorage.setItem('user', JSON.stringify(user));
      setUser(user);

      return { success: true };
    } catch (err) {
      console.error('Doctor login error:', err);
      let message = 'Invalid email or password';
      
      if (err.code === 'auth/user-not-found') {
        message = 'No account found with this email';
      } else if (err.code === 'auth/wrong-password') {
        message = 'Incorrect password';
      } else if (err.code === 'auth/invalid-email') {
        message = 'Invalid email format';
      } else if (err.code === 'auth/too-many-requests') {
        message = 'Too many failed attempts. Please try again later.';
      }
      
      setError(message);
      return { success: false, error: message };
    }
  };

  const logout = async () => {
    try {
      await firebaseAuth.signOut();
    } catch (err) {
      console.error('Firebase signout error:', err);
    }
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
    setUser(null);
  };

  const value = {
    user,
    loading,
    error,
    login,
    register,
    doctorLogin,
    logout,
    isAuthenticated: !!user,
    isDoctor: user?.role === 'doctor',
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

