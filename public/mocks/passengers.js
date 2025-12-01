//mock data for driver/passenger previews
export const mockTrip = {
  origin: 'Preview Gate',
  destination: 'Preview Library',
  status: 'ongoing',
};


export const mockPassengers = [
  { id: 'p1', name: 'Alice Wonderland', seat: '1', pickup: 'Stop A', status: 'NOT_BOARDED' },
  { id: 'p2', name: 'Bob Builder', seat: '2', pickup: 'Stop B', status: 'BOARDED' },
  { id: 'p3', name: 'Son Goku', seat: '3', pickup: 'Stop C', status: 'NOT_BOARDED' },
  { id: 'p4', name: 'Hideo Kojima', seat: '4', pickup: 'Stop D', status: 'CANCELLED' },
  { id: 'p5', name: 'Jack Stone', seat: '5', pickup: 'Stop E', status: 'NOT_BOARDED' },
];

export default { mockTrip, mockPassengers };
