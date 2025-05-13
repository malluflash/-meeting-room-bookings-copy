import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import BookingItem from '../components/BookingItem.jsx';
import { db, cancelBooking, endMeetingEarly } from '../services/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';

// Helper function to get current date in IST
const getCurrentDateIST = () => {
  // IST is UTC+5:30
  const now = new Date();
  // Create date with the timezone offset for IST (5.5 hours ahead of UTC)
  const istOffset = 5.5 * 60 * 60 * 1000; // 5.5 hours in milliseconds
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60 * 1000);
  return new Date(utcTime + istOffset);
};

// Check if a booking can be cancelled (before start time)
const canCancelBooking = (booking) => {
  const currentDateTime = getCurrentDateIST();
  const bookingDate = new Date(booking.date);
  
  // Set booking date hours and minutes from the startTime
  const [hours, minutes] = booking.startTime.split(':').map(Number);
  bookingDate.setHours(hours, minutes, 0, 0);
  
  // Return true if current time is before booking start time
  return currentDateTime < bookingDate;
};

// Check if a booking is active (not in the past)
const isActiveBooking = (booking) => {
  try {
    const currentDateTime = getCurrentDateIST();
    const bookingDate = new Date(booking.date);
    
    // If no endTime is present, fall back to startTime + 1 hour
    let hours, minutes;
    if (booking.endTime) {
      [hours, minutes] = booking.endTime.split(':').map(Number);
    } else if (booking.startTime) {
      [hours, minutes] = booking.startTime.split(':').map(Number);
      hours += 1; // Add one hour if no end time
    } else {
      // Default to end of day if no time information
      hours = 23;
      minutes = 59;
    }
    
    bookingDate.setHours(hours, minutes, 0, 0);
    
    // Return true if booking end time is in the future
    return currentDateTime < bookingDate;
  } catch (error) {
    console.error("Error in isActiveBooking:", error, booking);
    // Default to active if there's an error
    return true;
  }
};

