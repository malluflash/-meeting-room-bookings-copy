import { FEATURE_TYPES } from '../types/roomTypes.js';

// Fixed room data with capacity and features
const roomData = [
  {
    id: 'room1',
    name: 'Meeting Room 1',
    location: 'Behind Logistics Specialists Island',
    imageUrl: 'src/assets/mr1.jpg',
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
    imageUrl: 'src/assets/mr2.jpg',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
    ]
  },
  {
    id: 'room3',
    name: 'Meeting Room 3',
    location: 'Behind Live Logistics Island',
    imageUrl: 'src/assets/mr3.jpg',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
      { type: FEATURE_TYPES.WHITEBOARD, value: 'Whiteboard' }
    ]
  }
];

export default roomData; 