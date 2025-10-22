import React from 'react';
import { FaBell, FaInfoCircle } from 'react-icons/fa';
import { formatTime } from '../../utils/time/timeUtils';

const RecentlyFreedRooms = ({ 
  earlyEndedMeetings, 
  showAllNotifications, 
  onToggleNotifications, 
  onQuickBook, 
  onCustomizeBooking 
}) => {
  if (earlyEndedMeetings.length === 0) {
    return null;
  }

  // Get the number of notifications to show
  const notificationsToShow = showAllNotifications 
    ? earlyEndedMeetings 
    : earlyEndedMeetings.slice(0, 2);

  return (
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
            onClick={onToggleNotifications}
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
              {meeting.userName} ended their meeting early. 
              {meeting.releasedSlotStartTime ? 
                ` Slots available from ${formatTime(new Date(`2000-01-01T${meeting.releasedSlotStartTime}`))} until ${formatTime(new Date(`2000-01-01T${meeting.endTime}`))}` :
                ` Available until ${formatTime(new Date(`2000-01-01T${meeting.endTime}`))}`
              }
            </p>
          </div>
          <div style={{ display: 'flex', gap: '8px' }}>
            <button
              onClick={() => onCustomizeBooking(meeting)}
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
              onClick={() => onQuickBook(meeting)}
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
  );
};

export default RecentlyFreedRooms; 