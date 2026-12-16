import {
  bookingsCreate,
  bookingsUpcoming,
  client,
  getHealth,
  meetingTypesCreate,
  meetingTypesList,
  meetingTypesRead,
  meetingTypesSlots,
} from '@booking/api-client';

// Requests go to the same origin: Vite proxies /health to the API in dev.
client.setConfig({
  baseUrl: window.location.origin as `${string}://${string}`,
});

export {
  bookingsCreate,
  bookingsUpcoming,
  getHealth,
  meetingTypesCreate,
  meetingTypesList,
  meetingTypesRead,
  meetingTypesSlots,
};
