// Firebase configuration and initialization
// This file uses the Firebase CDN loaded in chat.html

const firebaseConfig = {
  apiKey: "AIzaSyDOgc_-b9NMk7FBFHki8EgB7ehHGQagjN8",
  authDomain: "restime-eddfe.firebaseapp.com",
  projectId: "restime-eddfe",
  storageBucket: "restime-eddfe.firebasestorage.app",
  messagingSenderId: "731478602093",
  appId: "1:731478602093:web:5a72eac89da22de7272a64",
  measurementId: "G-3G7V3TPM1P"
};

// Initialize Firebase (using global firebase object from CDN)
let app = null;
let db = null;

try {
  app = firebase.initializeApp(firebaseConfig);
  db = firebase.firestore();
  console.log("✅ Firebase initialized successfully");
} catch (error) {
  console.error("❌ Firebase initialization error:", error);
}
