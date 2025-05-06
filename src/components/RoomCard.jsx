import { useState, useEffect } from 'react';
import { FaUsers, FaTv, FaVideo, FaChalkboard } from 'react-icons/fa';
import TimeSlots from './TimeSlots.jsx';
import { FEATURE_TYPES } from '../types/roomTypes.js';
import { getBookings } from '../services/firebase';

const RoomCard = ({ room, date, currentTimeIST, bookings, onBookRoom }) => {
  const [selectedTime, setSelectedTime] = useState(null);
  const [bookingPurpose, setBookingPurpose] = useState('');
  const [isBooking, setIsBooking] = useState(false);
  const [hasAvailableSlots, setHasAvailableSlots] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  
  // Check if the date is April 21, 2025 for special handling
  const isApril212025 = 
    date.getFullYear() === 2025 && 
    date.getMonth() === 3 && // April is month 3 (0-indexed)
    date.getDate() === 21;
  
  // For April 21, 2025, force hasAvailableSlots to true
  useEffect(() => {
    if (isApril212025) {
      setHasAvailableSlots(true);
    }
  }, [isApril212025, date]);
  
  const handleTimeSelect = (timeRange) => {
    setSelectedTime(timeRange);
    // No longer clearing booking error on time selection, to make error persist
  };
  
  const handleBookRoom = async () => {
    if (!selectedTime) return;
    
    try {
      // Fetch latest bookings from firebase before confirming
      const latestBookings = await getBookings(date);
      
      // Check if time slot is still available and get conflicting booking if any
      const conflictResult = checkTimeConflict(latestBookings, selectedTime);
      
      if (conflictResult.hasConflict) {
        const bookerName = conflictResult.bookedBy || 'someone';
        setBookingError(`This time slot is already booked by ${bookerName}. Please choose another time.`);
        return;
      }
      
      // If time slot is available, proceed with booking
      onBookRoom({
        roomId: room.id,
        roomName: room.name,
        date: date.toISOString().split('T')[0],
        startTime: selectedTime.startTime,
        endTime: selectedTime.endTime,
        purpose: bookingPurpose,
      });
      
      // Reset form
      setSelectedTime(null);
      setBookingPurpose('');
      setIsBooking(false);
      // Do not clear booking error - it will persist until refresh
    } catch (error) {
      console.error("Error checking booking availability:", error);
      setBookingError("Could not verify booking availability. Please try again.");
    }
  };
  
  // Function to check if there's a time conflict with existing bookings
  const checkTimeConflict = (latestBookings, timeSlot) => {
    // Filter bookings for this room and date
    const relevantBookings = latestBookings.filter(b => 
      b.roomId === room.id && b.date === date.toISOString().split('T')[0]
    );
    
    if (relevantBookings.length === 0) return { hasConflict: false };
    
    // Parse selected time slot
    const selStartHour = parseInt(timeSlot.startTime.split(':')[0]);
    const selStartMinute = parseInt(timeSlot.startTime.split(':')[1]) || 0;
    const selEndHour = parseInt(timeSlot.endTime.split(':')[0]);
    const selEndMinute = parseInt(timeSlot.endTime.split(':')[1]) || 0;
    
    const selStart = selStartHour + (selStartMinute / 60);
    const selEnd = selEndHour + (selEndMinute / 60);
    
    // Check if any existing booking overlaps with selected time
    for (const booking of relevantBookings) {
      const bookStartHour = parseInt(booking.startTime.split(':')[0]);
      const bookStartMinute = parseInt(booking.startTime.split(':')[1]) || 0;
      const bookEndHour = parseInt(booking.endTime.split(':')[0]);
      const bookEndMinute = parseInt(booking.endTime.split(':')[1]) || 0;
      
      const bookStart = bookStartHour + (bookStartMinute / 60);
      const bookEnd = bookEndHour + (bookEndMinute / 60);
      
      // Check for overlap
      if (selStart < bookEnd && selEnd > bookStart) {
        return { 
          hasConflict: true, 
          bookedBy: booking.userName 
        };
      }
    }
    
    return { hasConflict: false };
  };
  
  // Effect to clear error when date changes (which is like a page refresh for the room)
  useEffect(() => {
    setBookingError(null);
  }, [date]);
  
  // Callback to check if any slots are available
  const handleSlotsAvailability = (hasAvailable) => {
    // For April 21, 2025, always make slots available
    if (isApril212025) {
      setHasAvailableSlots(true);
    } else {
      setHasAvailableSlots(hasAvailable);
    }
  };
  
  const getFeatureIcon = (feature) => {
    switch (feature.type) {
      case FEATURE_TYPES.CAPACITY:
        return <FaUsers />;
      case FEATURE_TYPES.TV:
        return <FaTv />;
      case FEATURE_TYPES.VIDEO:
        return <FaVideo />;
      case FEATURE_TYPES.WHITEBOARD:
        return <FaChalkboard />;
      default:
        return null;
    }
  };
  
  // Filter bookings for the current date and room
  // For April 21, 2025, we still want to show existing bookings
  const filteredBookings = bookings.filter(b => 
    b.roomId === room.id && b.date === date.toISOString().split('T')[0]
  );
  
  return (
    <div style={{
      border: '1px solid #e0e0e0',
      borderRadius: '8px',
      overflow: 'hidden',
      backgroundColor: 'white',
      marginBottom: '16px'
    }}>
      <div style={{
        display: 'flex',
        alignItems: 'center',
        padding: '16px'
      }}>
        <div style={{
          minWidth: '200px',
          height: '120px',
          marginRight: '16px'
        }}>
          <img 
            src={room.imageUrl} 
            alt={room.name} 
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              borderRadius: '4px'
            }}
          />
        </div>
        
        <div style={{ flex: 1 }}>
          <h3 style={{ 
            fontSize: '18px',
            fontWeight: '600',
            margin: '0 0 4px 0'
          }}>{room.name}</h3>
          
          <p style={{ 
            fontSize: '14px',
            color: '#666',
            margin: '0 0 12px 0'
          }}>{room.location}</p>
          
          <div style={{ 
            display: 'flex',
            gap: '16px',
            margin: '0 0 12px 0'
          }}>
            {room.features.map((feature, index) => (
              <div key={index} style={{ 
                display: 'flex',
                alignItems: 'center',
                fontSize: '14px',
                color: '#444'
              }}>
                <span style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: '20px',
                  marginRight: '4px',
                  color: '#666'
                }}>
                  {getFeatureIcon(feature)}
                </span>
                <span>{feature.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
      
      <TimeSlots
        roomId={room.id}
        date={date}
        currentTimeIST={currentTimeIST}
        bookings={filteredBookings}
        onSlotSelect={handleTimeSelect}
        onAvailabilityCheck={handleSlotsAvailability}
      />
      
      {bookingError && (
        <div style={{
          backgroundColor: '#ffebee',
          color: '#d32f2f',
          padding: '8px 16px',
          margin: '0 16px 16px',
          borderRadius: '4px',
          fontSize: '14px'
        }}>
          {bookingError}
        </div>
      )}
      
      {!isBooking ? (
        <div style={{ padding: '16px' }}>
          <button 
            className="primary-btn" 
            style={{ 
              width: '100%',
              opacity: selectedTime ? 1 : 0.6
            }}
            onClick={() => setIsBooking(true)}
            disabled={!selectedTime}
          >
            Book This Room
          </button>
        </div>
      ) : (
        <div style={{ padding: '16px' }}>
          <div className="form-group">
            <label className="form-label">Booking Purpose</label>
            <input
              type="text"
              className="form-input"
              placeholder="e.g., Team Meeting, Interview, etc."
              value={bookingPurpose}
              onChange={(e) => setBookingPurpose(e.target.value)}
            />
          </div>
          
          <div style={{ display: 'flex', gap: '8px', marginTop: '16px' }}>
            <button 
              className="secondary-btn" 
              style={{ flex: 1 }}
              onClick={() => setIsBooking(false)}
            >
              Cancel
            </button>
            <button 
              className="primary-btn" 
              style={{ flex: 1 }}
              onClick={handleBookRoom}
              disabled={!selectedTime}
            >
              Confirm Booking
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default RoomCard; 