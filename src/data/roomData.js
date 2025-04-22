import { FEATURE_TYPES } from '../types/roomTypes.js';

// Fixed room data with capacity and features
const roomData = [
  {
    id: 'room1',
    name: 'Meeting Room 1',
    location: 'Behind Logistics Specialists Island',
    imageUrl: 'https://images.unsplash.com/photo-1600508774634-4e11d34730e2?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
      { type: FEATURE_TYPES.WHITEBOARD, value: 'Whiteboard' }
    ]
  },
  {
    id: 'room2',
    name: 'Meeting Room 2',
    location: 'Behind Live Logistics Island',
    imageUrl: 'https://images.unsplash.com/photo-1497366754035-f200968a6e72?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
    ]
  },
  {
    id: 'room3',
    name: 'Meeting Room 3',
    location: 'Behind Live Logistics Island',
    imageUrl: 'https://images.unsplash.com/photo-1519974719765-e6559eac2575?ixlib=rb-1.2.1&auto=format&fit=crop&w=1950&q=80',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
      { type: FEATURE_TYPES.WHITEBOARD, value: 'Whiteboard' }
    ]
  }
];

export default roomData; 