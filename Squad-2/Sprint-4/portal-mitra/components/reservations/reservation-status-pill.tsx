import type { BadgeInfo } from '@/lib/reservation-status';

export function ReservationStatusPill({ badge }: { badge: BadgeInfo }) {
  return <span className={`res-pill ${badge.tone}`}>{badge.label}</span>;
}
