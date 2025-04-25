# Laundryheap Meeting Room Booking System

A web application for internal meeting room booking at Laundryheap offices. This system allows employees to book meeting rooms, view available time slots, and manage their bookings.

## Features

- **Authentication**: Google Sign-in with `@laundryheap.com` email domain restriction
- **Room Booking**: Book available meeting rooms with time slot selection
- **Booking Management**: View and cancel your upcoming bookings
- **Real-time Availability**: See which time slots are already booked
- **Responsive Design**: Works on desktop and mobile devices

## Technology Stack

- **Frontend**: React.js (Vite)
- **Backend**: Firebase (Authentication, Firestore)
- **Deployment**: Firebase Hosting

## Getting Started

### Prerequisites

- Node.js (v14.0.0 or higher)
- npm (v6.0.0 or higher)
- A Firebase project

### Installation

1. Clone the repository
```
git clone https://github.com/laundryheap/meeting-rooms.git
cd meeting-rooms
```

2. Install dependencies
```
npm install
```

3. Configure Firebase
   - Create a Firebase project at [https://console.firebase.google.com/](https://console.firebase.google.com/)
   - Enable Authentication with Google provider
   - Create a Firestore database
   - Update the Firebase configuration in `src/services/firebase.js`

### Firebase Configuration:

1. Create a new Firebase project in the [Firebase Console](https://console.firebase.google.com/)
2. Enable Authentication (Email/Password) in the Authentication section
3. Create a Firestore Database in the Firestore section
4. Set up your Firebase configuration in the application

### Firebase Environment Variables:

1. Create a `.env` file in the root directory using the provided `.env.sample` template
2. Fill in your Firebase project details:
   ```
   VITE_FIREBASE_API_KEY=your-api-key
   VITE_FIREBASE_AUTH_DOMAIN=your-auth-domain
   VITE_FIREBASE_PROJECT_ID=your-project-id
   VITE_FIREBASE_STORAGE_BUCKET=your-storage-bucket
   VITE_FIREBASE_MESSAGING_SENDER_ID=your-messaging-sender-id
   VITE_FIREBASE_APP_ID=your-app-id
   ```
3. You can find these values in your Firebase project settings

4. Run the development server
```
npm run dev
```

5. Build for production
```
npm run build
```

## Project Structure

```
laundryheap-meeting-rooms/
├── public/
├── src/
│   ├── assets/
│   │   ├── BookingItem.js
│   │   ├── Header.js
│   │   ├── ProtectedRoute.js
│   │   ├── RoomCard.js
│   │   └── TimeSlots.js
│   ├── context/
│   │   └── AuthContext.js
│   ├── pages/
│   │   ├── Home.js
│   │   ├── Login.js
│   │   └── MyBookings.js
│   ├── services/
│   │   └── firebase.js
│   ├── App.css
│   ├── App.js
│   ├── index.css
│   └── main.js
├── .gitignore
├── index.html
├── package.json
└── README.md
```

## Deployment

1. Install Firebase CLI
```
npm install -g firebase-tools
```

2. Login to Firebase
```
firebase login
```

3. Initialize Firebase in your project
```
firebase init
```

4. Deploy to Firebase Hosting
```
firebase deploy
```

## Future Enhancements

- Email notifications for bookings
- Recurring booking option
- Room availability calendar view
- Admin panel for managing rooms

## License

This project is proprietary and for internal Laundryheap use only. 




* Features to be added *

# Need to add limit for future bookings

