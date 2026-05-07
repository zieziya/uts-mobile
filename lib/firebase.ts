// Import Firebase
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Firebase config
const firebaseConfig = {
  apiKey: "AIzaSyB_7w59bnCH7A6E4gDGaVKsOUTGRI1dGoo",
  authDomain: "ziya1-903dc.firebaseapp.com",
  projectId: "ziya1-903dc",
  storageBucket: "ziya1-903dc.firebasestorage.app",
  messagingSenderId: "530788003589",
  appId: "1:530788003589:web:1e81320e99d4f0a9ba916c",
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

export const auth = getAuth(app);
export const db = getFirestore(app);
export default app;