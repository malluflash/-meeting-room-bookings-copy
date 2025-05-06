import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, signOut } from 'firebase/auth';
import { getFirestore, collection, doc, setDoc, getDoc, getDocs, deleteDoc, query, where, updateDoc } from 'firebase/firestore';


const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET,
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);

// Authentication functions
const googleProvider = new GoogleAuthProvider();

// Set custom parameters for the Google auth provider
googleProvider.setCustomParameters({
  prompt: 'select_account', // Force account selection even if user is already signed in
  hd: 'laundryheap.com'    // Limit sign-in to laundryheap.com accounts
});

const signInWithGoogle = async () => {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    
    // Double-check if the user's email domain is laundryheap.com
    if (!user.email.endsWith('@laundryheap.com')) {
      await signOut(auth);
      throw new Error('Only @laundryheap.com email addresses are allowed');
    }
    
    // Create/update user in Firestore
    await setDoc(doc(db, 'users', user.uid), {
      uid: user.uid,
      name: user.displayName,
      email: user.email,
      photoURL: user.photoURL,
      lastLogin: new Date()
    }, { merge: true });
    
    return user;
  } catch (error) {
    console.error('Error signing in with Google: ', error);
    throw error;
  }
};

const logOut = () => signOut(auth);

// Room booking functions
const getRooms = async () => {
  try {
    const roomsCollection = collection(db, 'rooms');
    const roomsSnapshot = await getDocs(roomsCollection);
    const roomsList = roomsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    return roomsList;
  } catch (error) {
    console.error('Error getting rooms: ', error);
    throw error;
  }
};

const getBookings = async (date) => {
  try {
    // Format date to YYYY-MM-DD string for querying
    const dateStr = date.toISOString().split('T')[0];
    
    const bookingsCollection = collection(db, 'bookings');
    const bookingsQuery = query(bookingsCollection, where('date', '==', dateStr));
    const bookingsSnapshot = await getDocs(bookingsQuery);
    
    const bookingsList = bookingsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Convert Firestore timestamps to JS Dates if needed
    const processedBookings = bookingsList.map(booking => {
      // If createdAt is a Firestore timestamp, convert it
      if (booking.createdAt && typeof booking.createdAt.toDate === 'function') {
        return {
          ...booking,
          createdAt: booking.createdAt.toDate()
        };
      }
      return booking;
    });
    
    return processedBookings;
  } catch (error) {
    console.error('Error getting bookings: ', error);
    throw error;
  }
};

const createBooking = async (bookingData) => {
  try {
    console.log("Creating booking with data:", bookingData);
    
    // Validate required fields
    const requiredFields = ['roomId', 'roomName', 'date', 'startTime', 'endTime', 'userId', 'userName', 'userEmail'];
    const missingFields = requiredFields.filter(field => !bookingData[field]);
    
    if (missingFields.length > 0) {
      console.error("Missing required fields for booking:", missingFields);
      throw new Error(`Missing required fields: ${missingFields.join(', ')}`);
    }
    
    // Check for booking conflicts at the backend level
    const existingBookings = await getBookings(new Date(bookingData.date));
    const hasConflict = checkBookingTimeConflict(existingBookings, bookingData);
    
    if (hasConflict) {
      throw new Error('This time slot is already booked. Please choose another time.');
    }
    
    const bookingsCollection = collection(db, 'bookings');
    const newBookingRef = doc(bookingsCollection);
    
    // Ensure data is properly formatted
    const bookingToSave = {
      ...bookingData,
      id: newBookingRef.id,
      createdAt: new Date(),
      // Ensure these fields are present and correct
      userId: bookingData.userId || '',
      userEmail: bookingData.userEmail || '',
      userName: bookingData.userName || '',
      date: bookingData.date || '',
      startTime: bookingData.startTime || '',
      endTime: bookingData.endTime || '',
      roomId: bookingData.roomId || '',
      roomName: bookingData.roomName || '',
      purpose: bookingData.purpose || ''
    };
    
    console.log("Saving booking to Firestore:", bookingToSave);
    await setDoc(newBookingRef, bookingToSave);
    console.log("Booking created successfully with ID:", newBookingRef.id);
    
    return newBookingRef.id;
  } catch (error) {
    console.error('Error creating booking: ', error);
    throw error;
  }
};

// Helper function to check for booking time conflicts
const checkBookingTimeConflict = (existingBookings, newBooking) => {
  // Filter bookings for the same room and date
  const relevantBookings = existingBookings.filter(booking => 
    booking.roomId === newBooking.roomId && booking.date === newBooking.date
  );
  
  if (relevantBookings.length === 0) return false;
  
  // Parse new booking times
  const newStartHour = parseInt(newBooking.startTime.split(':')[0]);
  const newStartMinute = parseInt(newBooking.startTime.split(':')[1]) || 0;
  const newEndHour = parseInt(newBooking.endTime.split(':')[0]);
  const newEndMinute = parseInt(newBooking.endTime.split(':')[1]) || 0;
  
  const newStart = newStartHour + (newStartMinute / 60);
  const newEnd = newEndHour + (newEndMinute / 60);
  
  // Check if any existing booking overlaps with the new booking
  return relevantBookings.some(booking => {
    const bookStartHour = parseInt(booking.startTime.split(':')[0]);
    const bookStartMinute = parseInt(booking.startTime.split(':')[1]) || 0;
    const bookEndHour = parseInt(booking.endTime.split(':')[0]);
    const bookEndMinute = parseInt(booking.endTime.split(':')[1]) || 0;
    
    const bookStart = bookStartHour + (bookStartMinute / 60);
    const bookEnd = bookEndHour + (bookEndMinute / 60);
    
    // Check for overlap (new booking starts before existing ends AND new booking ends after existing starts)
    return (newStart < bookEnd && newEnd > bookStart);
  });
};

const cancelBooking = async (bookingId) => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await deleteDoc(bookingRef);
    return true;
  } catch (error) {
    console.error('Error canceling booking: ', error);
    throw error;
  }
};

export {
  auth,
  db,
  signInWithGoogle,
  logOut,
  getRooms,
  getBookings,
  createBooking,
  cancelBooking
}; 