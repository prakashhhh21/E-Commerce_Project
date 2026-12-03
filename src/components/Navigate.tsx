import { useEffect } from 'react';
import { navigate } from '@/lib/router';

export function Navigate({ to }: { to: string }) {
  useEffect(() => {
    navigate(to);
  }, [to]);
  return null;
}
