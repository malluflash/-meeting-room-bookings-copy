import { FaClock, FaMapMarkerAlt, FaTrash, FaInfoCircle } from 'react-icons/fa';

const BookingItem = ({ booking, onCancel }) => {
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
          </span>
        </div>
      </div>
      
      {!booking.canCancel && (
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
    </div>
  );
};

export default BookingItem; 