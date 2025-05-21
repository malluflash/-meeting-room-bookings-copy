import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import RoomCard from '../components/RoomCard.jsx';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FaCalendarAlt, FaChevronRight, FaBell, FaClock, FaMapMarkerAlt, FaStopCircle, FaInfoCircle } from 'react-icons/fa';
import roomData from '../data/roomData.js';
import { getBookings, createBooking, getEarlyEndedMeetings, endMeetingEarly } from '../services/firebase';

// Add custom styles for the date picker
const datePickerStyles = `
  .custom-datepicker-wrapper {
    position: relative;
  }
  
  .custom-datepicker-wrapper .react-datepicker-wrapper,
  .custom-datepicker-wrapper .react-datepicker__input-container {
    display: block;
    width: 100%;
  }
  
  .custom-datepicker-wrapper input {
    padding-left: 50px !important;
    padding-right: 30px !important;
    width: 100%;
    height: 48px;
    border-radius: 12px !important;
    border: 1px solid #e0e0e0 !important;
    background-color: #f8f9fa !important;
    font-size: 16px;
    font-weight: 500;
    color: #333;
    box-shadow: none !important;
    outline: none !important;
  }
  
  .custom-datepicker-icon {
    position: absolute;
    left: 20px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    pointer-events: none;
  }
  
  .custom-datepicker-arrow {
    position: absolute;
    right: 15px;
    top: 50%;
    transform: translateY(-50%);
    z-index: 1;
    pointer-events: none;
  }
`;

// Helper function to get current date in IST
const getCurrentDateIST = () => {
  // Create date object in local time
  const now = new Date();

  // Convert to IST (UTC+5:30)
  // Get current UTC time in ms
  const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);

  // IST offset is UTC+5:30 (330 minutes)
  const istTime = new Date(utcTime + (330 * 60000));

  console.log("Local time:", now);
  console.log("Converted IST time:", istTime);

  return istTime;
};

// Add a utility for debouncing
const debounce = (func, wait) => {
  let timeout;
  return function executedFunction(...args) {
    const later = () => {
      clearTimeout(timeout);
      func(...args);
    };
    clearTimeout(timeout);
    timeout = setTimeout(later, wait);
  };
};

