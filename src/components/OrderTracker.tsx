import { Check, X } from 'lucide-react';
import { ALL_ORDER_STATUSES, ORDER_FLOW, type OrderStatus } from '@/lib/types';
import { formatDateTime } from '@/lib/format';

const STAGES = ORDER_FLOW;

interface OrderTrackerProps {
  status: OrderStatus;
  events?: { status: OrderStatus; created_at: string }[];
}

export function OrderTracker({ status, events = [] }: OrderTrackerProps) {
  if (status === 'Cancelled') {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-red-500/25 bg-red-500/10 px-3 py-2 text-sm font-medium text-red-300">
        <X className="h-4 w-4" /> This order was cancelled
      </div>
    );
  }

  const currentStage = STAGES.indexOf(status);

  return (
    <ol className="grid grid-cols-4 gap-1">
      {STAGES.map((stage, index) => {
        const done = index <= currentStage;
        const event = events.filter((e) => e.status === stage).slice(-1)[0];
        return (
          <li key={stage} className="relative">
            <div
              className={`absolute left-0 right-0 top-4 h-0.5 ${
                index === 0 ? 'hidden' : index <= currentStage ? 'bg-mint-500' : 'bg-white/10'
              }`}
            />
            <div className="relative flex flex-col items-center gap-1.5 text-center">
              <span
                className={`grid h-8 w-8 place-items-center rounded-full border-2 text-[11px] font-bold transition ${
                  done
                    ? 'border-mint-500 bg-mint-500 text-night-950'
                    : 'border-white/15 bg-night-800 text-mist-400'
                }`}
              >
                {done ? <Check className="h-4 w-4" strokeWidth={3} /> : index + 1}
              </span>
              <span className={`text-[11px] font-semibold ${done ? 'text-white' : 'text-mist-400'}`}>
                {stage}
              </span>
              {event && <span className="text-[10px] text-mist-500">{formatDateTime(event.created_at)}</span>}
            </div>
          </li>
        );
      })}
    </ol>
  );
}

export function statusBadgeClass(status: OrderStatus): string {
  switch (status) {
    case 'Pending':
      return 'bg-amber-500/15 text-amber-300';
    case 'Confirmed':
      return 'bg-ice-400/15 text-ice-300';
    case 'Shipped':
      return 'bg-violet-500/15 text-violet-300';
    case 'Delivered':
      return 'bg-emerald-500/15 text-emerald-300';
    case 'Cancelled':
      return 'bg-red-500/15 text-red-300';
    default:
      return 'bg-white/10 text-mist-200';
  }
}

export { ALL_ORDER_STATUSES };
