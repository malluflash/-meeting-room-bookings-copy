import React from 'react';
import { FaClock, FaStopCircle } from 'react-icons/fa';
import { formatDate } from '../../utils/date/dateUtils';
import { formatTimeString } from '../../utils/time/timeUtils';

const ActiveMeetings = ({ myActiveBookings, onEndMeeting }) => {
  if (myActiveBookings.length === 0) {
    return null;
  }

  return (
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
                onClick={() => onEndMeeting(booking.id)}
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
                {booking.releasedSlotStartTime && (
                  <span style={{ fontSize: '12px', color: '#666', fontStyle: 'italic' }}>
                    {' '}(slots will be released from {formatTimeString(booking.releasedSlotStartTime)})
                  </span>
                )}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
};

export default ActiveMeetings; 