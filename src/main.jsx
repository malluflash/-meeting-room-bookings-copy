import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App.jsx';
import { initializeAdminUsers } from './services/firebase';
// import initializeRooms from './utils/initializeFirestore';

// Removing this initialization as it's causing permission errors
// The rooms are already initialized in the Firebase console
// initializeRooms().catch(error => {
//   console.error('Failed to initialize Firestore data:', error);
// });

// Initialize admin users
initializeAdminUsers().catch(error => {
  console.error('Failed to initialize admin users:', error);
});

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
); 