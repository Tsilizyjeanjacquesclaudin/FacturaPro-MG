import { useState } from 'react';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { StatCard } from '@/components/StatCard';
import { QuoteStatusBadge, InvoiceStatusBadge } from '@/components/StatusBadge';
import { formatAmount, formatDate } from '@/lib/data';
import { 
  FileText, 
  Receipt, 
  Users, 
  TrendingUp,
  AlertTriangle,
  Clock,
  ArrowRight
} from 'lucide-react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const { clients, quotes, invoices, getClientById } = useData();

  // Calculate stats
  const pendingQuotes = quotes.filter(q => q.status === 'sent' || q.status === 'draft').length;
  const unpaidInvoices = invoices.filter(i => i.status === 'unpaid' || i.status === 'partial' || i.status === 'overdue');
  const unpaidTotal = unpaidInvoices.reduce((sum, i) => sum + (i.total - i.amountPaid), 0);
  const paidInvoices = invoices.filter(i => i.status === 'paid');
  const totalRevenue = paidInvoices.reduce((sum, i) => sum + i.total, 0);
  
  // Overdue invoices
  const overdueInvoices = invoices.filter(i => i.status === 'overdue');
  
  // Soon due invoices (within 7 days)
  const today = new Date();
  const sevenDaysFromNow = new Date(today.getTime() + 7 * 24 * 60 * 60 * 1000);
  const soonDueInvoices = invoices.filter(i => {
    if (i.status === 'paid') return false;
    const dueDate = new Date(i.dueDate);
    return dueDate >= today && dueDate <= sevenDaysFromNow;
  });

  // Recent activities
  const recentQuotes = [...quotes]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);
  
  const recentInvoices = [...invoices]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 5);

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Tableau de bord</h1>
          <p className="text-muted-foreground">Vue d'ensemble de votre activité</p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            title="Devis en attente"
            value={pendingQuotes}
            icon={<FileText className="h-6 w-6" />}
          />
          <StatCard
            title="Factures impayées"
            value={formatAmount(unpaidTotal) + ' Ar'}
            subtitle={`${unpaidInvoices.length} facture(s)`}
            icon={<Receipt className="h-6 w-6" />}
          />
          <StatCard
            title="Clients"
            value={clients.length}
            icon={<Users className="h-6 w-6" />}
          />
          <StatCard
            title="Chiffre d'affaires"
            value={formatAmount(totalRevenue) + ' Ar'}
            subtitle="Factures payées"
            icon={<TrendingUp className="h-6 w-6" />}
          />
        </div>

        {/* Alerts */}
        {(overdueInvoices.length > 0 || soonDueInvoices.length > 0) && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {overdueInvoices.length > 0 && (
              <div className="bg-red-50 border border-red-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <AlertTriangle className="h-5 w-5 text-red-600" />
                  <h3 className="font-semibold text-red-800">Factures en retard</h3>
                </div>
                <div className="space-y-2">
                  {overdueInvoices.map(invoice => (
                    <Link 
                      key={invoice.id}
                      to={`/invoices/${invoice.id}`}
                      className="flex items-center justify-between p-2 bg-card rounded-lg hover:bg-accent transition-colors"
                    >
                      <div>
                        <p className="font-medium text-sm">Facture N°{invoice.number}</p>
                        <p className="text-xs text-muted-foreground">
                          {getClientById(invoice.clientId)?.name}
                        </p>
                      </div>
                      <p className="font-semibold text-red-600">
                        {formatAmount(invoice.total - invoice.amountPaid)} Ar
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {soonDueInvoices.length > 0 && (
              <div className="bg-yellow-50 border border-yellow-200 rounded-xl p-4">
                <div className="flex items-center gap-3 mb-3">
                  <Clock className="h-5 w-5 text-yellow-600" />
                  <h3 className="font-semibold text-yellow-800">Échéances proches (7 jours)</h3>
                </div>
                <div className="space-y-2">
                  {soonDueInvoices.map(invoice => (
                    <Link 
                      key={invoice.id}
                      to={`/invoices/${invoice.id}`}
                      className="flex items-center justify-between p-2 bg-card rounded-lg hover:bg-accent transition-colors"
                    >
                      <div>
                        <p className="font-medium text-sm">Facture N°{invoice.number}</p>
                        <p className="text-xs text-muted-foreground">
                          Échéance : {formatDate(invoice.dueDate)}
                        </p>
                      </div>
                      <p className="font-semibold text-yellow-600">
                        {formatAmount(invoice.total - invoice.amountPaid)} Ar
                      </p>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Recent Activity */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recent Quotes */}
          <div className="bg-card rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">Devis récents</h2>
              <Link to="/quotes" className="text-sm text-primary hover:underline flex items-center gap-1">
                Voir tout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="space-y-3">
              {recentQuotes.map(quote => (
                <Link
                  key={quote.id}
                  to={`/quotes/${quote.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <FileText className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">DEVIS N°{quote.number}</p>
                      <p className="text-xs text-muted-foreground">
                        {getClientById(quote.clientId)?.name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatAmount(quote.total)} Ar</p>
                    <QuoteStatusBadge status={quote.status} />
                  </div>
                </Link>
              ))}
              {recentQuotes.length === 0 && (
                <p className="text-muted-foreground text-center py-4">Aucun devis</p>
              )}
            </div>
          </div>

          {/* Recent Invoices */}
          <div className="bg-card rounded-xl border border-border p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-semibold text-lg">Factures récentes</h2>
              <Link to="/invoices" className="text-sm text-primary hover:underline flex items-center gap-1">
                Voir tout <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
            <div className="space-y-3">
              {recentInvoices.map(invoice => (
                <Link
                  key={invoice.id}
                  to={`/invoices/${invoice.id}`}
                  className="flex items-center justify-between p-3 rounded-lg hover:bg-accent transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-10 rounded-lg bg-primary/10 flex items-center justify-center">
                      <Receipt className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <p className="font-medium text-sm">FACTURE N°{invoice.number}</p>
                      <p className="text-xs text-muted-foreground">
                        {getClientById(invoice.clientId)?.name}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-sm">{formatAmount(invoice.total)} Ar</p>
                    <InvoiceStatusBadge status={invoice.status} />
                  </div>
                </Link>
              ))}
              {recentInvoices.length === 0 && (
                <p className="text-muted-foreground text-center py-4">Aucune facture</p>
              )}
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
}
