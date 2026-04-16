// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyA_lU01cG0UOLFLCHKynbGxRcv8se62Dvg",
  authDomain: "blogging-445fa.firebaseapp.com",
  projectId: "blogging-445fa",
  storageBucket: "blogging-445fa.firebasestorage.app",
  messagingSenderId: "93869121003",
  appId: "1:93869121003:web:61db2e1dd2c742a991cdae",
  measurementId: "G-FLM7C19SWR"
};

// Initialize Firebase
firebase.initializeApp(firebaseConfig);

// Initialize Firebase services
const auth = firebase.auth();
const db = firebase.firestore();
// Initialize storage only if available
let storage = null;
try {
    if (firebase.storage) {
        storage = firebase.storage();
    }
} catch (error) {
    console.log('Firebase Storage not available');
}

// Auth state observer
auth.onAuthStateChanged((user) => {
    if (user) {
        // User is signed in
        console.log('User signed in:', user.uid);
    } else {
        // User is signed out
        console.log('User signed out');
    }
});

// Utility functions
function showError(elementId, message) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.textContent = message;
        errorElement.classList.remove('d-none');
    }
}

function hideError(elementId) {
    const errorElement = document.getElementById(elementId);
    if (errorElement) {
        errorElement.classList.add('d-none');
    }
}

function showSuccess(elementId, message) {
    const successElement = document.getElementById(elementId);
    if (successElement) {
        successElement.textContent = message;
        successElement.classList.remove('d-none');
    }
}

function hideSuccess(elementId) {
    const successElement = document.getElementById(elementId);
    if (successElement) {
        successElement.classList.add('d-none');
    }
}

function formatDate(timestamp) {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    return date.toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
    });
}

function getGreeting() {
    const hour = new Date().getHours();
    if (hour < 12) return 'Good Morning';
    if (hour < 17) return 'Good Afternoon';
    if (hour < 21) return 'Good Evening';
    return 'Good Night';
}

// Check if user is authenticated and redirect accordingly
function requireAuth() {
    auth.onAuthStateChanged((user) => {
        if (!user) {
            window.location.href = 'login.html';
        }
    });
}

function redirectIfAuthenticated() {
    auth.onAuthStateChanged((user) => {
        if (user) {
            window.location.href = 'dashboard.html';
        }
    });
}