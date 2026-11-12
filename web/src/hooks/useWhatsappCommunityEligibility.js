import { useEffect, useState } from 'react';
import authorizedFetch from '../utils/apiClient';
import { isEligibleForWhatsappCommunity } from '../utils/whatsappCommunityEligibility';

export default function useWhatsappCommunityEligibility() {
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [eligible, setEligible] = useState(false);

  useEffect(() => {
    let cancelled = false;

    (async () => {
      setLoading(true);
      try {
        const res = await authorizedFetch('/events/my/registered-events');
        const data = await res.json();
        const list = res.ok && data.success ? data.data || [] : [];
        if (!cancelled) {
          setEvents(list);
          setEligible(isEligibleForWhatsappCommunity(list));
        }
      } catch {
        if (!cancelled) {
          setEvents([]);
          setEligible(false);
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  return { events, loading, eligible };
}
