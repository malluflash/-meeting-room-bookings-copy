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
      lastLogin: new Date(),
      isAdmin: false // Initialize isAdmin field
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
    // Format date to YYYY-MM-DD string for querying using IST timezone
    const getISTDateString = (date) => {
      const istDate = new Date(date);
      const istOffset = 5.5 * 60 * 60 * 1000;
      const utcTime = istDate.getTime() + (istDate.getTimezoneOffset() * 60 * 1000);
      const istTime = new Date(utcTime + istOffset);
      const year = istTime.getFullYear();
      const month = String(istTime.getMonth() + 1).padStart(2, '0');
      const day = String(istTime.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const dateStr = getISTDateString(date);
    
    const bookingsCollection = collection(db, 'bookings');
    const bookingsQuery = query(bookingsCollection, where('date', '==', dateStr));
    
    const bookingsSnapshot = await getDocs(bookingsQuery);
    
    const bookingsList = bookingsSnapshot.docs.map(doc => {
      try {
        // Make sure we have a valid document
        const data = doc.data();
        return {
          id: doc.id,
          ...data
        };
      } catch (e) {
        console.error(`Error processing booking ${doc.id}:`, e);
        // Return a minimal valid booking object
        return {
          id: doc.id,
          status: 'unknown',
          isCorrupted: true
        };
      }
    }).filter(booking => {
      // Filter out corrupted bookings
      if (booking.isCorrupted) {
        console.warn(`Skipping corrupted booking: ${booking.id}`);
        return false;
      }
      return true;
    });
    
    // Convert Firestore timestamps to JS Dates if needed
    const processedBookings = bookingsList.map(booking => {
      try {
        // If createdAt is a Firestore timestamp, convert it
        if (booking.createdAt && typeof booking.createdAt.toDate === 'function') {
          return {
            ...booking,
            createdAt: booking.createdAt.toDate()
          };
        }
        // Ensure every booking has a status field (default to 'active' if not present)
        if (!booking.status) {
          return {
            ...booking,
            status: 'active'
          };
        }
        return booking;
      } catch (e) {
        console.error(`Error processing booking timestamp ${booking.id}:`, e);
        // Return the booking without processing the timestamp
        return {
          ...booking,
          timestamp_error: true
        };
      }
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
      userPhotoURL: bookingData.userPhotoURL || '',
      date: bookingData.date || '',
      startTime: bookingData.startTime || '',
      endTime: bookingData.endTime || '',
      roomId: bookingData.roomId || '',
      roomName: bookingData.roomName || '',
      purpose: bookingData.purpose || '',
      status: bookingData.status || 'active'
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
    booking.roomId === newBooking.roomId && 
    booking.date === newBooking.date && 
    // Exclude bookings that have been ended early
    booking.status !== 'ended' && 
    !booking.endedEarly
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

// End meeting early - archive to archived_bookings and delete from bookings
const endMeetingEarly = async (bookingId, currentUserId) => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    const bookingSnap = await getDoc(bookingRef);
    
    if (!bookingSnap.exists()) {
      throw new Error('Booking not found');
    }
    
    const bookingData = bookingSnap.data();
    const currentTime = new Date();
    
    // Format current time to HH:MM format
    const hours = currentTime.getHours().toString().padStart(2, '0');
    const minutes = currentTime.getMinutes().toString().padStart(2, '0');
    const actualEndTime = `${hours}:${minutes}`;
    
    // Calculate the released slot start time based on 20-minute threshold per 30-minute block
    // If user ends within first 20 minutes of the current half-hour slot, release from current slot start (:00 or :30)
    // Otherwise, release from the next slot start (:30 or next hour :00)
    const getNextClosestSlotStart = (currentTime) => {
      const hour = currentTime.getHours();
      const minute = currentTime.getMinutes();

      const isFirstHalfHour = minute < 30;
      const currentSlotStartMinute = isFirstHalfHour ? 0 : 30;
      const minutesIntoCurrentSlot = minute - currentSlotStartMinute;

      // If ended within first 20 minutes of the current slot, release starting from this slot's start
      if (minutesIntoCurrentSlot < 20) {
        const slotMinuteStr = String(currentSlotStartMinute).padStart(2, '0');
        return `${hour}:${slotMinuteStr}`;
      }

      // Otherwise, release from next slot start
      if (isFirstHalfHour) {
        return `${hour}:30`;
      }
      const nextHour = hour + 1;
      return `${nextHour}:00`;
    };

    const releasedSlotStartTime = getNextClosestSlotStart(currentTime);
    
    // Create archived booking with all original data plus end metadata
    const archivedBookingData = {
      ...bookingData,
      id: bookingId,
      endedEarly: true,
      actualEndTime: actualEndTime,
      releasedSlotStartTime: releasedSlotStartTime,
      endedAt: new Date(),
      endedBy: currentUserId,
      originalEndTime: bookingData.endTime,
      status: 'ended',
      archivedAt: new Date()
    };
    
    // Write to archived_bookings collection
    const archivedBookingsCollection = collection(db, 'archived_bookings');
    const archivedBookingRef = doc(archivedBookingsCollection, bookingId);
    await setDoc(archivedBookingRef, archivedBookingData);
    
    // Delete from bookings collection
    await deleteDoc(bookingRef);
    
    return archivedBookingData;
  } catch (error) {
    console.error('Error ending meeting early: ', error);
    throw error;
  }
};

// Cancel a booking and mark who cancelled it
const cancelBooking = async (bookingId, currentUserId) => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    
    // First get the booking data before deleting
    const bookingSnap = await getDoc(bookingRef);
    if (!bookingSnap.exists()) {
      throw new Error('Booking not found');
    }
    
    const bookingData = bookingSnap.data();
    
    // Store cancellation record in a separate collection
    const cancellationsCollection = collection(db, 'cancellations');
    const cancellationRef = doc(cancellationsCollection);
    
    await setDoc(cancellationRef, {
      id: cancellationRef.id,
      bookingId: bookingId,
      roomId: bookingData.roomId,
      roomName: bookingData.roomName,
      userId: bookingData.userId,
      userName: bookingData.userName,
      cancelledBy: currentUserId,
      cancelledAt: new Date(),
      originalBookingData: bookingData
    });
    
    // Then delete the booking
    await deleteDoc(bookingRef);
    return true;
  } catch (error) {
    console.error('Error canceling booking: ', error);
    throw error;
  }
};

