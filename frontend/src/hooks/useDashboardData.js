import { useEffect, useState } from 'react';
import {
  fetchAdminEvents,
  fetchApprovedClubs,
  fetchEligibleOpenPositions,
  fetchEvents,
  fetchMyClubMemberships,
  fetchMyPositionApplications,
  fetchMyRegistrations,
  fetchPendingClubs,
} from '../api.js';

const DAY = 24 * 60 * 60 * 1000;

function value(result) {
  return result.status === 'fulfilled' && Array.isArray(result.value) ? result.value : [];
}

/** Buckets upcoming events into consecutive 7-day windows starting today. */
export function weeklyBuckets(events, weeks = 6) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  return Array.from({ length: weeks }, (_, index) => {
    const from = start.getTime() + index * 7 * DAY;
    const to = from + 7 * DAY;
    const label = new Date(from).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const count = events.filter((event) => {
      const time = new Date(event.startsAt).getTime();
      return time >= from && time < to && event.status === 'PUBLISHED';
    }).length;
    return { label, value: count };
  });
}

export default function useDashboardData(role) {
  const [state, setState] = useState({ loading: true, failed: false, data: null });

  useEffect(() => {
    let active = true;
    const jobs = role === 'ADMIN'
      ? [fetchPendingClubs(), fetchApprovedClubs(), fetchAdminEvents()]
      : [
          fetchMyClubMemberships(),
          fetchMyPositionApplications(),
          fetchEvents(),
          fetchApprovedClubs(),
          fetchMyRegistrations(),
          fetchEligibleOpenPositions(),
        ];

    Promise.allSettled(jobs).then((results) => {
      if (!active) return;
      const failed = results.some((result) => result.status === 'rejected');
      const allFailed = results.every((result) => result.status === 'rejected');
      const lists = results.map(value);
      const data = role === 'ADMIN'
        ? { pendingClubs: lists[0], clubs: lists[1], events: lists[2] }
        : {
            memberships: lists[0],
            applications: lists[1],
            events: lists[2],
            clubs: lists[3],
            registrations: lists[4],
            openPositions: lists[5],
          };
      setState({ loading: false, failed: allFailed ? 'all' : failed ? 'some' : false, data });
    });

    return () => { active = false; };
  }, [role]);

  return state;
}
