import { useState, useEffect } from 'react';
import { FaUsers, FaTv, FaVideo, FaChalkboard, FaMapMarkerAlt, FaClock, FaCheckCircle } from 'react-icons/fa';
import TimeSlots from './TimeSlots.jsx';
import { FEATURE_TYPES } from '../types/roomTypes.js';
import { getBookings } from '../services/firebase';

const RoomCard = ({ room, date, currentTimeIST, bookings, freedSlots, onBookRoom, archivedBookings = [] }) => {
  const [selectedTime, setSelectedTime] = useState(null);
  const [bookingPurpose, setBookingPurpose] = useState('');
  const [hasAvailableSlots, setHasAvailableSlots] = useState(false);
  const [bookingError, setBookingError] = useState(null);
  const [availabilityStatus, setAvailabilityStatus] = useState('checking');
  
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
  
  // Check if the date is April 21, 2025 for special handling
  const isApril212025 = 
    date.getFullYear() === 2025 && 
    date.getMonth() === 3 && // April is month 3 (0-indexed)
    date.getDate() === 21;
  
  // Simplified availability calculation - only Available or In Use
  const calculateAvailabilityStatus = () => {
    const currentDate = new Date();
    const selectedDate = new Date(date);
    const currentTime = new Date(currentTimeIST);
    
    // Set dates to midnight for comparison
    const today = new Date(currentDate);
    today.setHours(0, 0, 0, 0);
    const targetDate = new Date(selectedDate);
    targetDate.setHours(0, 0, 0, 0);
    
    // If date is in the past, show as available (for booking purposes)
    if (targetDate < today) {
      return {
        status: 'available',
        message: 'Available',
        icon: FaCheckCircle,
        className: 'available-badge'
      };
    }
    
    // Filter bookings for this room and date
    const filteredBookings = bookings.filter(b => 
      b.roomId === room.id && b.date === getISTDateString(date)
    );
    
    // Check if room is currently in use
    const now = new Date(currentTime);
    const currentHour = now.getHours();
    const currentMinute = now.getMinutes();
    const currentTimeDecimal = currentHour + (currentMinute / 60);
    
    // Check if any booking is currently active
    const activeBooking = filteredBookings.find(booking => {
      if (booking.status === 'ended' || booking.endedEarly) return false;
      
      const startHour = parseInt(booking.startTime.split(':')[0]);
      const startMinute = parseInt(booking.startTime.split(':')[1]) || 0;
      const endHour = parseInt(booking.endTime.split(':')[0]);
      const endMinute = parseInt(booking.endTime.split(':')[1]) || 0;
      
      const startTimeDecimal = startHour + (startMinute / 60);
      const endTimeDecimal = endHour + (endMinute / 60);
      
      return currentTimeDecimal >= startTimeDecimal && currentTimeDecimal < endTimeDecimal;
    });
    
    if (activeBooking) {
      return {
        status: 'occupied',
        message: 'In Use',
        icon: FaClock,
        className: 'occupied-badge'
      };
    }
    
    // If not currently in use, show as available
    return {
      status: 'available',
      message: 'Available',
      icon: FaCheckCircle,
      className: 'available-badge'
    };
  };
  
  // Update availability status when bookings or date changes
  useEffect(() => {
    const availability = calculateAvailabilityStatus();
    setAvailabilityStatus(availability);
    
    // For April 21, 2025, force availability
    if (isApril212025) {
      setAvailabilityStatus({
        status: 'available',
        message: 'Available',
        icon: FaCheckCircle,
        className: 'available-badge'
      });
      setHasAvailableSlots(true);
    } else {
      setHasAvailableSlots(availability.status === 'available');
    }
  }, [bookings, date, currentTimeIST, isApril212025]);
  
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
        date: getISTDateString(date),
        startTime: selectedTime.startTime,
        endTime: selectedTime.endTime,
        purpose: bookingPurpose,
      });
      
      // Reset form
      setSelectedTime(null);
      setBookingPurpose('');
      // Do not clear booking error - it will persist until refresh
    } catch (error) {
      console.error("Error checking booking availability:", error);
      setBookingError("Could not verify booking availability. Please try again.");
    }
  };
  
  // Function to check if there's a time conflict with existing bookings
  const checkTimeConflict = (latestBookings, timeSlot) => {
    // Filter bookings for this room and date, excluding ended meetings
    const relevantBookings = latestBookings.filter(b => 
      b.roomId === room.id && 
      b.date === getISTDateString(date) &&
      b.status !== 'ended' && 
      !b.endedEarly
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
      if (hasAvailableSlots !== true) {
        setHasAvailableSlots(true);
      }
    } else {
      if (hasAvailableSlots !== hasAvailable) {
        setHasAvailableSlots(hasAvailable);
      }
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
    b.roomId === room.id && b.date === getISTDateString(date)
  );
  
  // Get the current availability status
  const currentAvailability = typeof availabilityStatus === 'object' ? availabilityStatus : {
    status: 'checking',
    message: 'Checking...',
    icon: FaClock,
    className: 'checking-badge'
  };
  
  const StatusIcon = currentAvailability.icon;
  
  return (
    <div className="room-card fade-in">
      <div className="room-card-content">
        <div className="room-image-container">
          <img 
            src={room.imageUrl} 
            alt={room.name} 
            className="room-image"
          />
          <div className="room-image-overlay">
            <div className="availability-indicator">
              <span className={currentAvailability.className}>
                <StatusIcon />
                {currentAvailability.message}
              </span>
            </div>
          </div>
        </div>
        
        <div className="room-details">
          <div className="room-header">
            <h3 className="room-name">{room.name}</h3>
            <div className="room-location">
              <FaMapMarkerAlt />
              <span>{room.location}</span>
            </div>
          </div>
          
          <div className="room-features">
            {room.features.map((feature, index) => (
              <div key={index} className="feature">
                {getFeatureIcon(feature)}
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
        onBookRoom={handleBookRoom}
        freedSlots={freedSlots}
        archivedBookings={archivedBookings}
      />
      
      {bookingError && (
        <div className="booking-error-message fade-in">
          <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 16 16">
            <path d="M8.982 1.566a1.13 1.13 0 0 0-1.96 0L.165 13.233c-.457.778.091 1.767.98 1.767h13.713c.889 0 1.438-.99.98-1.767L8.982 1.566zM8 5c.535 0 .954.462.9.995l-.35 3.507a.552.552 0 0 1-1.1 0L7.1 5.995A.905.905 0 0 1 8 5zm.002 6a1 1 0 1 1 0 2 1 1 0 0 1 0-2z"/>
          </svg>
          <span>{bookingError}</span>
        </div>
      )}
    </div>
  );
};

export default RoomCard;