// Get recent early ended meetings for the current date from archived_bookings
// Modified to filter out meetings ended by the current user
const getEarlyEndedMeetings = async (date, currentUserId) => {
  try {
    // Format date to YYYY-MM-DD string for querying using IST timezone
    const getISTDateString = (date) => {
      const istDate = new Date(date);
      const istOffset = 5.5 * 60 * 60 * 1000;
      const utcTime = istDate.getTime() + (istDate.getTimezoneOffset() * 60 * 1000);
      const istTime = new Date(utcTime + istOffset);
      const year = istTime.getFullYear();
      const month = String(istTime.getMonth() + 1).padStart(2, '0');
      const day = String(istTime.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const dateStr = getISTDateString(date);
    console.log("Getting early ended meetings for date:", dateStr);
    
    // 1. Get all early ended meetings from archived_bookings
    const archivedBookingsCollection = collection(db, 'archived_bookings');
    
    // Handle potential Firestore errors with a fallback approach
    let earlyEndedBookings = [];
    try {
      const endedBookingsQuery = query(
        archivedBookingsCollection,
        where('date', '==', dateStr),
        where('endedEarly', '==', true),
        where('status', '==', 'ended')
      );
      
      console.log("Executing Firestore query for ended meetings from archived_bookings");
      const endedBookingsSnapshot = await getDocs(endedBookingsQuery);
      console.log(`Retrieved ${endedBookingsSnapshot.docs.length} ended meetings from archived_bookings`);
      
      earlyEndedBookings = endedBookingsSnapshot.docs.map(doc => {
        try {
          const data = doc.data();
          return {
            id: doc.id,
            ...data
          };
        } catch (e) {
          console.error(`Error processing ended meeting ${doc.id}:`, e);
          return null;
        }
      }).filter(Boolean); // Remove any null items from failed processing
      
      // Filter out meetings ended by the current user
      if (currentUserId) {
        console.log(`Filtering out meetings ended by user ${currentUserId}`);
        earlyEndedBookings = earlyEndedBookings.filter(meeting => {
          return !(meeting.endedBy && meeting.endedBy === currentUserId);
        });
        console.log(`${earlyEndedBookings.length} meetings remain after filtering out user's ended meetings`);
      }
    } catch (queryError) {
      console.error("Error querying ended meetings from archived_bookings:", queryError);
      // Continue with an empty list instead of failing completely
    }
    
    // 2. Get all bookings for today
    let allBookings = [];
    try {
      console.log("Executing Firestore query for all bookings");
      const allBookingsQuery = query(
        bookingsCollection,
        where('date', '==', dateStr)
      );
      
      const allBookingsSnapshot = await getDocs(allBookingsQuery);
      console.log(`Retrieved ${allBookingsSnapshot.docs.length} total bookings from Firestore`);
      
      allBookings = allBookingsSnapshot.docs.map(doc => {
        try {
          return doc.data();
        } catch (e) {
          console.error(`Error processing booking ${doc.id}:`, e);
          return null;
        }
      }).filter(Boolean); // Remove any null items
    } catch (queryError) {
      console.error("Error querying all bookings:", queryError);
      // Continue with an empty list
    }
    
    // 3. Get all cancellations for today to check who cancelled bookings
    let cancellations = [];
    try {
      console.log("Executing Firestore query for cancellations");
      const cancellationsCollection = collection(db, 'cancellations');
      const cancellationsQuery = query(
        cancellationsCollection,
        where('originalBookingData.date', '==', dateStr)
      );
      
      const cancellationsSnapshot = await getDocs(cancellationsQuery);
      console.log(`Retrieved ${cancellationsSnapshot.docs.length} cancellations from Firestore`);
      
      cancellations = cancellationsSnapshot.docs
        .map(doc => doc.data())
        .filter(Boolean);
      
      // Filter out cancelled bookings by the current user
      if (currentUserId) {
        const userCancelledBookingIds = cancellations
          .filter(c => c.cancelledBy === currentUserId)
          .map(c => c.bookingId);
          
        console.log(`Found ${userCancelledBookingIds.length} bookings cancelled by current user`);
        
        // Modify early ended bookings - filter out meetings that were from rooms where user cancelled a booking
        if (userCancelledBookingIds.length > 0) {
          const userCancelledRoomIds = cancellations
            .filter(c => c.cancelledBy === currentUserId)
            .map(c => c.roomId);
            
          earlyEndedBookings = earlyEndedBookings.filter(meeting => {
            return !userCancelledRoomIds.includes(meeting.roomId);
          });
          
          console.log(`After filtering cancellations, ${earlyEndedBookings.length} meetings remain`);
        }
      }
    } catch (queryError) {
      console.error("Error querying cancellations:", queryError);
      // Continue without cancellation data
    }
    
    // Filter to find bookings that replace ended meetings
    const replacementBookings = allBookings.filter(booking => {
      // Add defensive check for null/undefined
      return booking && booking.replacesEndedMeetingId && 
             typeof booking.replacesEndedMeetingId === 'string' && 
             booking.replacesEndedMeetingId.length > 0;
    });
    
    console.log(`Found ${replacementBookings.length} replacement bookings`);
    
    // Get the IDs of all ended meetings that have been replaced
    const replacedMeetingIds = new Set(
      replacementBookings.map(booking => booking.replacesEndedMeetingId)
    );
    
    console.log(`Found ${replacedMeetingIds.size} unique replaced meeting IDs`);
    
    // 4. Filter out ended meetings that have been replaced by other bookings
    const availableEndedBookings = earlyEndedBookings.filter(meeting => {
      return meeting && meeting.id && !replacedMeetingIds.has(meeting.id);
    });
    
    console.log(`Filtered from ${earlyEndedBookings.length} to ${availableEndedBookings.length} available meetings`);
    
    // Sort by ended time (most recent first)
    try {
      availableEndedBookings.sort((a, b) => {
        if (a && b && a.endedAt && b.endedAt && 
            typeof a.endedAt.toDate === 'function' && 
            typeof b.endedAt.toDate === 'function') {
          return b.endedAt.toDate() - a.endedAt.toDate();
        }
        return 0;
      });
    } catch (sortError) {
      console.error("Error sorting meetings:", sortError);
      // Continue with unsorted meetings
    }
    
    return availableEndedBookings;
  } catch (error) {
    console.error('Error getting early ended meetings: ', error);
    // Instead of throwing and blocking the UI, return an empty array
    return [];
  }
};

// Admin functions
const getAllBookings = async () => {
  try {
    const bookingsCollection = collection(db, 'bookings');
    const bookingsSnapshot = await getDocs(bookingsCollection);
    
    const bookingsList = bookingsSnapshot.docs.map(doc => {
      try {
        const data = doc.data();
        return {
          id: doc.id,
          ...data
        };
      } catch (e) {
        console.error(`Error processing booking ${doc.id}:`, e);
        return {
          id: doc.id,
          status: 'unknown',
          isCorrupted: true
        };
      }
    }).filter(booking => !booking.isCorrupted);
    
    // Convert Firestore timestamps to JS Dates if needed
    const processedBookings = bookingsList.map(booking => {
      try {
        if (booking.createdAt && typeof booking.createdAt.toDate === 'function') {
          return {
            ...booking,
            createdAt: booking.createdAt.toDate()
          };
        }
        if (!booking.status) {
          return {
            ...booking,
            status: 'active'
          };
        }
        return booking;
      } catch (e) {
        console.error(`Error processing booking timestamp ${booking.id}:`, e);
        return {
          ...booking,
          timestamp_error: true
        };
      }
    });
    
    return processedBookings;
  } catch (error) {
    console.error('Error getting all bookings: ', error);
    throw error;
  }
};

const getAllUsers = async () => {
  try {
    const usersCollection = collection(db, 'users');
    const usersSnapshot = await getDocs(usersCollection);
    
    const usersList = usersSnapshot.docs.map(doc => {
      try {
        const data = doc.data();
        
        // Convert Firestore timestamps to JS Dates if needed
        const processedData = { ...data };
        
        if (data.lastLogin && typeof data.lastLogin.toDate === 'function') {
          processedData.lastLogin = data.lastLogin.toDate();
        }
        
        if (data.adminUpdatedAt && typeof data.adminUpdatedAt.toDate === 'function') {
          processedData.adminUpdatedAt = data.adminUpdatedAt.toDate();
        }
        
        return {
          id: doc.id,
          ...processedData
        };
      } catch (e) {
        console.error(`Error processing user ${doc.id}:`, e);
        return null;
      }
    }).filter(Boolean);
    
    return usersList;
  } catch (error) {
    console.error('Error getting all users: ', error);
    throw error;
  }
};

const updateBooking = async (bookingId, updateData) => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await updateDoc(bookingRef, updateData);
    return true;
  } catch (error) {
    console.error('Error updating booking: ', error);
    throw error;
  }
};

