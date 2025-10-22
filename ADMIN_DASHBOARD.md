# Admin Dashboard

The admin dashboard provides comprehensive management capabilities for the meeting room booking system.

## Access Control

### Admin Users
Currently, the following email addresses have admin access:
- `admin@laundryheap.com`
- `manager@laundryheap.com`

To add more admin users, edit the `src/config/adminConfig.js` file.

### Access Restrictions
- Only users with `@laundryheap.com` email addresses can access the system
- Only admin users can access the admin dashboard
- Regular users can only manage their own bookings

## Features

### 1. Manage Bookings
- **View all bookings** with detailed information
- **Search and filter** bookings by user, room, date, and status
- **Edit bookings** - modify purpose, time, and status
- **Delete bookings** - remove bookings from the system
- **Real-time updates** - changes are reflected immediately

### 2. Analytics & Insights
- **User Statistics**: Track who booked how many hours
- **Room Utilization**: Monitor room usage and efficiency
- **Time Distribution**: Analyze peak booking times
- **Summary Cards**: Quick overview of key metrics
- **Time Range Filtering**: View data for different periods (7, 30, 90, 365 days)

### 3. Access Control
- **User Management**: View all registered users
- **Admin Assignment**: Grant or revoke admin privileges
- **User Search**: Find users by name or email
- **Role Filtering**: View admins vs regular users

## Key Metrics

### User Insights
- Total bookings per user
- Total hours booked per user
- Active vs ended vs cancelled bookings
- User activity patterns

### Room Insights
- Room utilization rates
- Most/least popular rooms
- Booking frequency by room
- Efficiency analysis

### Time Insights
- Peak booking hours
- Time slot popularity
- Usage patterns throughout the day

## Security

### Firestore Rules
The system includes enhanced Firestore security rules:
- Admins can read/write all bookings and user data
- Regular users can only manage their own bookings
- All users must have `@laundryheap.com` email addresses

### Access Control
- Admin status is checked on both client and server side
- Admin privileges are enforced at the database level
- Session-based access control

## Usage

### For Administrators
1. Navigate to `/admin` in the application
2. Use the tab navigation to switch between features
3. Use search and filter options to find specific data
4. Click edit/delete buttons to manage bookings
5. Use the access control tab to manage user permissions

### For Regular Users
- Regular users cannot access the admin dashboard
- They can only view and manage their own bookings
- The admin button is not visible in the header

## Technical Implementation

### Components
- `AdminDashboard.jsx` - Main dashboard container
- `AdminBookingManager.jsx` - Booking management interface
- `AdminInsights.jsx` - Analytics and visualizations
- `AdminAccessControl.jsx` - User access management

### Firebase Functions
- `getAllBookings()` - Fetch all bookings
- `getAllUsers()` - Fetch all users
- `updateBooking()` - Update booking details
- `deleteBooking()` - Delete bookings
- `getBookingStats()` - Get analytics data
- `updateAdminAccess()` - Manage admin privileges

### Configuration
- Admin emails are centralized in `src/config/adminConfig.js`
- Easy to add/remove admin users
- Consistent across all components

## Future Enhancements

Potential improvements for the admin dashboard:
- Export data to CSV/Excel
- Email notifications for admin actions
- Advanced analytics with charts
- Bulk booking operations
- Room capacity management
- Booking approval workflows
- Integration with calendar systems 