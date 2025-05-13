import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import RoomCard from '../components/RoomCard.jsx';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FaCalendarAlt, FaChevronRight, FaBell } from 'react-icons/fa';
import roomData from '../data/roomData.js';
import { getBookings, createBooking, getEarlyEndedMeetings } from '../services/firebase';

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

const Home = () => {
  const { currentUser } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [selectedDate, setSelectedDate] = useState(getCurrentDateIST());
  const [currentTimeIST, setCurrentTimeIST] = useState(getCurrentDateIST());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [bookingSuccess, setBookingSuccess] = useState(false);
  const [earlyEndedMeetings, setEarlyEndedMeetings] = useState([]);
  const [showAllNotifications, setShowAllNotifications] = useState(false);

  // Update current time every minute
  useEffect(() => {
    // Update once immediately
    setCurrentTimeIST(getCurrentDateIST());
    
    // Then set up the interval
    const intervalId = setInterval(() => {
      const newTimeIST = getCurrentDateIST();
      setCurrentTimeIST(newTimeIST);
    }, 60000); // 60000 ms = 1 minute
    
    return () => clearInterval(intervalId);
  }, []);

  // Set rooms data from external file
  useEffect(() => {
    setRooms(roomData);
  }, []);

  // Fetch bookings for selected date and early ended meetings
  useEffect(() => {
    const fetchBookingsAndNotifications = async () => {
      try {
        setLoading(true);
        
        // Fetch regular bookings
        const fetchedBookings = await getBookings(selectedDate);
        setBookings(fetchedBookings);
        
        // Fetch early ended meetings for today only
        const today = getCurrentDateIST();
        if (selectedDate.toDateString() === today.toDateString()) {
          const endedMeetings = await getEarlyEndedMeetings(today);
          
          // Filter to show only recent endings (within last 30 minutes)
          const thirtyMinutesAgo = new Date(today.getTime() - 30 * 60 * 1000);
          
          // Filter to remove meetings where the room has been rebooked
          const availableMeetings = endedMeetings.filter(meeting => {
            // Check if meeting ended recently
            const isRecent = meeting.endedAt && 
                            typeof meeting.endedAt.toDate === 'function' && 
                            meeting.endedAt.toDate() > thirtyMinutesAgo;
            
            if (!isRecent) return false;
            
            // Check if someone has already booked this room for the current time
            const currentTime = getCurrentDateIST();
            const hours = currentTime.getHours();
            const minutes = currentTime.getMinutes();
            const currentTimeValue = hours + (minutes / 60);
            
            // Convert meeting end time to a comparable value
            const [endHours, endMinutes] = meeting.endTime.split(':').map(Number);
            const endTimeValue = endHours + (endMinutes / 60);
            
            // If current time is past the end time, don't show notification
            if (currentTimeValue >= endTimeValue) return false;
            
            // Check if this room has been booked for the current time
            const conflictingBooking = fetchedBookings.find(booking => {
              if (booking.roomId !== meeting.roomId || booking.status === 'ended') return false;
              
              const [bookStartHours, bookStartMinutes] = booking.startTime.split(':').map(Number);
              const [bookEndHours, bookEndMinutes] = booking.endTime.split(':').map(Number);
              
              const bookStartValue = bookStartHours + (bookStartMinutes / 60);
              const bookEndValue = bookEndHours + (bookEndMinutes / 60);
              
              // Check if current time falls within a booking's time range
              return currentTimeValue >= bookStartValue && currentTimeValue < bookEndValue;
            });
            
            // Show notification if there's no conflicting booking
            return !conflictingBooking;
          });
          
          setEarlyEndedMeetings(availableMeetings);
        } else {
          setEarlyEndedMeetings([]);
        }
        
        setError(null);
      } catch (err) {
        console.error('Error fetching bookings:', err);
        setError('Failed to load bookings. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchBookingsAndNotifications();
    
    // Set interval to refresh early ended meetings
    const intervalId = setInterval(() => {
      fetchBookingsAndNotifications();
    }, 30000); // Refresh every 30 seconds (changed from 60000)
    
    return () => clearInterval(intervalId);
  }, [selectedDate, bookingSuccess]);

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
  
  // Handle quick booking of a room that ended early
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
        isQuickBooking: true  // Add a flag to clearly mark this as a quick booking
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
  
  // Toggle showing all notifications
  const toggleNotifications = () => {
    setShowAllNotifications(prev => !prev);
  };
  
  // Get the number of notifications to show
  const notificationsToShow = showAllNotifications ? earlyEndedMeetings : earlyEndedMeetings.slice(0, 2);

  return (
    <div className="container">
      {/* Include the custom styles */}
      <style>{datePickerStyles}</style>
      
      <div className="booking-container">
        <div className="booking-header">
          <h1>Book a room</h1>
          <p>Book a conference room at Laundryheap office for 30 minutes or more</p>
          <p><strong>All times are in Indian Standard Time (IST)</strong></p>
        </div>
        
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
                backgroundColor: '#FFF8E1',
                padding: '12px 16px',
                marginBottom: '8px',
                borderRadius: '4px',
                border: '1px solid #FFE082',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center'
              }}>
                <div>
                  <p style={{ margin: '0 0 4px 0', fontWeight: '500' }}>
                    {meeting.roomName} is now available!
                  </p>
                  <p style={{ margin: '0', fontSize: '14px', color: '#666' }}>
                    {meeting.userName} ended their meeting early. Available until {formatTime(new Date(`2000-01-01T${meeting.endTime}`))}
                  </p>
                </div>
                <button
                  onClick={() => handleQuickBookRoom(meeting)}
                  className="primary-btn"
                  style={{
                    whiteSpace: 'nowrap',
                    display: 'flex',
                    alignItems: 'center',
                    gap: '6px',
                    padding: '8px 16px',
                    backgroundColor: '#4CAF50'
                  }}
                >
                  Book Now
                </button>
              </div>
            ))}
          </div>
        )}
        
        {bookingSuccess && (
          <div style={{ 
            backgroundColor: 'var(--success)', 
            color: 'white', 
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
            padding: '8px 16px',
            borderRadius: '4px',
            fontWeight: '500',
            display: 'flex',
            alignItems: 'center',
            gap: '6px'
          }}>
            <span>Current Time (IST):</span>
            <span>{formatTime(currentTimeIST)}</span>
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