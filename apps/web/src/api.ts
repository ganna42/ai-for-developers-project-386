import { client, getHealth, meetingTypesList, meetingTypesRead, meetingTypesSlots } from '@booking/api-client';

// Requests go to the same origin: Vite proxies /health to the API in dev.
client.setConfig({
  baseUrl: window.location.origin as `${string}://${string}`,
});

export { getHealth, meetingTypesList, meetingTypesRead, meetingTypesSlots };
