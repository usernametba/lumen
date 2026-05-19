import { format, formatDistanceToNowStrict, isToday, isYesterday, isThisYear } from 'date-fns';

export function smartDate(ts: number): string {
  const d = new Date(ts);
  if (isToday(d)) return format(d, 'h:mm a');
  if (isYesterday(d)) return 'Yesterday';
  if (isThisYear(d)) return format(d, 'MMM d');
  return format(d, 'MMM d, yyyy');
}

export function relative(ts: number): string {
  const diff = Date.now() - ts;
  if (diff < 1000 * 30) return 'just now';
  return `${formatDistanceToNowStrict(new Date(ts))} ago`;
}

export function fullDate(ts: number): string {
  return format(new Date(ts), "EEEE, MMM d, yyyy 'at' h:mm a");
}