const deleteBooking = async (bookingId) => {
  try {
    const bookingRef = doc(db, 'bookings', bookingId);
    await deleteDoc(bookingRef);
    return true;
  } catch (error) {
    console.error('Error deleting booking: ', error);
    throw error;
  }
};

const getBookingStats = async (timeRange = '30') => {
  try {
    const days = parseInt(timeRange);
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - days);
    
    // Get active bookings from bookings collection
    const bookingsCollection = collection(db, 'bookings');
    const bookingsSnapshot = await getDocs(bookingsCollection);
    
    const activeBookings = bookingsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Get historical bookings from archived_bookings collection
    const archivedBookingsCollection = collection(db, 'archived_bookings');
    const archivedBookingsSnapshot = await getDocs(archivedBookingsCollection);
    
    const archivedBookings = archivedBookingsSnapshot.docs.map(doc => ({
      id: doc.id,
      ...doc.data()
    }));
    
    // Combine all bookings
    const allBookings = [...activeBookings, ...archivedBookings];
    
    // Filter bookings within the time range
    const filteredBookings = allBookings.filter(booking => {
      if (!booking.createdAt) return false;
      const bookingDate = booking.createdAt.toDate ? booking.createdAt.toDate() : new Date(booking.createdAt);
      return bookingDate >= startDate;
    });
    
    return {
      totalBookings: filteredBookings.length,
      activeBookings: activeBookings.length,
      endedBookings: archivedBookings.filter(b => b.status === 'ended').length,
      cancelledBookings: archivedBookings.filter(b => b.status === 'cancelled').length,
      totalHours: filteredBookings.reduce((total, booking) => {
        const startTime = booking.startTime.split(':').map(Number);
        const endTime = booking.endTime.split(':').map(Number);
        const startMinutes = startTime[0] * 60 + startTime[1];
        const endMinutes = endTime[0] * 60 + endTime[1];
        return total + (endMinutes - startMinutes) / 60;
      }, 0)
    };
  } catch (error) {
    console.error('Error getting booking stats: ', error);
    throw error;
  }
};

