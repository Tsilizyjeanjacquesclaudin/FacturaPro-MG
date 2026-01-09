import { cn } from '@/lib/utils';
import { Quote, Invoice } from '@/types';
import { getQuoteStatusLabel, getInvoiceStatusLabel } from '@/lib/data';

interface QuoteStatusBadgeProps {
  status: Quote['status'];
}

interface InvoiceStatusBadgeProps {
  status: Invoice['status'];
}

export function QuoteStatusBadge({ status }: QuoteStatusBadgeProps) {
  const styles: Record<Quote['status'], string> = {
    draft: 'bg-muted text-muted-foreground',
    sent: 'bg-blue-100 text-blue-700',
    validated: 'bg-green-100 text-green-700',
    refused: 'bg-red-100 text-red-700',
    invoiced: 'bg-purple-100 text-purple-700',
  };

  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
      styles[status]
    )}>
      {getQuoteStatusLabel(status)}
    </span>
  );
}

export function InvoiceStatusBadge({ status }: InvoiceStatusBadgeProps) {
  const styles: Record<Invoice['status'], string> = {
    unpaid: 'bg-yellow-100 text-yellow-700',
    partial: 'bg-orange-100 text-orange-700',
    paid: 'bg-green-100 text-green-700',
    overdue: 'bg-red-100 text-red-700',
  };

  return (
    <span className={cn(
      'inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium',
      styles[status]
    )}>
      {getInvoiceStatusLabel(status)}
    </span>
  );
}
