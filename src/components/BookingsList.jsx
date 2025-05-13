import React, { useContext } from 'react';
import { AuthContext } from '../contexts/AuthContext';
import { formatTimeForDisplay } from '../utils/formatTimeForDisplay';
import { FaInfoCircle } from 'react-icons/fa';
import '../styles/BookingCard.css';

const BookingCard = ({ booking, onEndMeeting }) => {
  const {
    startTime,
    endTime,
    roomName,
    userName,
    purpose,
    status,
    endedEarly,
    endedBy,
    isQuickBooking,
    replacesEndedMeetingId,
    prevMeetingEndedBy
  } = booking;

  const formattedStartTime = formatTimeForDisplay(startTime);
  const formattedEndTime = formatTimeForDisplay(endTime);
  
  const { currentUser } = useContext(AuthContext);
  
  const isCurrentUserBooking = currentUser && currentUser.uid === booking.userId;
  
  // Determine if meeting can be ended
  const canEndMeeting = status === 'active' && !endedEarly && isCurrentUserBooking;

  return (
    <div className={`booking-card ${endedEarly ? 'ended-early' : ''} ${status === 'cancelled' ? 'cancelled' : ''}`}>
      <div className="booking-card-header">
        <h3>{roomName}</h3>
        <span className="booking-time">{formattedStartTime} - {formattedEndTime}</span>
      </div>
      
      <div className="booking-details">
        <p><strong>Booked by:</strong> {userName}</p>
        <p><strong>Purpose:</strong> {purpose}</p>
        
        {endedEarly && (
          <p className="ended-early-info">
            <strong>Ended early by:</strong> {endedBy || 'Unknown user'}
          </p>
        )}
        
        {status === 'cancelled' && (
          <p className="cancelled-info">
            <strong>Cancelled by:</strong> {booking.cancelledBy || 'Unknown user'}
          </p>
        )}

        {isQuickBooking && replacesEndedMeetingId && (
          <p className="quick-booking-info">
            <FaInfoCircle />
            <span>
              <strong>Note:</strong> This meeting uses time from a previous meeting that was 
              {prevMeetingEndedBy ? ` ended early by ${prevMeetingEndedBy}` : ' ended early'}
            </span>
          </p>
        )}
      </div>
      
      {canEndMeeting && (
        <button 
          className="end-meeting-button" 
          onClick={() => onEndMeeting(booking)}
        >
          End Meeting Early
        </button>
      )}
    </div>
  );
};

export default BookingCard; 