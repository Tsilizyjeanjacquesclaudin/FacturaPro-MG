import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { QuoteStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  Plus, 
  Search, 
  FileText,
  Eye,
  Edit2,
  Copy,
  ArrowRightLeft,
  Trash2
} from 'lucide-react';
import { formatAmount, formatDate, getQuoteStatusLabel } from '@/lib/data';
import { Quote } from '@/types';
import { toast } from 'sonner';

export default function QuotesPage() {
  const { quotes, clients, getClientById, deleteQuote, addQuote, convertQuoteToInvoice } = useData();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');

  const filteredQuotes = quotes.filter(quote => {
    const client = getClientById(quote.clientId);
    const matchesSearch = 
      quote.number.includes(searchQuery) ||
      quote.reference.toLowerCase().includes(searchQuery.toLowerCase()) ||
      client?.name.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || quote.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const handleDuplicate = async (quote: Quote) => {
    const currentYear = new Date().getFullYear();
    const quoteCount = quotes.filter(q => q.number.includes(`/${String(currentYear).slice(-2)}`)).length;
    
    const newQuote = await addQuote({
      ...quote,
      number: `${String(quoteCount + 1).padStart(3, '0')}/${String(currentYear).slice(-2)}`,
      date: new Date(),
      status: 'draft',
    });
    
    if (newQuote) {
      toast.success('Devis dupliqué');
    } else {
      toast.error('Erreur lors de la duplication');
    }
  };

  const handleConvertToInvoice = async (quoteId: string) => {
    const invoice = await convertQuoteToInvoice(quoteId);
    if (invoice) {
      toast.success(`Facture N°${invoice.number} créée`);
    } else {
      toast.error('Erreur lors de la conversion');
    }
  };

  const handleDelete = (id: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer ce devis ?')) {
      deleteQuote(id);
      toast.success('Devis supprimé');
    }
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Devis</h1>
            <p className="text-muted-foreground">Gérez vos devis clients</p>
          </div>
          <Link to="/quotes/new">
            <Button className="gap-2">
              <Plus className="h-4 w-4" />
              Nouveau devis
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
              <SelectItem value="draft">Brouillon</SelectItem>
              <SelectItem value="sent">Envoyé</SelectItem>
              <SelectItem value="validated">Validé</SelectItem>
              <SelectItem value="refused">Refusé</SelectItem>
              <SelectItem value="invoiced">Facturé</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Quotes Table */}
        <div className="bg-card rounded-xl border border-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">N° Devis</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Client</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Référence</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Montant</th>
                  <th className="text-left py-3 px-4 font-medium text-muted-foreground">Statut</th>
                  <th className="text-right py-3 px-4 font-medium text-muted-foreground">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredQuotes.map(quote => {
                  const client = getClientById(quote.clientId);
                  return (
                    <tr key={quote.id} className="border-b border-border hover:bg-accent/50 transition-colors">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-primary" />
                          <span className="font-medium">{quote.number}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-muted-foreground">{formatDate(quote.date)}</td>
                      <td className="py-3 px-4">{client?.name || 'N/A'}</td>
                      <td className="py-3 px-4 text-muted-foreground max-w-xs truncate">{quote.reference}</td>
                      <td className="py-3 px-4 text-right font-medium">{formatAmount(quote.total)} Ar</td>
                      <td className="py-3 px-4">
                        <QuoteStatusBadge status={quote.status} />
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex items-center justify-end gap-1">
                          <Link to={`/quotes/${quote.id}`}>
                            <Button variant="ghost" size="icon" title="Voir">
                              <Eye className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Link to={`/quotes/${quote.id}/edit`}>
                            <Button variant="ghost" size="icon" title="Modifier">
                              <Edit2 className="h-4 w-4" />
                            </Button>
                          </Link>
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Dupliquer"
                            onClick={() => handleDuplicate(quote)}
                          >
                            <Copy className="h-4 w-4" />
                          </Button>
                          {quote.status === 'validated' && (
                            <Button 
                              variant="ghost" 
                              size="icon" 
                              title="Convertir en facture"
                              onClick={() => handleConvertToInvoice(quote.id)}
                            >
                              <ArrowRightLeft className="h-4 w-4" />
                            </Button>
                          )}
                          <Button 
                            variant="ghost" 
                            size="icon" 
                            title="Supprimer"
                            onClick={() => handleDelete(quote.id)}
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

          {filteredQuotes.length === 0 && (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 mx-auto text-muted-foreground mb-4" />
              <p className="text-muted-foreground">Aucun devis trouvé</p>
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}