const Home = () => {
  const { currentUser } = useAuth();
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
    const todayStr = today.toISOString().split('T')[0];
    const selectedDateStr = selectedDate.toISOString().split('T')[0];
    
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
        console.log("Updating active bookings - detected changes");
        setMyActiveBookings(userActiveBookings);
      }
    }
  };

  // Set rooms data from external file - only once
  useEffect(() => {
    setRooms(roomData);
  }, []);

  // Create a memoized fetchBookingsAndNotifications function that doesn't change on every render
  const fetchBookingsAndNotifications = async () => {
    // Prevent multiple simultaneous fetches
    if (isRefreshing) {
      console.log("Skipping fetch - already in progress");
      return;
    }

    // Implement throttling - don't fetch more often than every 10 seconds
    const now = Date.now();
    if (now - lastFetchTime < 10000) {
      console.log(`Skipping fetch - last fetch was ${now - lastFetchTime}ms ago`);
      return;
    }

    try {
      setIsRefreshing(true);
      setLastFetchTime(now);
      console.log("Fetching bookings and notifications for date:", selectedDate);

      // Fetch regular bookings
      let fetchedBookings = [];
      try {
        fetchedBookings = await getBookings(selectedDate);
        console.log(`Successfully fetched ${fetchedBookings.length} bookings`);
      } catch (bookingsError) {
        console.error('Error fetching bookings:', bookingsError);
        setError('Failed to load bookings. Please try again.');
        setIsRefreshing(false);
        return;
      }

      setBookings(fetchedBookings);

      // Filter out the current user's active bookings for today
      const today = getCurrentDateIST();
      const todayStr = today.toISOString().split('T')[0];
      const selectedDateStr = selectedDate.toISOString().split('T')[0];

      if (currentUser && todayStr === selectedDateStr) {
        const currentHour = today.getHours();
        const currentMinute = today.getMinutes();
        const currentTimeValue = currentHour + (currentMinute / 60);

        const userActiveBookings = fetchedBookings.filter(booking => {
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

        setMyActiveBookings(userActiveBookings);
      } else {
        setMyActiveBookings([]);
      }

      // Fetch early ended meetings for today only
      if (selectedDate.toDateString() === today.toDateString()) {
        let endedMeetings = [];
        try {
          // Pass the current user ID to filter out meetings they ended
          const currentUserId = currentUser ? currentUser.uid : null;
          endedMeetings = await getEarlyEndedMeetings(today, currentUserId);
          console.log(`Successfully fetched ${endedMeetings.length} ended meetings`);
        } catch (endedMeetingsError) {
          console.error('Error fetching early ended meetings:', endedMeetingsError);
          // Don't fail the entire operation if ended meetings can't be loaded
          setEarlyEndedMeetings([]);
          setError(null); // Clear any previous errors
          setIsRefreshing(false);
          return;
        }

        // Process ended meetings in a more efficient way
        try {
          // Create a map to store unique rooms (eliminating duplicates for the same room)
          const uniqueRoomsMap = new Map();

          // Process each meeting and keep only the most recent for each room
          endedMeetings.forEach(meeting => {
            // Skip malformed meetings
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

            // Convert meeting end time to a comparable value
            const [endHours, endMinutes] = meeting.endTime.split(':').map(Number);
            const endTimeValue = endHours + (endMinutes / 60);

            // If current time is past the end time, don't show notification
            if (currentTimeValue >= endTimeValue) return;

            // Check if this room has an active booking that started AFTER this meeting ended
            // This implies someone already booked this room after it was freed
            const hasBookingAfterEnding = fetchedBookings.some(booking => {
              // Skip invalid bookings
              if (!booking || !booking.roomId || !booking.startTime || !booking.endTime) return false;

              // Only check the same room
              if (booking.roomId !== meeting.roomId) return false;

              // Only consider active bookings (not ended)
              if (booking.status === 'ended' || booking.endedEarly) return false;

              // Parse booking times
              try {
                // Parse booking start time 
                const [bookStartHours, bookStartMinutes] = booking.startTime.split(':').map(Number);
                const bookStartValue = bookStartHours + (bookStartMinutes / 60);

                // Parse booking end time
                const [bookEndHours, bookEndMinutes] = booking.endTime.split(':').map(Number);
                const bookEndValue = bookEndHours + (bookEndMinutes / 60);

                // Check if this booking is currently active
                const isCurrentlyActive = currentTimeValue >= bookStartValue && currentTimeValue < bookEndValue;

                // Check if the booking started after the meeting ended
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

                // Return true if: 
                // 1. booking is currently active AND
                // 2. booking started after this meeting ended
                return isCurrentlyActive && bookingStartTimestamp >= meetingEndTimestamp;
              } catch (e) {
                console.error("Error comparing booking times:", e);
                return false;
              }
            });

            // If the room has been booked after this meeting ended, don't show it as available
            if (hasBookingAfterEnding) return;

            // Only keep the most recent ended meeting for each room
            if (!uniqueRoomsMap.has(meeting.roomId) ||
              (meeting.endedAt && uniqueRoomsMap.get(meeting.roomId).endedAt &&
                meeting.endedAt.toDate() > uniqueRoomsMap.get(meeting.roomId).endedAt.toDate())) {
              uniqueRoomsMap.set(meeting.roomId, meeting);
            }
          });

          // Convert the map values to an array and sort by endedAt time (most recent first)
          const availableMeetings = Array.from(uniqueRoomsMap.values());

          // Sort safely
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

          // Only update state if the new data is different
          const currentIds = new Set(earlyEndedMeetings.map(m => m.id));
          const newIds = new Set(availableMeetings.map(m => m.id));

          // Check if arrays are different by comparing ids
          const needsUpdate =
            currentIds.size !== newIds.size ||
            availableMeetings.some(m => !currentIds.has(m.id)) ||
            earlyEndedMeetings.some(m => !newIds.has(m.id));

          if (needsUpdate) {
            console.log("Updating early ended meetings state - data has changed");
            setEarlyEndedMeetings(availableMeetings);
          } else {
            console.log("Skipping early ended meetings update - no change in data");
          }
        } catch (processingError) {
          console.error("Error processing ended meetings:", processingError);
          // Don't update state if there was an error processing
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
    // Initial fetch
    fetchBookingsAndNotifications();
    
    // Initial check for active bookings
    updateActiveBookings(getCurrentDateIST());

    // Set interval to refresh early ended meetings - with rate limiting
    const intervalId = setInterval(() => {
      debouncedFetch();
    }, 30000); // Every 30 seconds

    return () => clearInterval(intervalId);
  }, [selectedDate, currentUser, bookings]); // Added bookings dependency

  // Handle success states with separate effects to avoid unnecessary fetches
  useEffect(() => {
    if (bookingSuccess || endMeetingSuccess) {
      fetchBookingsAndNotifications();
    }
  }, [bookingSuccess, endMeetingSuccess]);

  const handleDateChange = (date) => {
    console.log("Date changed to:", date);
    setSelectedDate(date);
  };

  const handleBookRoom = async (bookingData) => {
    try {
      setLoading(true);
      console.log("Creating booking with data:", bookingData);

      const roomLocation = rooms.find(room => room.id === bookingData.roomId)?.location || 'Unknown location';
      console.log("Room location:", roomLocation);

      const booking = {
        ...bookingData,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: getCurrentDateIST().toISOString()
      };

      console.log("Final booking data to be saved:", booking);

      // Save booking to Firestore
      const bookingId = await createBooking(booking);
      console.log("Booking created with ID:", bookingId);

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

  // Format the current time in 12-hour format
  const formatTime = (date) => {
    const hours = date.getHours();
    const minutes = date.getMinutes();
    const ampm = hours >= 12 ? 'PM' : 'AM';
    const formattedHours = hours % 12 || 12;
    const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
    return `${formattedHours}:${formattedMinutes} ${ampm}`;
  };

  // Get room details from a room ID
  const getRoomNameById = (roomId) => {
    const room = rooms.find(r => r.id === roomId);
    return room ? room.name : 'Unknown Room';
  };

  // Format a time string to 12-hour format
  const formatTimeString = (timeString) => {
    const [hourStr, minuteStr] = timeString.split(':');
    const hour = parseInt(hourStr);
    const minute = parseInt(minuteStr || 0);

    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;

    return `${hour12}:${minute === 0 ? '00' : minute < 10 ? `0${minute}` : minute} ${ampm}`;
  };

  // Handle quick booking of a room that ended early - direct booking with original end time
  const handleQuickBookRoom = async (earlyEndedMeeting) => {
    try {
      setLoading(true);

      // Calculate time slots for booking
      const currentDate = getCurrentDateIST();
      const hours = currentDate.getHours().toString().padStart(2, '0');
      const minutes = currentDate.getMinutes().toString().padStart(2, '0');
      const startTime = `${hours}:${minutes}`;

      // Use the original end time of the meeting that ended early
      const endTime = earlyEndedMeeting.originalEndTime || earlyEndedMeeting.endTime;

      const roomLocation = rooms.find(room => room.id === earlyEndedMeeting.roomId)?.location || 'Unknown location';

      const bookingData = {
        roomId: earlyEndedMeeting.roomId,
        roomName: earlyEndedMeeting.roomName || getRoomNameById(earlyEndedMeeting.roomId),
        date: currentDate.toISOString().split('T')[0],
        startTime,
        endTime,
        purpose: `Quick booking after ${earlyEndedMeeting.userName}'s meeting ended early`,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: currentDate.toISOString(),
        status: 'active',
        isQuickBooking: true,  // Add a flag to clearly mark this as a quick booking
        replacesEndedMeetingId: earlyEndedMeeting.id, // Store the ID of the ended meeting that this booking replaces
        prevMeetingEndedBy: earlyEndedMeeting.endedBy // Track who ended the previous meeting
      };

      console.log("Creating booking with data:", bookingData);

      // Check if the meeting is still in the early ended meetings list
      // This prevents multiple people trying to book at the same time
      const stillAvailable = earlyEndedMeetings.some(m => m.id === earlyEndedMeeting.id);
      if (!stillAvailable) {
        throw new Error('This room has already been booked by someone else.');
      }

      await createBooking(bookingData);

      // Immediately refresh bookings after creating a new one
      const fetchedBookings = await getBookings(selectedDate);
      setBookings(fetchedBookings);

      // Remove this notification and any others for the same room
      setEarlyEndedMeetings(prev => prev.filter(m => m.roomId !== earlyEndedMeeting.roomId));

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

      // Get room location
      const roomLocation = rooms.find(room => room.id === selectedMeeting.roomId)?.location || 'Unknown location';

      // Check if the custom end time is valid
      // 1. Parse both times to compare them
      const [startHour, startMinute] = startTime.split(':').map(Number);
      const [endHour, endMinute] = customEndTime.split(':').map(Number);

      const startTimeValue = startHour + (startMinute / 60);
      const endTimeValue = endHour + (endMinute / 60);

      // 2. Ensure end time is after start time
      if (endTimeValue <= startTimeValue) {
        throw new Error('End time must be after start time');
      }

      const bookingData = {
        roomId: selectedMeeting.roomId,
        roomName: selectedMeeting.roomName || getRoomNameById(selectedMeeting.roomId),
        date: currentDate.toISOString().split('T')[0],
        startTime,
        endTime: customEndTime,
        purpose: `Custom booking after ${selectedMeeting.userName}'s meeting ended early`,
        userId: currentUser.uid,
        userName: currentUser.displayName,
        userEmail: currentUser.email,
        location: roomLocation,
        timezone: "IST",
        createdAtIST: currentDate.toISOString(),
        status: 'active',
        isQuickBooking: true,
        isCustomDuration: true,
        replacesEndedMeetingId: selectedMeeting.id, // Store the ID of the ended meeting that this booking replaces
        prevMeetingEndedBy: selectedMeeting.endedBy // Track who ended the previous meeting
      };

      console.log("Creating custom booking with data:", bookingData);

      // Check if the meeting is still in the early ended meetings list
      const stillAvailable = earlyEndedMeetings.some(m => m.id === selectedMeeting.id);
      if (!stillAvailable) {
        throw new Error('This room has already been booked by someone else.');
      }

      // Check for conflicts with existing bookings if extending beyond original time
      if (customEndTime !== selectedMeeting.endTime) {
        const originalEndParts = selectedMeeting.endTime.split(':').map(Number);
        const originalEndValue = originalEndParts[0] + (originalEndParts[1] / 60);

        // If we're extending past the original end time, check for conflicts
        if (endTimeValue > originalEndValue) {
          const todayBookings = bookings.filter(b =>
            b.date === currentDate.toISOString().split('T')[0] &&
            b.roomId === selectedMeeting.roomId &&
            b.status !== 'ended' &&
            !b.endedEarly
          );

          // Check for overlapping bookings
          const hasConflict = todayBookings.some(booking => {
            const [bookStartHour, bookStartMinute] = booking.startTime.split(':').map(Number);
            const bookStartValue = bookStartHour + (bookStartMinute / 60);

            // If a booking starts at or after the original end time but before our custom end time
            return bookStartValue >= originalEndValue && bookStartValue < endTimeValue;
          });

          if (hasConflict) {
            throw new Error('Cannot extend booking - there is another booking after the original end time');
          }
        }
      }

      await createBooking(bookingData);

      // Immediately refresh bookings after creating a new one
      const fetchedBookings = await getBookings(selectedDate);
      setBookings(fetchedBookings);

      // Remove this notification and any others for the same room
      setEarlyEndedMeetings(prev => prev.filter(m => m.roomId !== selectedMeeting.roomId));

      // Close the modal and clear selection
      setShowCustomBookingModal(false);
      setSelectedMeeting(null);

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

  // Generate time slot options for the custom booking modal
  const generateTimeSlotOptions = () => {
    if (!selectedMeeting) return [];

    const options = [];
    const currentDate = getCurrentDateIST();
    const currentHour = currentDate.getHours();
    const currentMinute = currentDate.getMinutes();

    // Generate time slots in 30-minute increments starting from the original end time
    const [originalEndHour, originalEndMinute] = selectedMeeting.endTime.split(':').map(Number);

    // Start with the original end time
    options.push({
      value: selectedMeeting.endTime,
      label: `${formatTimeString(selectedMeeting.endTime)} (Original)`
    });

    // Add additional time slots in 30-minute increments, up to 3 hours past original
    let hour = originalEndHour;
    let minute = originalEndMinute;

    // Add up to 6 additional slots (3 hours)
    for (let i = 0; i < 6; i++) {
      minute += 30;
      if (minute >= 60) {
        hour += 1;
        minute -= 60;
      }

      // Don't go past 11:30 PM
      if (hour >= 23 && minute >= 30) break;

      const timeValue = `${hour.toString().padStart(2, '0')}:${minute.toString().padStart(2, '0')}`;
      options.push({
        value: timeValue,
        label: formatTimeString(timeValue)
      });
    }

    return options;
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

  // Get the number of notifications to show
  const notificationsToShow = showAllNotifications ? earlyEndedMeetings : earlyEndedMeetings.slice(0, 2);

  // Format a date string to a readable format
  const formatDate = (dateString) => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', options);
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

      // Pass the current user ID to track who ended the meeting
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
      
      // Get today's date in ISO format
      const today = now.toISOString().split('T')[0];
      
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
        location: selectedRoom.location || 'Unknown location',
        timezone: "IST",
        createdAtIST: now.toISOString(),
        status: 'active',
        isQuickBooking: false,
        isRandomQuickBook: true // Use a different flag to identify random quick bookings
      };
      
      // Create the booking
      await createBooking(bookingData);
      
      // Refresh bookings
      await fetchBookingsAndNotifications();
      
      setBookingSuccess(true);
      setTimeout(() => setBookingSuccess(false), 3000);
      
    } catch (err) {
      console.error('Error with quick booking:', err);
      setError(err.message || 'Failed to quick book a room. Please try again.');
    } finally {
      setQuickBookLoading(false);
    }
  };

  return (
    <div className="container">
      {/* Include the custom styles */}
      <style>{datePickerStyles}</style>

      {/* Custom Booking Modal */}
      {showCustomBookingModal && selectedMeeting && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(28, 32, 38, 0.7)', // Dark black with opacity
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000,
        }}>
          <div style={{
            backgroundColor: '#FFFFFF', // White
            borderRadius: '8px',
            padding: '24px',
            width: '90%',
            maxWidth: '500px',
            boxShadow: '0 4px 8px rgba(28, 32, 38, 0.2)',
          }}>
            <h3 style={{ marginTop: 0, color: '#1C2026' }}>Customize Booking</h3>

            <p>
              <strong>{selectedMeeting.roomName}</strong> is available now until {formatTimeString(selectedMeeting.endTime)}.
            </p>

            <p>Would you like to extend the booking duration?</p>

            <div style={{ marginBottom: '20px' }}>
              <label style={{
                display: 'block',
                marginBottom: '8px',
                fontWeight: '500',
                color: '#1C2026' // Deep black
              }}>
                End Time:
              </label>

              <select
                value={customEndTime}
                onChange={(e) => setCustomEndTime(e.target.value)}
                style={{
                  width: '100%',
                  padding: '10px',
                  borderRadius: '4px',
                  border: '1px solid #9C9EA3', // Medium Gray
                  backgroundColor: '#F7FAFC', // Background Gray
                  color: '#1C2026', // Deep black
                  fontSize: '16px'
                }}
              >
                {generateTimeSlotOptions().map(option => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            <div style={{
              display: 'flex',
              justifyContent: 'flex-end',
              gap: '12px'
            }}>
              <button
                onClick={closeCustomBookingModal}
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#D8DCDF', // Light Gray
                  color: '#1C2026', // Deep black
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Cancel
              </button>

              <button
                onClick={handleCustomBookRoom}
                className="primary-btn"
                style={{
                  padding: '8px 16px',
                  backgroundColor: '#2FCCC0', // Mint Green
                  color: '#FFFFFF', // White
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontWeight: '500'
                }}
              >
                Book Room
              </button>
            </div>
          </div>
        </div>
      )}

      <div className="booking-container">
        <div className="booking-header" style={{ 
          display: 'flex', 
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <div>
            <h1>Book a room</h1>
            <p>Book a conference room at Laundryheap office for 30 minutes or more</p>
            <p><strong>All times are in Indian Standard Time (IST)</strong></p>
          </div>
          
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <button
              onClick={handleQuickBookRandomRoom}
              disabled={quickBookLoading}
              className="primary-btn"
              style={{
                backgroundColor: 'var(--primary-color)',
                color: 'white',
                border: 'none',
                padding: '14px 24px',
                borderRadius: '6px',
                fontWeight: '600',
                fontSize: '16px',
                cursor: quickBookLoading ? 'default' : 'pointer',
                opacity: quickBookLoading ? 0.7 : 1,
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <FaClock size={18} />
              {quickBookLoading ? 'Booking...' : 'Quick Book (30 min)'}
            </button>
            <p style={{ 
              fontSize: '13px', 
              color: '#666',
              marginTop: '8px',
              textAlign: 'center',
              maxWidth: '240px'
            }}>
              Instantly book the next available 30-minute slot in a random room
            </p>
          </div>
        </div>

        {/* Success message for ending a meeting early */}
        {endMeetingSuccess && (
          <div style={{
            backgroundColor: '#2FCCC0', // Mint Green
            color: '#FFFFFF', // White
            padding: '12px 16px',
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            Meeting ended successfully. The room is now available for others.
          </div>
        )}

        {/* Meetings in progress section */}
        {myActiveBookings.length > 0 && (
          <div style={{ marginBottom: '32px' }}>
            <div style={{
              display: 'flex',
              alignItems: 'center',
              marginBottom: '16px',
              backgroundColor: '#8AEBFF', // Sky blue
              padding: '12px 16px',
              borderRadius: '8px'
            }}>
              <h2 style={{ margin: 0, fontSize: '20px', color: '#1C2026' }}>Meetings in Progress</h2>
            </div>

            {myActiveBookings.map(booking => (
              <div key={booking.id} style={{
                backgroundColor: '#FFFFFF', // White
                borderRadius: '8px',
                padding: '16px',
                marginBottom: '16px',
                boxShadow: '0 2px 4px rgba(28, 32, 38, 0.1)'
              }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'flex-start',
                  marginBottom: '12px'
                }}>
                  <h3 style={{ margin: '0', fontSize: '18px', color: '#1C2026' }}>{booking.roomName}</h3>
                  <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
                    <button
                      className="primary-btn"
                      onClick={() => handleEndMeeting(booking.id)}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        gap: '4px',
                        padding: '6px 12px',
                        fontSize: '14px',
                        backgroundColor: '#2026B3', // Dark Blue
                        color: '#FFFFFF' // White
                      }}
                      title="End this meeting early"
                    >
                      <FaStopCircle size={14} />
                      End Meeting
                    </button>
                    <span style={{ 
                      fontSize: '12px',
                      color: '#585C62',
                      fontStyle: 'italic',
                      marginTop: '4px'
                    }}>
                      You can end your meeting early to free up the room
                    </span>
                  </div>
                </div>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    <FaClock color="#2FCCC0" /> {/* Mint Green */}
                    <span>
                      {formatDate(booking.date)} • {formatTimeString(booking.startTime)} - {formatTimeString(booking.endTime)}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Early ended meeting notifications */}
        {earlyEndedMeetings.length > 0 && (
          <div style={{ marginBottom: '24px' }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '12px'
            }}>
              <h3 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '8px' }}>
                <FaBell style={{ color: '#FF9800' }} />
                Recently Freed Rooms
              </h3>
              {earlyEndedMeetings.length > 2 && (
                <button
                  onClick={toggleNotifications}
                  style={{
                    background: 'none',
                    border: 'none',
                    color: 'var(--primary-color)',
                    cursor: 'pointer',
                    fontWeight: '500'
                  }}
                >
                  {showAllNotifications ? 'Show Less' : `Show All (${earlyEndedMeetings.length})`}
                </button>
              )}
            </div>

            {notificationsToShow.map(meeting => (
              <div key={meeting.id} style={{
                backgroundColor: '#FFF5AE', // Light Yellow
                padding: '12px 16px',
                marginBottom: '8px',
                borderRadius: '4px',
                border: '1px solid #FFE5AE', // Lighter version of Light Yellow
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <p style={{ margin: '0 0 4px 0', fontWeight: '500', color: '#1C2026' }}>
                    {meeting.roomName} is now available!
                  </p>
                  <p style={{ margin: '0', fontSize: '14px', color: '#585C62' }}> {/* Dark Gray */}
                    {meeting.userName} ended their meeting early. Available until {formatTime(new Date(`2000-01-01T${meeting.endTime}`))}
                  </p>
                </div>
                <div style={{ display: 'flex', gap: '8px' }}>
                  <button
                    onClick={() => showCustomBookingOptions(meeting)}
                    className="secondary-btn"
                    style={{
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '8px 12px',
                      backgroundColor: '#FFFFFF', // White
                      border: '1px solid #2FCCC0', // Mint Green
                      color: '#2FCCC0', // Mint Green
                      borderRadius: '4px'
                    }}
                  >
                    Customize
                  </button>
                  <button
                    onClick={() => handleQuickBookRoom(meeting)}
                    className="primary-btn"
                    style={{
                      whiteSpace: 'nowrap',
                      display: 'flex',
                      alignItems: 'center',
                      gap: '4px',
                      padding: '8px 12px',
                      backgroundColor: '#2FCCC0', // Mint Green
                      color: '#FFFFFF', // White
                      border: 'none',
                      borderRadius: '4px'
                    }}
                  >
                    Book Now
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {bookingSuccess && (
          <div style={{
            backgroundColor: '#2FCCC0', // Mint Green  
            color: '#FFFFFF', // White
            padding: '12px 16px',
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            Room booked successfully!
          </div>
        )}

        {error && (
          <div style={{
            backgroundColor: '#D75872', // Red alert
            color: '#FFFFFF', // White
            padding: '12px 16px',
            borderRadius: '4px',
            marginBottom: '24px',
            textAlign: 'center'
          }}>
            {error}
          </div>
        )}

        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          marginBottom: '24px',
          alignItems: 'center'
        }}>
          <div style={{ width: '230px' }}>
            <div className="custom-datepicker-wrapper">
              <span className="custom-datepicker-icon">
                <FaCalendarAlt style={{ color: '#4285F4', fontSize: '24px' }} />
              </span>
              <DatePicker
                selected={selectedDate}
                onChange={handleDateChange}
                minDate={new Date()}
                className="form-input"
                dateFormat="do MMMM, yyyy"
              />
              <span className="custom-datepicker-arrow">
                <FaChevronRight style={{ color: '#4285F4', fontSize: '16px', paddingTop: '2px' }} />
              </span>
            </div>
          </div>

          <div style={{
            backgroundColor: '#93ECE5',
            color: 'black',
            padding: '12px 20px',
            borderRadius: '8px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.05)',
            border: '1px solid #7de2da'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FaClock size={18} style={{ color: 'black' }} />
              <span style={{ fontSize: '14px' }}>Current Time (IST):</span>
            </div>
            <span style={{ 
              fontSize: '18px', 
              fontWeight: '600',
              color: 'black',
              letterSpacing: '0.5px'
            }}>
              {formatTime(currentTimeIST)}
            </span>
          </div>
        </div>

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
    </div>
  );
};

export default Home; 