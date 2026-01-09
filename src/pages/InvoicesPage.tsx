import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { InvoiceStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, 
  Search, 
  Receipt,
  Eye,
  Edit2,
  Trash2,
  CreditCard
} from 'lucide-react';
import { formatAmount, formatDate } from '@/lib/data';
import { toast } from 'sonner';

export default function InvoicesPage() {
  const { invoices, getClientById, deleteInvoice } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredInvoices = invoices.filter(invoice => {
    const client = getClientById(invoice.clientId);
    const matchesSearch = 
      invoice.number.includes(searchQuery) ||
      invoice.reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || invoice.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette facture ?')) {
      deleteInvoice(id);
      toast.success('Facture supprimée');
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Factures</h1>
            <p className="text-muted-foreground">Gérez vos factures et paiements</p>
          </div>
          <Link to="/invoices/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Nouvelle facture
            </Button>
          </Link>
        </div>

        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher par numéro, client ou référence..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-full sm:w-48">
              <SelectValue placeholder="Tous les statuts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous les statuts</SelectItem>
              <SelectItem value="unpaid">Non payée</SelectItem>
              <SelectItem value="partial">Partiellement payée</SelectItem>
              <SelectItem value="paid">Payée</SelectItem>
              <SelectItem value="overdue">En retard</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Invoices Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">N° Facture</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Échéance</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Montant</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Payé</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Statut</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredInvoices.map(invoice => {
                  const client = getClientById(invoice.clientId);
                  return (
                    <tr key={invoice.id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <Receipt className="h-4 w-4 text-primary" />
                          <span className="font-medium">{invoice.number}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{formatDate(invoice.date)}</td>
                      <td className="py-3 px-4 text-muted-foreground">{formatDate(invoice.dueDate)}</td>
                      <td className="py-3 px-4">{client?.name || 'N/A'}</td>
                      <td className="py-3 px-4 text-right font-medium">{formatAmount(invoice.total)} Ar</td>
                      <td className="py-3 px-4 text-right text-muted-foreground">{formatAmount(invoice.amountPaid)} Ar</td>
                      <td className="py-3 px-4">
                        <InvoiceStatusBadge status={invoice.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/invoices/${invoice.id}`}>
                            <Button variant="ghost" size="icon" title="Voir">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link to={`/invoices/${invoice.id}/edit`}>
                            <Button variant="ghost" size="icon" title="Modifier">
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </Link>
                          {invoice.status !== 'paid' && (
                            <Link to={`/invoices/${invoice.id}/payment`}>
                              <Button variant="ghost" size="icon" title="Enregistrer un paiement">
                                <CreditCard className="h-4 w-4" />
                              </Button>
                            </Link>
                          )}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Supprimer"
                            onClick={() => handleDelete(invoice.id)}
                            className="text-destructive hover:text-destructive"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {filteredInvoices.length === 0 && (
            <div className="text-center py-12">
              <Receipt className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucune facture trouvée</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
