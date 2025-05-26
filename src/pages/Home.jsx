import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import RoomCard from '../components/RoomCard';

// Utility imports
import { getCurrentDateIST, formatTimeString, formatTime } from '../utils/time/timeUtils';
import { formatDate } from '../utils/date/dateUtils';
import { debounce } from '../utils/helpers';

// Component imports
import BookingHeader from '../components/home/BookingHeader';
import DatePickerSection from '../components/home/DatePickerSection';
import ActiveMeetings from '../components/bookings/ActiveMeetings';
import RecentlyFreedRooms from '../components/notifications/RecentlyFreedRooms';
import CustomBookingModal from '../components/notifications/CustomBookingModal';
import StatusMessages from '../components/notifications/StatusMessages';
import TimeZoneDisplay from '../components/TimeZoneDisplay';

// Data and service imports
import roomData from '../data/roomData';
import { getBookings, createBooking, getEarlyEndedMeetings, endMeetingEarly } from '../services/firebase';

const NewHome = () => {
  const { currentUser } = useAuth();
  
  // Helper function to convert date to IST date string (YYYY-MM-DD)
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
  
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [myActiveBookings, setMyActiveBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getCurrentDateIST());
  const [currentTimeIST, setCurrentTimeIST] = useState(getCurrentDateIST());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [endMeetingSuccess, setEndMeetingSuccess] = useState(false);
  const [earlyEndedMeetings, setEarlyEndedMeetings] = useState([]);
  const [showAllNotifications, setShowAllNotifications] = useState(false);
  const [selectedMeeting, setSelectedMeeting] = useState(null);
  const [showCustomBookingModal, setShowCustomBookingModal] = useState(false);
  const [customEndTime, setCustomEndTime] = useState('');
  const [lastFetchTime, setLastFetchTime] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [quickBookLoading, setQuickBookLoading] = useState(false);
  const [quickBookDetails, setQuickBookDetails] = useState(null);

  // Update current time every minute
  useEffect(() => {
    // Update once immediately
    setCurrentTimeIST(getCurrentDateIST());

    // Then set up the interval
    const intervalId = setInterval(() => {
      const newTimeIST = getCurrentDateIST();
      setCurrentTimeIST(newTimeIST);
      
      // Check if any bookings have become active
      updateActiveBookings(newTimeIST);
    }, 60000); // 60000 ms = 1 minute

    return () => clearInterval(intervalId);
  }, []);

  // Function to check if any bookings have become active
  const updateActiveBookings = (currentTime) => {
    if (!currentUser || !bookings.length) return;
    
    const today = currentTime;
    // Use IST date string instead of UTC-based toISOString
    const todayStr = getISTDateString(today);
    const selectedDateStr = getISTDateString(selectedDate);
    
    if (todayStr === selectedDateStr) {
      const currentHour = today.getHours();
      const currentMinute = today.getMinutes();
      const currentTimeValue = currentHour + (currentMinute / 60);
      
      const userActiveBookings = bookings.filter(booking => {
        // Check if it's the current user's booking
        if (!booking.userId || booking.userId !== currentUser.uid) return false;
        if (booking.status === 'ended' || booking.endedEarly) return false;
        
        // Check if the booking is currently active (started but not ended)
        if (!booking.startTime || !booking.endTime) return false;
        
        try {
          const [startHours, startMinutes] = booking.startTime.split(':').map(Number);
          const [endHours, endMinutes] = booking.endTime.split(':').map(Number);
          const startTimeValue = startHours + (startMinutes / 60);
          const endTimeValue = endHours + (endMinutes / 60);
          
          return currentTimeValue >= startTimeValue && currentTimeValue < endTimeValue;
        } catch (e) {
          console.error("Error processing active booking times:", e);
          return false;
        }
      });
      
      // Only update if the active bookings have changed
      if (JSON.stringify(userActiveBookings) !== JSON.stringify(myActiveBookings)) {
        setMyActiveBookings(userActiveBookings);
      }
    }
  };

  // Set rooms data from external file - only once
  useEffect(() => {
    setRooms(roomData);
  }, []);

  // Create a memoized fetchBookingsAndNotifications function that doesn't change on every render
  const fetchBookingsAndNotifications = async (preserveNewBookings = false, force = false, dateOverride = null) => {
    const dateToUse = dateOverride || selectedDate;
    
    // Prevent multiple simultaneous fetches
    if (isRefreshing) {
      return;
    }

    // Implement throttling - don't fetch more often than every 10 seconds (unless forced)
    const now = Date.now();
    if (!force && now - lastFetchTime < 10000) {
      return;
    }

    try {
      setIsRefreshing(true);
      setLastFetchTime(now);

      // Fetch regular bookings
      let fetchedBookings = [];
      try {
        fetchedBookings = await getBookings(dateToUse);
      } catch (bookingsError) {
        console.error('Error fetching bookings:', bookingsError);
        setError('Failed to load bookings. Please try again.');
        setIsRefreshing(false);
        return;
      }

      // If preserveNewBookings is true, we want to keep any bookings that might have been
      // added locally but not yet synced to the server
      if (preserveNewBookings) {
        // Get current booking ids from server response
        const fetchedBookingIds = new Set(fetchedBookings.map(b => b.id));
        
        // Find bookings in our current state that aren't in the server response
        const newlyAddedBookings = bookings.filter(b => !fetchedBookingIds.has(b.id));
        
        // If we have any new bookings, add them to the fetched bookings
        if (newlyAddedBookings.length > 0) {
          fetchedBookings = [...fetchedBookings, ...newlyAddedBookings];
        }
      }

      setBookings(fetchedBookings);

      // Filter out the current user's active bookings for today
      updateActiveBookings(getCurrentDateIST());

      // Fetch early ended meetings for today only
      if (dateToUse.toDateString() === getCurrentDateIST().toDateString()) {
        let endedMeetings = [];
        try {
          // Pass the current user ID to filter out meetings they ended
          const currentUserId = currentUser ? currentUser.uid : null;
          endedMeetings = await getEarlyEndedMeetings(getCurrentDateIST(), currentUserId);
        } catch (endedMeetingsError) {
          console.error('Error fetching early ended meetings:', endedMeetingsError);
          setEarlyEndedMeetings([]);
          setError(null);
          setIsRefreshing(false);
          return;
        }

        // Process ended meetings to filter only recent ones and check availability
        try {
          const uniqueRoomsMap = new Map();
          const today = getCurrentDateIST();

          endedMeetings.forEach(meeting => {
            if (!meeting || !meeting.roomId || !meeting.endTime) return;

            // Check if meeting ended recently
            const thirtyMinutesAgo = new Date(today.getTime() - 30 * 60 * 1000);
            const isRecent = meeting.endedAt &&
              typeof meeting.endedAt.toDate === 'function' &&
              meeting.endedAt.toDate() > thirtyMinutesAgo;

            if (!isRecent) return;

            // Check if the room has been booked AFTER the meeting ended
            const currentTime = getCurrentDateIST();
            const currentTimeValue = currentTime.getHours() + (currentTime.getMinutes() / 60);
            const [endHours, endMinutes] = meeting.endTime.split(':').map(Number);
            const endTimeValue = endHours + (endMinutes / 60);

            if (currentTimeValue >= endTimeValue) return;

            // Check if this room has an active booking that started AFTER this meeting ended
            const hasBookingAfterEnding = fetchedBookings.some(booking => {
              if (!booking || !booking.roomId || !booking.startTime || !booking.endTime) return false;
              if (booking.roomId !== meeting.roomId) return false;
              if (booking.status === 'ended' || booking.endedEarly) return false;

              try {
                const [bookStartHours, bookStartMinutes] = booking.startTime.split(':').map(Number);
                const bookStartValue = bookStartHours + (bookStartMinutes / 60);
                const [bookEndHours, bookEndMinutes] = booking.endTime.split(':').map(Number);
                const bookEndValue = bookEndHours + (bookEndMinutes / 60);
                const isCurrentlyActive = currentTimeValue >= bookStartValue && currentTimeValue < bookEndValue;

                if (!meeting.endedAt || typeof meeting.endedAt.toDate !== 'function') {
                  return false;
                }

                const meetingEndedAt = meeting.endedAt.toDate();
                const meetingEndTimestamp = meetingEndedAt.getTime();

                // Convert booking start time to timestamp for the current day
                const bookingDate = new Date(booking.date);
                const bookingStartTimestamp = new Date(
                  bookingDate.getFullYear(),
                  bookingDate.getMonth(),
                  bookingDate.getDate(),
                  bookStartHours,
                  bookStartMinutes
                ).getTime();

                return isCurrentlyActive && bookingStartTimestamp >= meetingEndTimestamp;
              } catch (e) {
                console.error("Error comparing booking times:", e);
                return false;
              }
            });

            if (hasBookingAfterEnding) return;

            if (!uniqueRoomsMap.has(meeting.roomId) ||
              (meeting.endedAt && uniqueRoomsMap.get(meeting.roomId).endedAt &&
                meeting.endedAt.toDate() > uniqueRoomsMap.get(meeting.roomId).endedAt.toDate())) {
              uniqueRoomsMap.set(meeting.roomId, meeting);
            }
          });

          const availableMeetings = Array.from(uniqueRoomsMap.values());
          
          try {
            availableMeetings.sort((a, b) => {
              if (a.endedAt && b.endedAt &&
                typeof a.endedAt.toDate === 'function' &&
                typeof b.endedAt.toDate === 'function') {
                return b.endedAt.toDate() - a.endedAt.toDate();
              }
              return 0;
            });
          } catch (sortError) {
            console.error("Error sorting ended meetings:", sortError);
          }

          const currentIds = new Set(earlyEndedMeetings.map(m => m.id));
          const newIds = new Set(availableMeetings.map(m => m.id));

          const needsUpdate =
            currentIds.size !== newIds.size ||
            availableMeetings.some(m => !currentIds.has(m.id)) ||
            earlyEndedMeetings.some(m => !newIds.has(m.id));

          if (needsUpdate) {
            setEarlyEndedMeetings(availableMeetings);
          }
        } catch (processingError) {
          console.error("Error processing ended meetings:", processingError);
        }
      } else {
        setEarlyEndedMeetings([]);
      }

      setError(null);
    } catch (err) {
      console.error('Error in fetchBookingsAndNotifications:', err);
      setError('Failed to load bookings. Please try again: ' + err.message);
    } finally {
      setIsRefreshing(false);
      setLoading(false);
    }
  };

  // Create a debounced version of fetch function
  const debouncedFetch = debounce(fetchBookingsAndNotifications, 500);

  // Fetch bookings for selected date and early ended meetings
  useEffect(() => {
    // Force immediate fetch when date or user changes
    fetchBookingsAndNotifications(false, true);
    
    // Initial check for active bookings
    updateActiveBookings(getCurrentDateIST());

    // Set interval to refresh early ended meetings - with rate limiting
    const intervalId = setInterval(() => {
      debouncedFetch();
    }, 30000); // Every 30 seconds

    return () => clearInterval(intervalId);
  }, [selectedDate, currentUser]); // Removed bookings dependency to prevent infinite loop

  // Handle success states with separate effects to avoid unnecessary fetches
  useEffect(() => {
    if (bookingSuccess || endMeetingSuccess) {
      fetchBookingsAndNotifications();
    }
  }, [bookingSuccess, endMeetingSuccess]);

  const handleDateChange = (date) => {
    setSelectedDate(date);
    // Force immediate fetch for the new date - pass the date directly
    fetchBookingsAndNotifications(false, true, date);
  };

  // Handle booking a room
  const handleBookRoom = async (bookingData) => {
    try {
      setLoading(true);

      const roomLocation = rooms.find(room => room.id === bookingData.roomId)?.location || 'Unknown location';

      const booking = {
        ...bookingData,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        userPhotoURL: currentUser.photoURL,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: getCurrentDateIST().toISOString()
      };

      // Save booking to Firestore
      const bookingId = await createBooking(booking);

      // Immediately update the bookings state to reflect the new booking
      const newBooking = {
        id: bookingId,
        ...booking
      };
      
      // Update bookings state directly
      setBookings(prevBookings => [...prevBookings, newBooking]);
      
      // Refresh all bookings from server (this will happen in the background)
      await fetchBookingsAndNotifications(true);

      setBookingSuccess(true);
      setTimeout(() => setBookingSuccess(false), 3000);
      setError(null);
    } catch (err) {
      console.error('Error booking room:', err);
      setError('Failed to book room. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Handle quick booking of a room that ended early
  const handleQuickBookRoom = async (earlyEndedMeeting) => {
    try {
      setLoading(true);

      // Calculate time slots for booking
      const currentDate = getCurrentDateIST();
      const hours = currentDate.getHours().toString().padStart(2, '0');
      const minutes = currentDate.getMinutes().toString().padStart(2, '0');
      const startTime = `${hours}:${minutes}`;
      const endTime = earlyEndedMeeting.originalEndTime || earlyEndedMeeting.endTime;
      const roomLocation = rooms.find(room => room.id === earlyEndedMeeting.roomId)?.location || 'Unknown location';

      const bookingData = {
        roomId: earlyEndedMeeting.roomId,
        roomName: earlyEndedMeeting.roomName || rooms.find(r => r.id === earlyEndedMeeting.roomId)?.name,
        date: getISTDateString(currentDate),
        startTime,
        endTime,
        purpose: `Quick booking after ${earlyEndedMeeting.userName}'s meeting ended early`,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        userPhotoURL: currentUser.photoURL,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: currentDate.toISOString(),
        status: 'active',
        isQuickBooking: true,
        replacesEndedMeetingId: earlyEndedMeeting.id,
        prevMeetingEndedBy: earlyEndedMeeting.endedBy
      };

      // Check if the meeting is still in the early ended meetings list
      const stillAvailable = earlyEndedMeetings.some(m => m.id === earlyEndedMeeting.id);
      if (!stillAvailable) {
        throw new Error('This room has already been booked by someone else.');
      }

      const bookingId = await createBooking(bookingData);

      // Immediately update bookings
      const newBooking = { id: bookingId, ...bookingData };
      setBookings(prevBookings => [...prevBookings, newBooking]);

      // Remove this notification
      setEarlyEndedMeetings(prev => prev.filter(m => m.roomId !== earlyEndedMeeting.roomId));

      // Refresh all data
      await fetchBookingsAndNotifications(true);

      setBookingSuccess(true);
      setTimeout(() => setBookingSuccess(false), 3000);
      setError(null);
    } catch (err) {
      console.error('Error with quick booking:', err);
      setError(err.message || 'Failed to book room. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Show modal for custom booking duration
  const showCustomBookingOptions = (meeting) => {
    setSelectedMeeting(meeting);
    // Set default custom end time to the original end time
    setCustomEndTime(meeting.endTime);
    setShowCustomBookingModal(true);
  };

  // Handle custom booking with potentially longer duration
  const handleCustomBookRoom = async () => {
    if (!selectedMeeting || !customEndTime) return;

    try {
      setLoading(true);

      // Calculate time slots for booking
      const currentDate = getCurrentDateIST();
      const hours = currentDate.getHours().toString().padStart(2, '0');
      const minutes = currentDate.getMinutes().toString().padStart(2, '0');
      const startTime = `${hours}:${minutes}`;
      const roomLocation = rooms.find(room => room.id === selectedMeeting.roomId)?.location || 'Unknown location';

      // Check if the custom end time is valid
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const [endHour, endMinute] = customEndTime.split(':').map(Number);
      const startTimeValue = startHour + (startMinute / 60);
      const endTimeValue = endHour + (endMinute / 60);

      if (endTimeValue <= startTimeValue) {
        throw new Error('End time must be after start time');
      }

      const bookingData = {
        roomId: selectedMeeting.roomId,
        roomName: selectedMeeting.roomName || rooms.find(r => r.id === selectedMeeting.roomId)?.name,
        date: getISTDateString(currentDate),
        startTime,
        endTime: customEndTime,
        purpose: `Custom booking after ${selectedMeeting.userName}'s meeting ended early`,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        userPhotoURL: currentUser.photoURL,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: currentDate.toISOString(),
        status: 'active',
        isQuickBooking: true,
        isCustomDuration: true,
        replacesEndedMeetingId: selectedMeeting.id,
        prevMeetingEndedBy: selectedMeeting.endedBy
      };

      // Check if the meeting is still available
      const stillAvailable = earlyEndedMeetings.some(m => m.id === selectedMeeting.id);
      if (!stillAvailable) {
        throw new Error('This room has already been booked by someone else.');
      }

      // Check for conflicts if extending beyond original time
      if (customEndTime !== selectedMeeting.endTime) {
        const originalEndParts = selectedMeeting.endTime.split(':').map(Number);
        const originalEndValue = originalEndParts[0] + (originalEndParts[1] / 60);

        if (endTimeValue > originalEndValue) {
          const conflictingBookings = bookings.filter(b => 
            b.roomId === selectedMeeting.roomId &&
            b.date === getISTDateString(currentDate) &&
            b.status !== 'ended' &&
            !b.endedEarly
          );

          const hasConflict = conflictingBookings.some(booking => {
            const [bookStartHour, bookStartMinute] = booking.startTime.split(':').map(Number);
            const bookStartValue = bookStartHour + (bookStartMinute / 60);
            return bookStartValue >= originalEndValue && bookStartValue < endTimeValue;
          });

          if (hasConflict) {
            throw new Error('Cannot extend booking - there is another booking after the original end time');
          }
        }
      }

      const bookingId = await createBooking(bookingData);

      // Update bookings directly
      const newBooking = { id: bookingId, ...bookingData };
      setBookings(prevBookings => [...prevBookings, newBooking]);

      // Remove notification
      setEarlyEndedMeetings(prev => prev.filter(m => m.roomId !== selectedMeeting.roomId));

      // Close modal
      setShowCustomBookingModal(false);
      setSelectedMeeting(null);

      // Refresh data
      await fetchBookingsAndNotifications(true);

      setBookingSuccess(true);
      setTimeout(() => setBookingSuccess(false), 3000);
      setError(null);
    } catch (err) {
      console.error('Error with custom booking:', err);
      setError(err.message || 'Failed to book room. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  // Close the custom booking modal
  const closeCustomBookingModal = () => {
    setShowCustomBookingModal(false);
    setSelectedMeeting(null);
    setCustomEndTime('');
  };

  // Toggle showing all notifications
  const toggleNotifications = () => {
    setShowAllNotifications(prev => !prev);
  };

  // Handle ending a meeting early
  const handleEndMeeting = async (bookingId) => {
    try {
      const booking = myActiveBookings.find(b => b.id === bookingId);

      if (!booking) {
        setError("Booking not found. Please refresh the page and try again.");
        return;
      }

      setLoading(true);

      await endMeetingEarly(bookingId, currentUser.uid);

      // Remove the booking from active bookings
      setMyActiveBookings(prev => prev.filter(b => b.id !== bookingId));

      // Update the all bookings list
      setBookings(prev =>
        prev.map(b => b.id === bookingId ?
          { ...b, endedEarly: true, status: 'ended', endedBy: currentUser.uid } : b
        )
      );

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

  // Handle quick booking of a random available room
  const handleQuickBookRandomRoom = async () => {
    try {
      if (!currentUser) {
        setError('Please sign in to book a room');
        return;
      }

      setQuickBookLoading(true);
      setQuickBookDetails(null);
      
      // Get current time
      const now = getCurrentDateIST();
      const currentHour = now.getHours();
      const currentMinute = now.getMinutes();
      
      // Round up to the nearest 30-minute slot
      let startHour = currentHour;
      let startMinute = currentMinute <= 30 ? 30 : 0;
      
      if (currentMinute > 30) {
        startHour = (currentHour + 1) % 24;
      }
      
      // Format the start time
      const startTime = `${String(startHour).padStart(2, '0')}:${String(startMinute).padStart(2, '0')}`;
      
      // Calculate end time (30 minutes later)
      let endHour = startHour;
      let endMinute = startMinute + 30;
      
      if (endMinute >= 60) {
        endHour = (endHour + 1) % 24;
        endMinute = 0;
      }
      
      // Format the end time
      const endTime = `${String(endHour).padStart(2, '0')}:${String(endMinute).padStart(2, '0')}`;
      
      // Get today's date in IST format
      const today = getISTDateString(now);
      
      // Find all available rooms for this time slot
      const availableRooms = rooms.filter(room => {
        // Check if the room is booked during this time slot
        const isBooked = bookings.some(booking => {
          if (booking.roomId !== room.id || booking.date !== today) return false;
          if (booking.status === 'ended' || booking.endedEarly) return false;
          
          // Parse booking times
          const [bookStartHour, bookStartMinute] = booking.startTime.split(':').map(Number);
          const [bookEndHour, bookEndMinute] = booking.endTime.split(':').map(Number);
          
          const bookStartValue = bookStartHour + (bookStartMinute / 60);
          const bookEndValue = bookEndHour + (bookEndMinute / 60);
          
          const slotStartValue = startHour + (startMinute / 60);
          const slotEndValue = endHour + (endMinute / 60);
          
          // Check for overlap
          const hasOverlap = (bookStartValue < slotEndValue) && (slotStartValue < bookEndValue);
          return hasOverlap;
        });
        
        return !isBooked;
      });
      
      if (availableRooms.length === 0) {
        setError('No rooms available for quick booking at this time');
        setQuickBookLoading(false);
        return;
      }
      
      // Pick a random room from available rooms
      const randomIndex = Math.floor(Math.random() * availableRooms.length);
      const selectedRoom = availableRooms[randomIndex];
      
      // Create booking data
      const bookingData = {
        roomId: selectedRoom.id,
        roomName: selectedRoom.name,
        date: today,
        startTime,
        endTime,
        purpose: 'Quick booking',
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        userPhotoURL: currentUser.photoURL,
        location: selectedRoom.location || 'Unknown location',
        timezone: "IST",
        createdAtIST: now.toISOString(),
        status: 'active',
        isQuickBooking: false,
        isRandomQuickBook: true // Use a different flag to identify random quick bookings
      };
      
      // Create the booking
      const bookingId = await createBooking(bookingData);
      
      // Store booking details for confirmation message
      setQuickBookDetails({
        id: bookingId,
        roomName: selectedRoom.name,
        date: today,
        startTime,
        endTime,
        location: selectedRoom.location || 'Unknown location'
      });
      
      // Immediately update the bookings state to reflect the new booking
      const newBooking = {
        id: bookingId,
        ...bookingData
      };
      
      // Update bookings state directly
      setBookings(prevBookings => [...prevBookings, newBooking]);
      
      // Refresh all bookings from server (this will happen in the background)
      await fetchBookingsAndNotifications(true);
      
      setBookingSuccess(true);
      setTimeout(() => {
        setBookingSuccess(false);
        // Clear quick book details after a delay
        setTimeout(() => setQuickBookDetails(null), 5000);
      }, 3000);
      
    } catch (err) {
      console.error('Error with quick booking:', err);
      setError(err.message || 'Failed to quick book a room. Please try again.');
    } finally {
      setQuickBookLoading(false);
    }
  };

  return (
    <div className="container">
      <div className="booking-container">
        {/* Time Zones Display */}
        <div style={{ margin: '0 0 20px 0' }}>
          <TimeZoneDisplay />
        </div>

        {/* Booking Header with Quick Book Button */}
        <BookingHeader 
          onQuickBook={handleQuickBookRandomRoom} 
          quickBookLoading={quickBookLoading} 
        />

        {/* Status Messages Section */}
        <StatusMessages 
          bookingSuccess={bookingSuccess}
          endMeetingSuccess={endMeetingSuccess}
          error={error}
          quickBookDetails={quickBookDetails}
        />

        {/* Active Meetings Section */}
        <ActiveMeetings 
          myActiveBookings={myActiveBookings} 
          onEndMeeting={handleEndMeeting} 
        />

        {/* Recently Freed Rooms Notifications */}
        <RecentlyFreedRooms 
          earlyEndedMeetings={earlyEndedMeetings}
          showAllNotifications={showAllNotifications}
          onToggleNotifications={toggleNotifications}
          onQuickBook={handleQuickBookRoom}
          onCustomizeBooking={showCustomBookingOptions}
        />

        {/* Date Picker and Current Time */}
        <DatePickerSection 
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          currentTimeIST={currentTimeIST}
        />

        {/* Room Grid */}
        {loading ? (
          <div style={{ textAlign: 'center', padding: '40px' }}>
            <p>Loading...</p>
          </div>
        ) : (
          <div className="room-grid">
            {rooms.length > 0 ? (
              rooms.map(room => (
                <RoomCard
                  key={room.id}
                  room={room}
                  date={selectedDate}
                  currentTimeIST={currentTimeIST}
                  bookings={bookings}
                  onBookRoom={handleBookRoom}
                />
              ))
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', width: '100%' }}>
                <p>No rooms available. Please check back later.</p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Custom Booking Modal */}
      {showCustomBookingModal && (
        <CustomBookingModal 
          selectedMeeting={selectedMeeting}
          customEndTime={customEndTime}
          onEndTimeChange={setCustomEndTime}
          onClose={closeCustomBookingModal}
          onBook={handleCustomBookRoom}
        />
      )}
    </div>
  );
};

export default NewHome; 