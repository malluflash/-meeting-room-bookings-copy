import React, { useState, useEffect } from 'react';

const TimeZoneDisplay = () => {
  const [times, setTimes] = useState({});

  // Time zone offsets in minutes
  const timeZones = [
    { id: 'IND', name: 'IND', offset: 330 }, // UTC+5:30
    { id: 'UK', name: 'UK', offset: 60 }, // UTC+1:00 (BST)
    { id: 'SGP', name: 'SGP', offset: 480 }, // UTC+8:00
    { id: 'UAE', name: 'UAE', offset: 240 }, // UTC+4:00
    { id: 'KSA', name: 'KSA', offset: 180 }, // UTC+3:00
    { id: 'PAR', name: 'PAR', offset: 60 }, // UTC+1:00 (BST)
    { id: 'AMS', name: 'AMS', offset: 60 }, // UTC+1:00 (BST)
    { id: 'NYC', name: 'NYC', offset: -240 }, // Eastern Time UTC-4:00
    { id: 'LA', name: 'LA', offset: -420 }, // Los Angeles UTC-7:00
    { id:'MIA', name: 'MIA', offset: -240 }, // Miami UTC-4:00
    { id: 'LIMA', name: 'LIMA', offset: -300 }, // Peru UTC-5:00 
  ];

  useEffect(() => {
    // Function to update times
    const updateTimes = () => {
      const now = new Date();
      const utcTime = now.getTime() + (now.getTimezoneOffset() * 60000);
      
      const newTimes = {};
      
      timeZones.forEach(tz => {
        const localTime = new Date(utcTime + (tz.offset * 60000));
        const hours = localTime.getHours();
        const minutes = localTime.getMinutes();
        const ampm = hours >= 12 ? 'PM' : 'AM';
        const formattedHours = hours % 12 || 12;
        const formattedMinutes = minutes < 10 ? `0${minutes}` : minutes;
        
        newTimes[tz.id] = `${formattedHours}:${formattedMinutes} ${ampm}`;
      });
      
      setTimes(newTimes);
    };
    
    // Update immediately
    updateTimes();
    
    // Then update every minute
    const intervalId = setInterval(updateTimes, 60000);
    
    return () => clearInterval(intervalId);
  }, []);

  // Filter out India time from the display grid
  const displayTimeZones = timeZones.filter(tz => tz.id !== 'IND');

  return (
    <div style={{
      background: 'linear-gradient(135deg, #f8fdff 0%, #e6f7ff 100%)',
      borderRadius: '16px',
      padding: '20px 25px',
      boxShadow: '0 6px 18px rgba(0, 0, 0, 0.08)',
      border: '1px solid #e0f0ff'
    }}>
      <div style={{ 
        margin: '0 0 20px 0',
        padding: '0 0 15px 0',
        borderBottom: '2px solid #4aa3df',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap'
      }}>
        <div>
          <h2 style={{ 
            fontSize: '22px', 
            fontWeight: '700',
            margin: '0 0 5px 0',
            color: '#2c3e50',
            letterSpacing: '0.5px'
          }}>
            World Clock
          </h2>
          <p style={{
            fontSize: '14px',
            color: '#5d7b93',
            margin: '0',
            fontWeight: '500'
          }}>
            All time zones for operational regions are listed below.
          </p>
        </div>
        
        {/* India Time Display */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'flex-end',
        }}>
          <div style={{
            fontSize: '14px',
            fontWeight: '600',
            color: '#2c3e50',
            marginBottom: '3px'
          }}>
            India Time (IST)
          </div>
          <div style={{
            background: 'linear-gradient(145deg, #c8ffa6 0%, #50c600 100%)',
            color: '#000000',
            padding: '6px 14px',
            borderRadius: '8px',
            fontWeight: '700',
            fontSize: '20px',
            letterSpacing: '0.5px',
            boxShadow: '0 2px 5px rgba(0, 0, 0, 0.1)',
            border: '1px solid #50c600'
          }}>
            {times['IND'] || '--:-- --'}
          </div>
        </div>
      </div>

      <div style={{ 
        display: 'grid',
        gridTemplateColumns: 'repeat(5, 1fr)',
        gap: '16px',
        width: '100%'
      }}>
      
        {displayTimeZones.map(tz => (
          <div 
            key={tz.id}
            style={{
              background: 'linear-gradient(145deg, #a0f2ec 0%, #7ad4cd 100%)',
              color: '#0d5c55',
              padding: '12px 18px',
              borderRadius: '10px',
              fontWeight: '500',
              display: 'flex',
              alignItems: 'center',
              gap: '10px',
              boxShadow: '0 3px 6px rgba(0, 0, 0, 0.06)',
              border: '1px solid #7fcbc4',
              transition: 'transform 0.2s, box-shadow 0.2s',
              cursor: 'default',
              justifyContent: 'space-between',
              width: '200px',
              maxWidth: '220px',
              margin: '0 auto'
            }}
            onMouseEnter={(e) => {
              e.currentTarget.style.transform = 'translateY(-2px)';
              e.currentTarget.style.boxShadow = '0 5px 10px rgba(0, 0, 0, 0.1)';
            }}
            onMouseLeave={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 3px 6px rgba(0, 0, 0, 0.06)';
            }}
          >
            <span style={{ 
              fontSize: '15px',
              fontWeight: '700',
              letterSpacing: '0.5px'
            }}>
              {tz.name}
            </span>
            <span style={{ 
              fontSize: '15px',
              fontWeight: '1000',
              letterSpacing: '0.5px'
            }}>
              |
            </span>
            <span style={{ 
              fontSize: '17px', 
              fontWeight: '700',
              color: '#0b4a45',
              letterSpacing: '0.5px'
            }}>
              {times[tz.id] || '--:-- --'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};

export default TimeZoneDisplay; 