const updateAdminAccess = async (email, isAdmin) => {
  try {
    // Find user by email
    const usersCollection = collection(db, 'users');
    const userQuery = query(usersCollection, where('email', '==', email));
    const userSnapshot = await getDocs(userQuery);
    
    if (userSnapshot.empty) {
      throw new Error('User not found');
    }
    
    const userDoc = userSnapshot.docs[0];
    await updateDoc(doc(db, 'users', userDoc.id), {
      isAdmin: isAdmin,
      adminUpdatedAt: new Date()
    });
    
    return true;
  } catch (error) {
    console.error('Error updating admin access: ', error);
    throw error;
  }
};

// Initialize admin users for existing users
const initializeAdminUsers = async () => {
  try {
    const { ADMIN_EMAILS } = await import('../config/adminConfig.js');
    
    const usersCollection = collection(db, 'users');
    const usersSnapshot = await getDocs(usersCollection);
    
    const updatePromises = usersSnapshot.docs.map(async (doc) => {
      const userData = doc.data();
      const shouldBeAdmin = ADMIN_EMAILS.includes(userData.email);
      
      if (shouldBeAdmin && !userData.isAdmin) {
        console.log(`Initializing admin access for ${userData.email}`);
        return updateDoc(doc.ref, {
          isAdmin: true,
          adminUpdatedAt: new Date()
        });
      }
      return Promise.resolve();
    });
    
    await Promise.all(updatePromises);
    console.log('Admin users initialized');
  } catch (error) {
    console.error('Error initializing admin users:', error);
  }
};

