import { FaClock, FaMapMarkerAlt, FaTrash, FaInfoCircle, FaStopCircle } from 'react-icons/fa';

const BookingItem = ({ booking, onCancel, onEndMeeting }) => {
  const formatDate = (dateString) => {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', options);
  };
  
  const formatTime = (timeString) => {
    const [hourStr, minuteStr] = timeString.split(':');
    const hour = parseInt(hourStr);
    const minute = parseInt(minuteStr || 0);
    
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    
    return `${hour12}:${minute === 0 ? '00' : minute} ${ampm}`;
  };
  
  // A booking can be ended early if:
  // 1. It is active (not in the past)
  // 2. It has already started (can't cancel)
  // 3. It's not already ended
  // 4. It's not a "quick booking" that came from an ended meeting
  const isQuickBookingAfterEnded = 
    (booking.isQuickBooking === true && !booking.isRandomQuickBook) || 
    (booking.replacesEndedMeetingId) || 
    (booking.purpose && booking.purpose.toLowerCase().includes('meeting ended early'));
  
  const canEndEarly = booking.isActive && 
                     !booking.canCancel && 
                     !booking.endedEarly && 
                     booking.status !== 'ended' &&
                     !isQuickBookingAfterEnded;
  
  // Show different message if meeting was ended early by this user
  const wasEndedEarly = booking.endedEarly || booking.status === 'ended';
  
  return (
    <div className="booking-item" style={{
      backgroundColor: 'white',
      borderRadius: '8px',
      boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
      padding: '16px',
      marginBottom: '16px'
    }}>
      <div style={{ 
        display: 'flex', 
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        marginBottom: '12px'
      }}>
        <h3 style={{ margin: '0', fontSize: '18px' }}>{booking.roomName}</h3>
        <div style={{ display: 'flex', gap: '8px' }}>
          {canEndEarly && (
            <button 
              className="primary-btn"
              onClick={() => onEndMeeting(booking.id)}
              style={{ 
                display: 'flex', 
                alignItems: 'center', 
                gap: '4px',
                padding: '6px 12px',
                fontSize: '14px',
                backgroundColor: '#1E88E5'
              }}
              title="End this meeting early"
            >
              <FaStopCircle size={14} />
              End Meeting
            </button>
          )}
          <button 
            className={booking.canCancel ? "danger-btn" : "secondary-btn"}
            onClick={() => onCancel(booking.id)}
            disabled={!booking.canCancel}
            style={{ 
              display: 'flex', 
              alignItems: 'center', 
              gap: '4px',
              padding: '6px 12px',
              fontSize: '14px',
              opacity: booking.canCancel ? 1 : 0.6,
              cursor: booking.canCancel ? 'pointer' : 'not-allowed'
            }}
            title={!booking.canCancel ? "Cannot cancel bookings that have already started" : "Cancel this booking"}
          >
            <FaTrash size={14} />
            Cancel
          </button>
        </div>
      </div>
      
      <p style={{ 
        margin: '0 0 12px 0', 
        color: 'var(--text-light)',
        fontStyle: 'italic'
      }}>
        {booking.purpose}
      </p>
      
      <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FaMapMarkerAlt color="var(--primary-color)" />
          <span>{booking.location || 'Laundryheap Office'}</span>
        </div>
        
        <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
          <FaClock color="var(--primary-color)" />
          <span>
            {formatDate(booking.date)} • {formatTime(booking.startTime)} - {formatTime(booking.endTime)}
            {wasEndedEarly && booking.actualEndTime && ` (ended early at ${formatTime(booking.actualEndTime)})`}
          </span>
        </div>
      </div>
      
      {!booking.canCancel && !canEndEarly && !wasEndedEarly && !isQuickBookingAfterEnded && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#f8f9fa',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#666',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <FaInfoCircle />
          <span>Cancellation not allowed once the booking time has started.</span>
        </div>
      )}
      
      {canEndEarly && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#e3f2fd',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#1565C0',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <FaInfoCircle />
          <span>You can end your meeting early to free up the room for others.</span>
        </div>
      )}
      
      {wasEndedEarly && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#e8f5e9',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#2E7D32',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <FaInfoCircle />
          <span>This meeting was ended early and the room was made available for others.</span>
        </div>
      )}
      
      {isQuickBookingAfterEnded && !wasEndedEarly && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#fff3e0',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#e65100',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <FaInfoCircle />
          <span>This booking was created after someone ended their meeting early.</span>
        </div>
      )}

      {booking.isRandomQuickBook && !wasEndedEarly && (
        <div style={{
          marginTop: '12px',
          padding: '8px 12px',
          backgroundColor: '#e0f7fa',
          borderRadius: '4px',
          fontSize: '14px',
          color: '#0097a7',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <FaInfoCircle />
          <span>This is a quick booking created using the "Quick Book" button.</span>
        </div>
      )}
    </div>
  );
};

export default BookingItem; 