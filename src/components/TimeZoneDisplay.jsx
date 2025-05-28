import React, { useState, useEffect } from 'react';

const TimeZoneDisplay = () => {
  const [times, setTimes] = useState({});
  const [currentTime, setCurrentTime] = useState('');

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
      
      // Update current local time
      const localHours = now.getHours();
      const localMinutes = now.getMinutes();
      const localAmpm = localHours >= 12 ? 'PM' : 'AM';
      const localFormattedHours = localHours % 12 || 12;
      const localFormattedMinutes = localMinutes < 10 ? `0${localMinutes}` : localMinutes;
      setCurrentTime(`${localFormattedHours}:${localFormattedMinutes} ${localAmpm}`);
      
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

  // Filter out India time from scrolling zones
  const scrollingTimeZones = timeZones.filter(tz => tz.id !== 'IND');

  return (
    <div style={{
      width: '100%',
      height: '40px',
      backgroundColor: '#f8f9fa',
      borderTop: '1px solid #e9ecef',
      borderBottom: '1px solid #e9ecef',
      display: 'flex',
      alignItems: 'center',
      position: 'relative',
      overflow: 'hidden'
    }}>
      <style>
        {`
          @keyframes marquee {
            0% {
              transform: translateX(0);
            }
            100% {
              transform: translateX(-33.33%);
            }
          }
          .marquee-content {
            animation: marquee 60s linear infinite;
            white-space: nowrap;
            display: flex;
            align-items: center;
            width: fit-content;
          }
          .marquee-content:hover {
            animation-play-state: paused;
          }
          .marquee-set {
            display: flex;
            align-items: center;
            gap: 40px;
            padding-right: 40px;
          }
        `}
      </style>
      
      {/* Fixed time boxes on the left */}
      <div style={{
        position: 'absolute',
        left: '20px',
        zIndex: 10,
        backgroundColor: '#f8f9fa',
        display: 'flex',
        alignItems: 'center',
        gap: '20px'
      }}>
        {/* Current Time Label */}
        <span style={{
          fontSize: '14px',
          fontWeight: '700',
          color: '#6c757d',
          borderRight: '1px solid #dee2e6',
          paddingRight: '20px'
        }}>
          CURRENT TIME
        </span>

        {/* IND Time */}
        <span style={{
          fontSize: '14px',
          fontWeight: '600',
          color: '#2fccc0',
          borderRight: '1px solid #dee2e6',
          paddingRight: '20px',
          display: 'flex',
          alignItems: 'center',
          gap: '8px'
        }}>
          <span style={{ color: '#000000' }}>
            {timeZones[0].name}
            </span>
            <span style={{ color: '#50c600' }}>
             {times[timeZones[0].id] || '--:-- --'}
             </span>
        </span>
      </div>
      
      {/* Scrolling content */}
      <div style={{
        marginLeft: '220px',
        width: 'calc(100% - 220px)',
        overflow: 'hidden'
      }}>
        <div className="marquee-content">
          {/* Create exactly three copies for seamless loop */}
          {[1, 2, 3].map((setIndex) => (
            <div key={setIndex} className="marquee-set">
              {scrollingTimeZones.map((tz, index) => (
                <React.Fragment key={`set-${setIndex}-${tz.id}`}>
                  <span style={{
                    fontSize: '14px',
                    fontWeight: '500',
                    color: '#6c757d',
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: '8px'
                  }}>
                    <span style={{ fontWeight: '600', color: '#000000' }}>
                      {tz.name}
                    </span>
                    <span style={{ color: '#2fccc0' }}>
                      {times[tz.id] || '--:-- --'}
                    </span>
                  </span>
                  <span style={{ color: '#dee2e6', fontSize: '14px', fontWeight: '300', marginLeft: '20px', marginRight: '20px' }}>|</span>
                </React.Fragment>
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TimeZoneDisplay; 