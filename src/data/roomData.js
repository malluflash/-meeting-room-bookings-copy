import { FEATURE_TYPES } from '../types/roomTypes.js';

// Fixed room data with capacity and features
const roomData = [
  {
    id: 'room1',
    name: 'Meeting Room 1',
    location: 'Behind Driver Operations Specialists Island',
    imageUrl: 'https://github.com/malluflash/picsDen/blob/main/mr1.jpg?raw=true',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
      { type: FEATURE_TYPES.WHITEBOARD, value: 'Whiteboard' }
    ]
  },
  {
    id: 'room2',
    name: 'Meeting Room 2',
    location: 'Behind Driver Operations Island',
    imageUrl: 'https://github.com/malluflash/picsDen/blob/main/mr2.jpg?raw=true',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
    ]
  },
  {
    id: 'room3',
    name: 'Meeting Room 3',
    location: 'Behind Driver Operations Island',
    imageUrl: 'https://github.com/malluflash/picsDen/blob/main/mr3.jpg?raw=true',
    features: [
      { type: FEATURE_TYPES.CAPACITY, value: '4 People' },
      { type: FEATURE_TYPES.TV, value: 'TV' },
      { type: FEATURE_TYPES.WHITEBOARD, value: 'Whiteboard' }
    ]
  }
  // {
  //   id: 'test1',
  //   name: 'Test Meeting Room 1',
  //   location: '',
  //   imageUrl: 'https://ashapuratech.online/wp-content/uploads/2022/05/test.jpg',
  //   features: []
  // },
  // {
  //   id: 'test2',
  //   name: 'Test Meeting Room 2',
  //   location: '',
  //   imageUrl: 'https://ashapuratech.online/wp-content/uploads/2022/05/test.jpg',
  //   features: []
  // },
  //   {
  //   id: 'test3',
  //   name: 'Test Meeting Room 3',
  //   location: '',
  //   imageUrl: 'https://ashapuratech.online/wp-content/uploads/2022/05/test.jpg',
  //   features: []
  // }
];

export default roomData; 