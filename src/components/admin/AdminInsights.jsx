import { useState, useEffect } from 'react';
import { getBookingStats, getAllBookings, getAllUsers } from '../../services/firebase';
import { FaUsers, FaClock, FaCalendar, FaChartBar, FaChartLine, FaChartPie } from 'react-icons/fa';

const AdminInsights = () => {
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeRange, setTimeRange] = useState('30'); // days
  const [sortField, setSortField] = useState('totalHours');
  const [sortDirection, setSortDirection] = useState('desc');

  const formatDate = (dateString) => {
    const options = { weekday: 'short', year: 'numeric', month: 'short', day: 'numeric' };
    return new Date(dateString).toLocaleDateString('en-US', options);
  };

  const formatTime = (timeString) => {
    const [hourStr, minuteStr] = timeString.split(':');
    const hour = parseInt(hourStr);
    const minute = parseInt(minuteStr || 0);
    
    const ampm = hour >= 12 ? 'PM' : 'AM';
    const hour12 = hour % 12 || 12;
    
    return `${hour12}:${minute === 0 ? '00' : minute} ${ampm}`;
  };

  useEffect(() => {
    fetchData();
  }, [timeRange]);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [statsData, bookingsData, usersData] = await Promise.all([
        getBookingStats(timeRange),
        getAllBookings(),
        getAllUsers()
      ]);
      
      setStats(statsData);
      setBookings(bookingsData);
      setUsers(usersData);
    } catch (err) {
      setError('Failed to fetch analytics data');
      console.error('Error fetching analytics:', err);
    } finally {
      setLoading(false);
    }
  };

  const calculateUserStats = () => {
    const userStats = {};
    const currentTime = new Date();
    
    bookings.forEach(booking => {
      const userId = booking.userId;
      const userName = booking.userName;
      const userEmail = booking.userEmail;
      
      if (!userStats[userId]) {
        userStats[userId] = {
          name: userName,
          email: userEmail,
          totalBookings: 0,
          totalHours: 0,
          activeBookings: 0,
          cancelledBookings: 0,
          endedBookings: 0
        };
      }
      
      userStats[userId].totalBookings++;
      
      // Calculate hours
      const startTime = booking.startTime.split(':').map(Number);
      const endTime = booking.endTime.split(':').map(Number);
      const startMinutes = startTime[0] * 60 + startTime[1];
      const endMinutes = endTime[0] * 60 + endTime[1];
      const durationHours = (endMinutes - startMinutes) / 60;
      
      userStats[userId].totalHours += durationHours;
      
      // Check if booking is actually expired (time has passed but status is still active)
      const isExpired = () => {
        if (booking.status !== 'active') return false;
        
        const bookingDate = new Date(booking.date);
        const [endHour, endMinute] = booking.endTime.split(':').map(Number);
        bookingDate.setHours(endHour, endMinute, 0, 0);
        
        return currentTime > bookingDate;
      };
      
      // Count by status (including expired bookings as ended)
      if (booking.status === 'active' && !isExpired()) {
        userStats[userId].activeBookings++;
      } else if (booking.status === 'cancelled') {
        userStats[userId].cancelledBookings++;
      } else if (booking.status === 'ended' || isExpired()) {
        userStats[userId].endedBookings++;
      }
    });
    
    const userStatsArray = Object.values(userStats);
    
    // Sort the user stats based on current sort field and direction
    return userStatsArray.sort((a, b) => {
      let aValue = a[sortField];
      let bValue = b[sortField];
      
      // Handle string sorting for name and email
      if (typeof aValue === 'string') {
        aValue = aValue.toLowerCase();
        bValue = bValue.toLowerCase();
      }
      
      if (sortDirection === 'asc') {
        return aValue > bValue ? 1 : aValue < bValue ? -1 : 0;
      } else {
        return aValue < bValue ? 1 : aValue > bValue ? -1 : 0;
      }
    });
  };

  const calculateRoomStats = () => {
    const roomStats = {};
    
    // Get active rooms from room data
    const activeRooms = [
      { id: 'room1', name: 'Meeting Room 1' },
      { id: 'room2', name: 'Meeting Room 2' },
      { id: 'room3', name: 'Meeting Room 3' }
    ];
    
    // Initialize stats for active rooms only
    activeRooms.forEach(room => {
      roomStats[room.id] = {
        name: room.name,
        totalBookings: 0,
        totalHours: 0,
        utilizationRate: 0
      };
    });
    
    // Calculate stats only for active rooms
    bookings.forEach(booking => {
      const roomId = booking.roomId;
      
      // Only process if it's an active room
      if (roomStats[roomId]) {
        roomStats[roomId].totalBookings++;
        
        // Calculate hours
        const startTime = booking.startTime.split(':').map(Number);
        const endTime = booking.endTime.split(':').map(Number);
        const startMinutes = startTime[0] * 60 + startTime[1];
        const endMinutes = endTime[0] * 60 + endTime[1];
        const durationHours = (endMinutes - startMinutes) / 60;
        
        roomStats[roomId].totalHours += durationHours;
      }
    });
    
    // Calculate utilization rate based on selected time range (workdays only)
    Object.values(roomStats).forEach(room => {
      const totalDays = parseInt(timeRange);
      const workdays = Math.ceil(totalDays * 5 / 7); // 5 workdays per week
      const totalPossibleHours = workdays * 9; // 9 hours per workday
      const utilization = (room.totalHours / totalPossibleHours) * 100;
      room.utilizationRate = Math.min(utilization, 100).toFixed(1); // Cap at 100%
    });
    
    return Object.values(roomStats).sort((a, b) => b.totalHours - a.totalHours);
  };

  const handleSort = (field) => {
    if (sortField === field) {
      // If clicking the same field, toggle direction
      setSortDirection(sortDirection === 'asc' ? 'desc' : 'asc');
    } else {
      // If clicking a new field, set it as sort field and default to desc
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const getSortIcon = (field) => {
    if (sortField !== field) {
      return '↕️'; // Neutral sort icon
    }
    return sortDirection === 'asc' ? '↑' : '↓';
  };

  const calculateTimeStats = () => {
    const timeSlots = {};
    
    bookings.forEach(booking => {
      const startHour = parseInt(booking.startTime.split(':')[0]);
      const timeSlot = `${startHour}:00`;
      
      if (!timeSlots[timeSlot]) {
        timeSlots[timeSlot] = 0;
      }
      timeSlots[timeSlot]++;
    });
    
    return Object.entries(timeSlots)
      .map(([time, count]) => ({ time, count }))
      .sort((a, b) => parseInt(a.time) - parseInt(b.time));
  };

  if (loading) {
    return <div>Loading analytics...</div>;
  }

  const userStats = calculateUserStats();
  const roomStats = calculateRoomStats();
  const timeStats = calculateTimeStats();

  return (
    <div>
      <div style={{ marginBottom: '20px' }}>
        <h2 style={{ fontSize: '24px', fontWeight: 'bold', marginBottom: '20px' }}>
          Analytics & Insights
        </h2>
        
        <div style={{ display: 'flex', gap: '15px', alignItems: 'center', marginBottom: '20px' }}>
          <label style={{ fontWeight: '500' }}>Time Range:</label>
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            style={{
              padding: '8px 12px',
              border: '1px solid #ddd',
              borderRadius: '4px',
              fontSize: '14px'
            }}
          >
            <option value="7">Last 7 days</option>
            <option value="30">Last 30 days</option>
            <option value="90">Last 90 days</option>
            <option value="365">Last year</option>
          </select>
        </div>

        {error && (
          <div style={{
            padding: '12px',
            backgroundColor: '#f8d7da',
            color: '#721c24',
            borderRadius: '4px',
            marginBottom: '20px'
          }}>
            {error}
          </div>
        )}
      </div>

      {/* Summary Cards */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', 
        gap: '20px',
        marginBottom: '30px'
      }}>
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderLeft: '4px solid #1E88E5'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <FaUsers color="#1E88E5" size={20} />
            <h3 style={{ margin: 0, fontSize: '18px' }}>Total Users</h3>
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#1E88E5' }}>
            {users.length}
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Active users in the system
          </div>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderLeft: '4px solid #4CAF50'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <FaCalendar color="#4CAF50" size={20} />
            <h3 style={{ margin: 0, fontSize: '18px' }}>Total Bookings</h3>
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#4CAF50' }}>
            {bookings.length}
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>
            All time bookings
          </div>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderLeft: '4px solid #FF9800'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <FaClock color="#FF9800" size={20} />
            <h3 style={{ margin: 0, fontSize: '18px' }}>Total Hours</h3>
          </div>
          <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#FF9800' }}>
            {Math.round(bookings.reduce((total, booking) => {
              const startTime = booking.startTime.split(':').map(Number);
              const endTime = booking.endTime.split(':').map(Number);
              const startMinutes = startTime[0] * 60 + startTime[1];
              const endMinutes = endTime[0] * 60 + endTime[1];
              return total + (endMinutes - startMinutes) / 60;
            }, 0))}
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Hours booked
          </div>
        </div>

        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)',
          borderLeft: '4px solid #9C27B0'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px', marginBottom: '10px' }}>
            <FaChartBar color="#9C27B0" size={20} />
            <h3 style={{ margin: 0, fontSize: '18px' }}>Active Bookings</h3>
          </div>
                  <div style={{ fontSize: '32px', fontWeight: 'bold', color: '#9C27B0' }}>
          {bookings.filter(b => {
            if (b.status !== 'active') return false;
            
            // Check if booking is actually expired
            const currentTime = new Date();
            const bookingDate = new Date(b.date);
            const [endHour, endMinute] = b.endTime.split(':').map(Number);
            bookingDate.setHours(endHour, endMinute, 0, 0);
            
            return currentTime <= bookingDate; // Only count as active if not expired
          }).length}
        </div>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Currently active
          </div>
        </div>
      </div>

      {/* User Statistics */}
      <div style={{ marginBottom: '30px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
          <h3 style={{ fontSize: '20px', fontWeight: 'bold', margin: 0 }}>
            <FaUsers style={{ marginRight: '8px' }} />
            User Booking Statistics
          </h3>
          <div style={{ fontSize: '14px', color: '#666' }}>
            Showing {userStats.length} users with bookings
            {sortField && (
              <span style={{ marginLeft: '10px', color: '#1E88E5' }}>
                • Sorted by {sortField.replace(/([A-Z])/g, ' $1').toLowerCase()} ({sortDirection === 'asc' ? 'low to high' : 'high to low'})
              </span>
            )}
          </div>
        </div>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: 'white',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa' }}>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('name')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    User {getSortIcon('name')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('totalBookings')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Total Bookings {getSortIcon('totalBookings')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('totalHours')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Total Hours {getSortIcon('totalHours')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('activeBookings')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Active {getSortIcon('activeBookings')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('endedBookings')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Ended {getSortIcon('endedBookings')}
                  </div>
                </th>
                <th 
                  style={{ 
                    padding: '12px', 
                    textAlign: 'left', 
                    borderBottom: '1px solid #dee2e6',
                    cursor: 'pointer',
                    userSelect: 'none',
                    transition: 'background-color 0.2s'
                  }}
                  onClick={() => handleSort('cancelledBookings')}
                  onMouseEnter={(e) => e.target.style.backgroundColor = '#e9ecef'}
                  onMouseLeave={(e) => e.target.style.backgroundColor = '#f8f9fa'}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                    Cancelled {getSortIcon('cancelledBookings')}
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {userStats.map((user, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #f1f3f4' }}>
                  <td style={{ padding: '12px' }}>
                    <div>
                      <div style={{ fontWeight: '500' }}>{user.name}</div>
                      <div style={{ fontSize: '12px', color: '#666' }}>{user.email}</div>
                    </div>
                  </td>
                  <td style={{ padding: '12px' }}>{user.totalBookings}</td>
                  <td style={{ padding: '12px' }}>{Math.round(user.totalHours)}h</td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      backgroundColor: '#4CAF5020',
                      color: '#4CAF50'
                    }}>
                      {user.activeBookings}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      backgroundColor: '#FF980020',
                      color: '#FF9800'
                    }}>
                      {user.endedBookings}
                    </span>
                  </td>
                  <td style={{ padding: '12px' }}>
                    <span style={{
                      padding: '4px 8px',
                      borderRadius: '12px',
                      fontSize: '12px',
                      backgroundColor: '#F4433620',
                      color: '#F44336'
                    }}>
                      {user.cancelledBookings}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Room Statistics */}
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
          <FaChartPie style={{ marginRight: '8px' }} />
          Room Usage by Hours
        </h3>
        
        <div style={{ overflowX: 'auto' }}>
          <table style={{
            width: '100%',
            borderCollapse: 'collapse',
            backgroundColor: 'white',
            borderRadius: '8px',
            overflow: 'hidden',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <thead>
              <tr style={{ backgroundColor: '#f8f9fa' }}>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Room</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Total Bookings</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Total Hours</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Avg Hours/Booking</th>
                <th style={{ padding: '12px', textAlign: 'left', borderBottom: '1px solid #dee2e6' }}>Most Active</th>
              </tr>
            </thead>
            <tbody>
              {roomStats.map((room, index) => (
                <tr key={index} style={{ borderBottom: '1px solid #f1f3f4' }}>
                  <td style={{ padding: '12px', fontWeight: '500' }}>{room.name}</td>
                  <td style={{ padding: '12px' }}>{room.totalBookings}</td>
                  <td style={{ padding: '12px', fontWeight: 'bold', color: '#1E88E5' }}>{Math.round(room.totalHours)}h</td>
                  <td style={{ padding: '12px' }}>
                    {room.totalBookings > 0 ? Math.round(room.totalHours / room.totalBookings * 10) / 10 : 0}h
                  </td>
                  <td style={{ padding: '12px' }}>
                    {index === 0 ? (
                      <span style={{
                        padding: '4px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        backgroundColor: '#4CAF5020',
                        color: '#4CAF50',
                        fontWeight: '500'
                      }}>
                        🏆 Most Used
                      </span>
                    ) : (
                      <span style={{ color: '#666', fontSize: '12px' }}>
                        #{index + 1}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Top Performers & Interesting Stats */}
      <div style={{ marginBottom: '30px' }}>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
          <FaChartBar style={{ marginRight: '8px' }} />
          Top Performers & Interesting Stats
        </h3>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '20px' }}>
          
          {/* Longest Bookings */}
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h4 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '15px', color: '#1E88E5' }}>
              🕐 Longest Bookings
            </h4>
            {(() => {
              const longestBookings = bookings
                .map(booking => ({
                  ...booking,
                  duration: (() => {
                    const startTime = booking.startTime.split(':').map(Number);
                    const endTime = booking.endTime.split(':').map(Number);
                    const startMinutes = startTime[0] * 60 + startTime[1];
                    const endMinutes = endTime[0] * 60 + endTime[1];
                    return (endMinutes - startMinutes) / 60;
                  })()
                }))
                .sort((a, b) => b.duration - a.duration)
                .slice(0, 3);
              
              return (
                <div>
                  {longestBookings.length > 0 ? (
                    longestBookings.map((booking, index) => (
                      <div key={index} style={{ marginBottom: '10px', padding: '8px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                        <div style={{ fontWeight: '500' }}>{booking.userName}</div>
                        <div style={{ fontSize: '12px', color: '#666' }}>
                          {booking.roomName} • {Math.round(booking.duration)}h • {formatDate(booking.date)}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '8px', color: '#666', fontStyle: 'italic' }}>
                      No bookings found in this time range
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Most Cancelled Users */}
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h4 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '15px', color: '#F44336' }}>
              ❌ Most Cancelled Users
            </h4>
            {(() => {
              const cancelledStats = {};
              bookings.filter(b => b.status === 'cancelled').forEach(booking => {
                if (!cancelledStats[booking.userId]) {
                  cancelledStats[booking.userId] = {
                    name: booking.userName,
                    count: 0
                  };
                }
                cancelledStats[booking.userId].count++;
              });
              
              const topCancelled = Object.values(cancelledStats)
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);
              
              return (
                <div>
                  {topCancelled.length > 0 ? (
                    topCancelled.map((user, index) => (
                      <div key={index} style={{ marginBottom: '10px', padding: '8px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                        <div style={{ fontWeight: '500' }}>{user.name}</div>
                        <div style={{ fontSize: '12px', color: '#F44336' }}>
                          {user.count} cancellations
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '8px', color: '#666', fontStyle: 'italic' }}>
                      No cancellations found in this time range
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Most Cancelled Rooms */}
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h4 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '15px', color: '#FF9800' }}>
              🚫 Most Cancelled Rooms
            </h4>
            {(() => {
              const roomCancelledStats = {};
              bookings.filter(b => b.status === 'cancelled').forEach(booking => {
                if (!roomCancelledStats[booking.roomId]) {
                  roomCancelledStats[booking.roomId] = {
                    name: booking.roomName,
                    count: 0
                  };
                }
                roomCancelledStats[booking.roomId].count++;
              });
              
              const topCancelledRooms = Object.values(roomCancelledStats)
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);
              
              return (
                <div>
                  {topCancelledRooms.length > 0 ? (
                    topCancelledRooms.map((room, index) => (
                      <div key={index} style={{ marginBottom: '10px', padding: '8px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                        <div style={{ fontWeight: '500' }}>{room.name}</div>
                        <div style={{ fontSize: '12px', color: '#FF9800' }}>
                          {room.count} cancellations
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '8px', color: '#666', fontStyle: 'italic' }}>
                      No room cancellations found in this time range
                    </div>
                  )}
                </div>
              );
            })()}
          </div>

          {/* Quick Bookers */}
          <div style={{
            backgroundColor: 'white',
            padding: '20px',
            borderRadius: '8px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h4 style={{ fontSize: '16px', fontWeight: 'bold', marginBottom: '15px', color: '#4CAF50' }}>
              ⚡ Quick Bookers
            </h4>
            {(() => {
              const quickBookStats = {};
              bookings.filter(b => b.isQuickBooking).forEach(booking => {
                if (!quickBookStats[booking.userId]) {
                  quickBookStats[booking.userId] = {
                    name: booking.userName,
                    count: 0
                  };
                }
                quickBookStats[booking.userId].count++;
              });
              
              const topQuickBookers = Object.values(quickBookStats)
                .sort((a, b) => b.count - a.count)
                .slice(0, 3);
              
              return (
                <div>
                  {topQuickBookers.length > 0 ? (
                    topQuickBookers.map((user, index) => (
                      <div key={index} style={{ marginBottom: '10px', padding: '8px', backgroundColor: '#f8f9fa', borderRadius: '4px' }}>
                        <div style={{ fontWeight: '500' }}>{user.name}</div>
                        <div style={{ fontSize: '12px', color: '#4CAF50' }}>
                          {user.count} quick bookings
                        </div>
                      </div>
                    ))
                  ) : (
                    <div style={{ padding: '8px', color: '#666', fontStyle: 'italic' }}>
                      No quick bookings found in this time range
                    </div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      </div>

      {/* Time Distribution */}
      <div>
        <h3 style={{ fontSize: '20px', fontWeight: 'bold', marginBottom: '20px' }}>
          <FaChartLine style={{ marginRight: '8px' }} />
          Booking Time Distribution
        </h3>
        
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
            {timeStats.map((slot, index) => (
              <div key={index} style={{
                display: 'flex',
                flexDirection: 'column',
                alignItems: 'center',
                padding: '10px',
                backgroundColor: '#f8f9fa',
                borderRadius: '6px',
                minWidth: '80px'
              }}>
                <div style={{ fontSize: '12px', fontWeight: '500', color: '#666' }}>
                  {formatTime(slot.time)}
                </div>
                <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#1E88E5' }}>
                  {slot.count}
                </div>
                <div style={{ fontSize: '10px', color: '#999' }}>
                  bookings
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminInsights; 