const MyBookings = () => {
  const { currentUser } = useAuth();
  const [bookings, setBookings] = useState([]);
  const [activeBookings, setActiveBookings] = useState([]);
  const [pastBookings, setPastBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [cancelSuccess, setCancelSuccess] = useState(false);
  const [endMeetingSuccess, setEndMeetingSuccess] = useState(false);
  const [currentTimeIST, setCurrentTimeIST] = useState(getCurrentDateIST());
  const [showPastBookings, setShowPastBookings] = useState(false);

  // Update current time every minute
  useEffect(() => {
    const intervalId = setInterval(() => {
      setCurrentTimeIST(getCurrentDateIST());
    }, 60000); // 60000 ms = 1 minute
    
    return () => clearInterval(intervalId);
  }, []);

  // Load bookings whenever they might change
  useEffect(() => {
    const fetchUserBookings = async () => {
      if (!currentUser) {
        console.log("No current user, skipping fetch");
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        console.log("Fetching bookings for user:", currentUser.uid, currentUser.email);
        
        // First try to fetch all bookings to see if there are any issues
        const bookingsCollection = collection(db, 'bookings');
        const allBookingsQuery = query(bookingsCollection);
        const allBookingsSnapshot = await getDocs(allBookingsQuery);
        
        console.log("Total bookings in database:", allBookingsSnapshot.size);
        
        // Check if any bookings are malformed (missing userId or other required fields)
        let hasMalformedBookings = false;
        const allBookings = allBookingsSnapshot.docs.map(doc => {
          const data = doc.data();
          if (!data.userId) {
            console.warn("Found booking without userId:", doc.id, data);
            hasMalformedBookings = true;
          }
          return { id: doc.id, ...data };
        });
        
        // Get user's bookings by filtering in memory if there are issues
        let userBookings;
        if (hasMalformedBookings) {
          console.log("Using client-side filtering due to malformed bookings");
          userBookings = allBookings.filter(booking => booking.userId === currentUser.uid);
        } else {
          // Use Firestore query for filtering (more efficient)
          console.log("Using Firestore query for user bookings");
          const userBookingsQuery = query(
            bookingsCollection,
            where('userId', '==', currentUser.uid)
          );
          
          const bookingsSnapshot = await getDocs(userBookingsQuery);
          userBookings = bookingsSnapshot.docs.map(doc => ({
            id: doc.id,
            ...doc.data()
          }));
        }
        
        console.log("Found user bookings:", userBookings.length);
        
        // Add cancellation status to each booking
        const processedBookings = userBookings.map(booking => ({
          ...booking,
          canCancel: canCancelBooking(booking),
          isActive: isActiveBooking(booking)
        }));
        
        // Sort all bookings by date and time
        processedBookings.sort((a, b) => {
          // Handle missing date fields safely
          if (!a.date) return 1;
          if (!b.date) return -1;
          
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          
          if (dateA.getTime() !== dateB.getTime()) {
            return dateA - dateB;
          }
          
          // If same date, sort by start time (handle missing fields safely)
          if (!a.startTime) return 1;
          if (!b.startTime) return -1;
          
          const startTimeA = a.startTime.split(':').map(Number);
          const startTimeB = b.startTime.split(':').map(Number);
          
          const timeA = startTimeA[0] * 60 + (startTimeA[1] || 0);
          const timeB = startTimeB[0] * 60 + (startTimeB[1] || 0);
          
          return timeA - timeB;
        });
        
        // Separate active and past bookings
        const active = processedBookings.filter(booking => booking.isActive);
        
        // Sort active bookings by date and time in descending order (most recent first)
        active.sort((a, b) => {
          // Handle missing date fields safely
          if (!a.date) return 1;
          if (!b.date) return -1;
          
          const dateA = new Date(a.date);
          const dateB = new Date(b.date);
          
          if (dateA.getTime() !== dateB.getTime()) {
            return dateB - dateA; // Descending date order (most recent first)
          }
          
          // If same date, sort by start time (handle missing fields safely) in descending order
          if (!a.startTime) return 1;
          if (!b.startTime) return -1;
          
          const startTimeA = a.startTime.split(':').map(Number);
          const startTimeB = b.startTime.split(':').map(Number);
          
          const timeA = startTimeA[0] * 60 + (startTimeA[1] || 0);
          const timeB = startTimeB[0] * 60 + (startTimeB[1] || 0);
          
          return timeB - timeA; // Descending time order (latest time first)
        });
        
        // Past bookings in descending order (most recent first)
        const past = processedBookings
          .filter(booking => !booking.isActive)
          .sort((a, b) => {
            // Sort by date in descending order
            const dateA = new Date(a.date);
            const dateB = new Date(b.date);
            
            if (dateA.getTime() !== dateB.getTime()) {
              return dateB - dateA; // Descending order
            }
            
            // If same date, sort by end time in descending order
            const endTimeA = a.endTime.split(':').map(Number);
            const endTimeB = b.endTime.split(':').map(Number);
            
            const timeA = endTimeA[0] * 60 + (endTimeA[1] || 0);
            const timeB = endTimeB[0] * 60 + (endTimeB[1] || 0);
            
            return timeB - timeA; // Descending order
          });
          
        console.log("Active bookings:", active.length);
        console.log("Past bookings:", past.length);
        
        setBookings(processedBookings);
        setActiveBookings(active);
        setPastBookings(past);
        setError(null);
      } catch (err) {
        console.error('Error fetching user bookings:', err);
        setError('Failed to load your bookings. Please try again later.');
      } finally {
        setLoading(false);
      }
    };

    fetchUserBookings();
  }, [currentUser, cancelSuccess, currentTimeIST]);

  const handleCancelBooking = async (bookingId) => {
    try {
      const booking = bookings.find(b => b.id === bookingId);
      
      if (!booking) {
        setError("Booking not found. Please refresh the page and try again.");
        return;
      }
      
      if (!booking.canCancel) {
        setError("Cannot cancel bookings that have already started or expired.");
        return;
      }
      
      setLoading(true);
      
      // Cancel booking in Firestore - pass current user ID to track who cancelled
      await cancelBooking(bookingId, currentUser.uid);
      
      // Update local state
      setBookings(prevBookings => prevBookings.filter(booking => booking.id !== bookingId));
      setActiveBookings(prevBookings => prevBookings.filter(booking => booking.id !== bookingId));
      
      setCancelSuccess(true);
      setTimeout(() => setCancelSuccess(false), 3000);
      setError(null);
    } catch (err) {
      console.error('Error cancelling booking:', err);
      setError('Failed to cancel booking. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleEndMeeting = async (bookingId) => {
    try {
      const booking = bookings.find(b => b.id === bookingId);
      
      if (!booking) {
        setError("Booking not found. Please refresh the page and try again.");
        return;
      }
      
      setLoading(true);
      
      // End meeting early in Firestore - pass current user ID to track who ended it
      const updatedBookingData = await endMeetingEarly(bookingId, currentUser.uid);
      
      // Update local state to refresh the bookings
      const updatedBooking = { 
        ...booking, 
        endedEarly: true,
        status: 'ended',
        endedBy: currentUser.uid,
        actualEndTime: updatedBookingData.actualEndTime
      };
      
      setBookings(prevBookings => 
        prevBookings.map(b => b.id === bookingId ? updatedBooking : b)
      );
      
      // Move the booking from active to past
      setActiveBookings(prevBookings => 
        prevBookings.filter(booking => booking.id !== bookingId)
      );
      
      setPastBookings(prevBookings => [updatedBooking, ...prevBookings]);
      
      setEndMeetingSuccess(true);
      setTimeout(() => setEndMeetingSuccess(false), 3000);
      setError(null);
    } catch (err) {
      console.error('Error ending meeting early:', err);
      setError('Failed to end meeting. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Format the current time in 12-hour format
  const formatTime = (date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  };

  const togglePastBookings = () => {
    setShowPastBookings(!showPastBookings);
  };

  // Determine which bookings to display
  const displayedBookings = showPastBookings ? pastBookings : activeBookings;

  return (
    <div className="container">
      <div className="booking-container">
        <div className="booking-header">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
            <div>
              <h1>My Bookings</h1>
              <p>Manage your bookings</p>
            </div>
          </div>
        </div>
        
        {cancelSuccess && (
          <div style={{ 
            backgroundColor: 'var(--success)', 
            color: 'white', 
            padding: '12px 16px', 
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            Booking cancelled successfully.
          </div>
        )}
        
        {endMeetingSuccess && (
          <div style={{ 
            backgroundColor: 'var(--primary-color)', 
            color: 'white', 
            padding: '12px 16px', 
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            Meeting ended successfully. The room is now available for others.
          </div>
        )}
        
        {error && (
          <div style={{ 
            backgroundColor: 'var(--error)', 
            color: 'white', 
            padding: '12px 16px', 
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}
        
        {/* Toggle button to switch between active and past bookings */}
        <div style={{ 
          marginBottom: '24px', 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center',
          backgroundColor: '#f0f0f0',
          padding: '12px 16px',
          borderRadius: '8px'
        }}>
          <h2 style={{ margin: 0 }}>{showPastBookings ? 'Past Bookings' : 'Active Bookings'}</h2>
          <button 
            onClick={togglePastBookings}
            style={{
              padding: '10px 20px',
              backgroundColor: 'var(--primary-color)',
              color: 'white',
              border: 'none',
              borderRadius: '4px',
              cursor: 'pointer',
              fontWeight: '500',
              boxShadow: '0 2px 4px rgba(0, 0, 0, 0.1)'
            }}
          >
            {showPastBookings ? 'Show Active Bookings' : 'Show Past Bookings'}
          </button>
        </div>
        
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>Loading your bookings...</p>
          </div>
        ) : displayedBookings.length === 0 ? (
          <div style={{ 
            textAlign: 'center', 
            padding: '40px',
            backgroundColor: '#f8f9fa',
            borderRadius: '8px'
          }}>
            <p>You don't have any {showPastBookings ? 'past' : 'active'} bookings.</p>
          </div>
        ) : (
          <div>
            {displayedBookings.map(booking => (
              <BookingItem 
                key={booking.id} 
                booking={booking}
                onCancel={handleCancelBooking}
                onEndMeeting={handleEndMeeting}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default MyBookings; 