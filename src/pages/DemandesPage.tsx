import { useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useData } from '@/contexts/DataContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Badge } from '@/components/ui/badge';
import { Plus, Search, Eye, Edit, Trash2, FileText, Receipt, MoreHorizontal, Truck, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { toast } from '@/hooks/use-toast';

export default function DemandesPage() {
  const navigate = useNavigate();
  const { demandes, clients, quotes, invoices, deleteDemande, getQuoteById, getInvoiceById } = useData();
  const [searchQuery, setSearchQuery] = useState('');

  // Trier les demandes par date (plus récent en haut)
  const sortedAndFilteredDemandes = useMemo(() => {
    const filtered = demandes.filter(demande => {
      const client = clients.find(c => c.id === demande.clientId);
      const matchesSearch = 
        client?.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        demande.mailSubject.toLowerCase().includes(searchQuery.toLowerCase()) ||
        demande.mailContent.toLowerCase().includes(searchQuery.toLowerCase());
      return matchesSearch;
    });

    // Trier par date décroissante (plus récent en haut)
    return filtered.sort((a, b) => {
      // Convertir les dates en timestamps pour comparaison
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA; // Décroissant (plus récent d'abord)
    });
  }, [demandes, clients, searchQuery]);

  const handleDelete = (id: string) => {
    if (window.confirm('Êtes-vous sûr de vouloir supprimer cette demande ?')) {
      deleteDemande(id);
      toast({
        title: "Demande supprimée",
        description: "La demande a été supprimée avec succès.",
      });
    }
  };

  const getQuoteStatus = (quoteId?: string) => {
    if (!quoteId) return null;
    const quote = getQuoteById(quoteId);
    if (!quote) return null;
    
    const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
      draft: { label: 'Brouillon', variant: 'secondary' },
      sent: { label: 'Envoyé', variant: 'default' },
      validated: { label: 'Validé', variant: 'default' },
      refused: { label: 'Refusé', variant: 'destructive' },
      invoiced: { label: 'Facturé', variant: 'default' },
    };
    
    return { number: quote.number, ...statusLabels[quote.status] };
  };

  const getInvoiceStatus = (invoiceId?: string) => {
    if (!invoiceId) return null;
    const invoice = getInvoiceById(invoiceId);
    if (!invoice) return null;
    
    const statusLabels: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
      unpaid: { label: 'Non payée', variant: 'secondary' },
      partial: { label: 'Partiel', variant: 'outline' },
      paid: { label: 'Payée', variant: 'default' },
      overdue: { label: 'En retard', variant: 'destructive' },
    };
    
    return { number: invoice.number, ...statusLabels[invoice.status] };
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Demandes Clients</h1>
            <p className="text-muted-foreground">
              Gérez les demandes de vos clients - Triées par date (plus récentes en haut)
            </p>
          </div>
          <Button asChild>
            <Link to="/demandes/new">
              <Plus className="mr-2 h-4 w-4" />
              Nouvelle demande
            </Link>
          </Button>
        </div>

        {/* Search */}
        <div className="flex items-center gap-4">
          <div className="relative flex-1 max-w-sm">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Rechercher par client, objet ou contenu..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Info nombre de demandes */}
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>
            {sortedAndFilteredDemandes.length} demande{sortedAndFilteredDemandes.length > 1 ? 's' : ''} trouvée{sortedAndFilteredDemandes.length > 1 ? 's' : ''}
          </span>
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-blue-500"></span>
            Tri automatique: plus récent → plus ancien
          </span>
        </div>

        {/* Table */}
        <div className="rounded-lg border border-border bg-card">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead className="w-[120px]">Date</TableHead>
                <TableHead>Client</TableHead>
                <TableHead>Objet</TableHead>
                <TableHead>Fournisseur</TableHead>
                <TableHead>BC Client</TableHead>
                <TableHead>Devis</TableHead>
                <TableHead>Facture</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedAndFilteredDemandes.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={8} className="text-center py-8 text-muted-foreground">
                    Aucune demande trouvée
                  </TableCell>
                </TableRow>
              ) : (
                sortedAndFilteredDemandes.map((demande) => {
                  const client = clients.find(c => c.id === demande.clientId);
                  const quoteStatus = getQuoteStatus(demande.quoteId);
                  const invoiceStatus = getInvoiceStatus(demande.invoiceId);
                  
                  return (
                    <TableRow key={demande.id}>
                      <TableCell className="font-medium">
                        <div className="flex flex-col">
                          <span>{format(new Date(demande.date), 'dd/MM/yyyy', { locale: fr })}</span>
                          <span className="text-xs text-muted-foreground">
                            {format(new Date(demande.date), 'HH:mm', { locale: fr })}
                          </span>
                        </div>
                      </TableCell>
                      <TableCell>{client?.name || 'Client inconnu'}</TableCell>
                      <TableCell className="max-w-[200px] truncate" title={demande.mailSubject}>
                        {demande.mailSubject}
                      </TableCell>
                      <TableCell>
                        {demande.supplierName ? (
                          <div className="flex items-center gap-1">
                            <Truck className="h-3 w-3 text-muted-foreground" />
                            <span className="text-sm truncate max-w-[100px]" title={demande.supplierName}>
                              {demande.supplierName}
                            </span>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {demande.clientPurchaseOrderUrl ? (
                          <a 
                            href={demande.clientPurchaseOrderUrl} 
                            target="_blank" 
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-primary hover:underline text-sm"
                          >
                            <FileText className="h-3 w-3" />
                            Voir
                          </a>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {quoteStatus ? (
                          <div className="flex items-center gap-2">
                            <Link to={`/quotes/${demande.quoteId}`} className="text-primary hover:underline">
                              {quoteStatus.number}
                            </Link>
                            <Badge variant={quoteStatus.variant}>{quoteStatus.label}</Badge>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell>
                        {invoiceStatus ? (
                          <div className="flex items-center gap-2">
                            <Link to={`/invoices/${demande.invoiceId}`} className="text-primary hover:underline">
                              {invoiceStatus.number}
                            </Link>
                            <Badge variant={invoiceStatus.variant}>{invoiceStatus.label}</Badge>
                          </div>
                        ) : (
                          <span className="text-muted-foreground">-</span>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon">
                              <MoreHorizontal className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => navigate(`/demandes/${demande.id}`)}>
                              <Eye className="mr-2 h-4 w-4" />
                              Voir
                            </DropdownMenuItem>
                            <DropdownMenuItem onClick={() => navigate(`/demandes/${demande.id}/edit`)}>
                              <Edit className="mr-2 h-4 w-4" />
                              Modifier
                            </DropdownMenuItem>
                            {!demande.quoteId && (
                              <DropdownMenuItem onClick={() => navigate(`/quotes/new?demandeId=${demande.id}`)}>
                                <FileText className="mr-2 h-4 w-4" />
                                Créer un devis
                              </DropdownMenuItem>
                            )}
                            {demande.quoteId && !demande.invoiceId && getQuoteById(demande.quoteId)?.status === 'validated' && (
                              <DropdownMenuItem onClick={() => navigate(`/invoices/new?demandeId=${demande.id}&quoteId=${demande.quoteId}`)}>
                                <Receipt className="mr-2 h-4 w-4" />
                                Créer une facture
                              </DropdownMenuItem>
                            )}
                            <DropdownMenuItem 
                              onClick={() => handleDelete(demande.id)}
                              className="text-destructive"
                            >
                              <Trash2 className="mr-2 h-4 w-4" />
                              Supprimer
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </Layout>
  );
}