import {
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
  getHealth,
  meetingTypesCreate,
  meetingTypesList,
  meetingTypesRead,
  meetingTypesSlots,
};
