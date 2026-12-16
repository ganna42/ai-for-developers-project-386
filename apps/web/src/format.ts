export const OWNER_TIME_ZONE = 'Europe/Moscow';
const MINUTE_MS = 60_000;

const timeFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: OWNER_TIME_ZONE,
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});

const ownerDateFormatter = new Intl.DateTimeFormat('ru-RU', {
  timeZone: OWNER_TIME_ZONE,
  day: 'numeric',
  month: 'long',
  year: 'numeric',
});

export function timeLabel(instant: string): string {
  return timeFormatter.format(new Date(instant));
}

export function ownerDateLabel(instant: string): string {
  return ownerDateFormatter.format(new Date(instant));
}

export function slotLabel(start: string, durationMinutes: number): string {
  const end = new Date(Date.parse(start) + durationMinutes * MINUTE_MS).toISOString();
  return `${timeLabel(start)}–${timeLabel(end)}`;
}
