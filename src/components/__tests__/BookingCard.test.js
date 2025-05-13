import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import BookingCard from '../BookingsList';
import { AuthContext } from '../../contexts/AuthContext';

// Mock the AuthContext
const mockAuthContext = {
  currentUser: {
    uid: 'user123',
    displayName: 'Test User'
  }
};

// Create a wrapper for the auth context
const renderWithAuthContext = (ui, contextValue = mockAuthContext) => {
  return render(
    <AuthContext.Provider value={contextValue}>
      {ui}
    </AuthContext.Provider>
  );
};

describe('BookingCard component', () => {
  test('renders basic booking information', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText('Conference Room A')).toBeInTheDocument();
    expect(screen.getByText(/John Doe/)).toBeInTheDocument();
    expect(screen.getByText(/Team Meeting/)).toBeInTheDocument();
  });
  
  test('displays ended early information when meeting ended early', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      endedEarly: true,
      endedBy: 'Jane Smith'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText(/Ended early by:/)).toBeInTheDocument();
    expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
  });
  
  test('displays cancelled information when meeting is cancelled', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'cancelled',
      cancelledBy: 'Jane Smith'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText(/Cancelled by:/)).toBeInTheDocument();
    expect(screen.getByText(/Jane Smith/)).toBeInTheDocument();
  });
  
  test('displays quick booking information when it replaces an ended meeting', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      isQuickBooking: true,
      replacesEndedMeetingId: 'meeting123',
      prevMeetingEndedBy: 'Jane Smith'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText(/This meeting uses time from a previous meeting/)).toBeInTheDocument();
    expect(screen.getByText(/ended early by Jane Smith/)).toBeInTheDocument();
  });
  
  test('displays quick booking information without ender name if not available', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      isQuickBooking: true,
      replacesEndedMeetingId: 'meeting123'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText(/This meeting uses time from a previous meeting/)).toBeInTheDocument();
    expect(screen.getByText(/ended early/)).toBeInTheDocument();
    expect(screen.queryByText(/ended early by/)).not.toBeInTheDocument();
  });
  
  test('renders end meeting button only for current user active bookings', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      userId: 'user123'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.getByText('End Meeting Early')).toBeInTheDocument();
  });
  
  test('does not render end meeting button for meetings that already ended early', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      userId: 'user123',
      endedEarly: true
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.queryByText('End Meeting Early')).not.toBeInTheDocument();
  });
  
  test('does not render end meeting button for other users bookings', () => {
    const booking = {
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      userId: 'otherUser'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={jest.fn()} />);
    
    expect(screen.queryByText('End Meeting Early')).not.toBeInTheDocument();
  });
  
  test('calls onEndMeeting when end meeting button is clicked', () => {
    const mockEndMeeting = jest.fn();
    const booking = {
      id: 'booking123',
      roomName: 'Conference Room A',
      userName: 'John Doe',
      purpose: 'Team Meeting',
      startTime: '09:00',
      endTime: '10:00',
      status: 'active',
      userId: 'user123'
    };
    
    renderWithAuthContext(<BookingCard booking={booking} onEndMeeting={mockEndMeeting} />);
    
    const endButton = screen.getByText('End Meeting Early');
    fireEvent.click(endButton);
    
    expect(mockEndMeeting).toHaveBeenCalledWith(booking);
  });
}); 