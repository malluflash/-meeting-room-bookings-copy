# Firebase Setup Guide for Laundryheap Meeting Rooms

This guide will help you set up Firebase for the Laundryheap Meeting Rooms application.

## Prerequisites

1. A Google account
2. Node.js and npm installed

## Steps to Set Up Firebase

### 1. Create a Firebase Project

1. Go to the [Firebase Console](https://console.firebase.google.com/).
2. Click **Add project** or select an existing project.
3. Enter a project name (e.g., "Laundryheap Meeting Rooms").
4. Choose whether to enable Google Analytics (recommended).
5. Accept the terms and click **Create Project**.

### 2. Register Your Web App

1. In the Firebase project console, click the web icon (`</>`) to add a web app.
2. Register your app with a nickname (e.g., "Laundryheap Meeting Rooms Web").
3. Optionally set up Firebase Hosting (recommended for production deployment).
4. Click **Register app**.
5. You'll be shown your Firebase configuration. Copy this information as you'll need it later.

### 3. Enable Authentication with Google

1. In the Firebase console, go to **Authentication** from the left sidebar.
2. Click **Get Started** or **Sign-in method** tab.
3. Select **Google** from the list of providers.
4. Enable the Google sign-in method and configure it:
   - Add your support email
   - For production, you'll need to add authorized domains
5. Click **Save**.

### 4. Set Up Firestore Database

1. In the Firebase console, go to **Firestore Database** from the left sidebar.
2. Click **Create database**.
3. Start in production mode (recommended) or test mode (for development only).
4. Choose a location for your database (preferably close to most of your users).
5. Click **Enable**.

### 5. Update Firebase Configuration

1. In the Firebase console, go to **Project Settings** (gear icon near the top left).
2. Under the **Your apps** section, find your web app.
3. Copy the Firebase configuration object.
4. Update the `src/services/firebase.js` file in your project with the configuration:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_API_KEY",
  authDomain: "YOUR_PROJECT_ID.firebaseapp.com",
  projectId: "YOUR_PROJECT_ID",
  storageBucket: "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

### A Note on Security Rules

The application already includes Firestore security rules in the `firestore.rules` file. These rules ensure:

1. Only authenticated users with @laundryheap.com email addresses can access the database
2. Users can only create or cancel their own bookings
3. Users can read basic room information

### 6. Deploy Firestore Rules

To deploy the security rules:

```bash
firebase login
firebase deploy --only firestore:rules
```

### 7. Initialize Firebase in Your Project

The application is already configured to initialize Firebase on startup:

1. The Firebase services are set up in `src/services/firebase.js`
2. Authentication context is provided in `src/context/AuthContext.jsx`
3. The room data is initialized automatically when the app starts

### 8. Test Your Integration

1. Start the development server: `npm run dev`
2. Try to log in with a @laundryheap.com Google account
3. Verify that the authentication works
4. Check that you can see the room data and create/cancel bookings

## Troubleshooting

If you encounter issues:

1. Check the browser console for error messages
2. Verify your Firebase configuration matches what's shown in the Firebase console
3. Ensure your Firebase project has the necessary services enabled
4. For authentication issues, verify domain settings in the Firebase Authentication section

## Additional Resources

- [Firebase Documentation](https://firebase.google.com/docs)
- [Firebase Authentication](https://firebase.google.com/docs/auth)
- [Firestore](https://firebase.google.com/docs/firestore)
- [Firebase Hosting](https://firebase.google.com/docs/hosting) 