// Get archived bookings for a specific date
const getArchivedBookings = async (date) => {
  try {
    // Format date to YYYY-MM-DD string for querying using IST timezone
    const getISTDateString = (date) => {
      const istDate = new Date(date);
      const istOffset = 5.5 * 60 * 60 * 1000;
      const utcTime = istDate.getTime() + (istDate.getTimezoneOffset() * 60 * 1000);
      const istTime = new Date(utcTime + istOffset);
      const year = istTime.getFullYear();
      const month = String(istTime.getMonth() + 1).padStart(2, '0');
      const day = String(istTime.getDate()).padStart(2, '0');
      return `${year}-${month}-${day}`;
    };
    
    const dateStr = getISTDateString(date);
    const archivedBookingsCollection = collection(db, 'archived_bookings');
    const archivedBookingsQuery = query(archivedBookingsCollection, where('date', '==', dateStr));
    
    const archivedBookingsSnapshot = await getDocs(archivedBookingsQuery);
    
    const archivedBookings = archivedBookingsSnapshot.docs.map(doc => {
      try {
        const data = doc.data();
        return {
          id: doc.id,
          ...data
        };
      } catch (e) {
        console.error(`Error processing archived booking ${doc.id}:`, e);
        return null;
      }
    }).filter(Boolean);
    
    return archivedBookings;
  } catch (error) {
    console.error('Error getting archived bookings: ', error);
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
  cancelBooking,
  endMeetingEarly,
  getEarlyEndedMeetings,
  getAllBookings,
  getAllUsers,
  updateBooking,
  deleteBooking,
  getBookingStats,
  updateAdminAccess,
  initializeAdminUsers,
  getArchivedBookings
}; 