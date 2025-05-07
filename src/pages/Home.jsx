import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import RoomCard from '../components/RoomCard.jsx';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';
import { FaCalendarAlt, FaChevronRight } from 'react-icons/fa';
import roomData from '../data/roomData.js';
import { getBookings, createBooking } from '../services/firebase';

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

  // Fetch bookings for selected date from Firestore
  useEffect(() => {
    const fetchBookings = async () => {
      try {
        setLoading(true);
        const fetchedBookings = await getBookings(selectedDate);
        setBookings(fetchedBookings);
        setError(null);
      } catch (err) {
        console.error('Error fetching bookings:', err);
        setError('Failed to load bookings. Please try again.');
      } finally {
        setLoading(false);
      }
    };

    fetchBookings();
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