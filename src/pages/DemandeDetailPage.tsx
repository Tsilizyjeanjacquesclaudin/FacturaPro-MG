import { useParams, useNavigate, Link } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useData } from '@/contexts/DataContext';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { ArrowLeft, Edit, FileText, Receipt, Truck, ExternalLink } from 'lucide-react';
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';

export default function DemandeDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getDemandeById, getClientById, getQuoteById, getInvoiceById } = useData();

  const demande = id ? getDemandeById(id) : null;
  const client = demande ? getClientById(demande.clientId) : null;
  const quote = demande?.quoteId ? getQuoteById(demande.quoteId) : null;
  const invoice = demande?.invoiceId ? getInvoiceById(demande.invoiceId) : null;

  if (!demande) {
    return (
      <Layout>
        <div className="text-center py-12">
          <h2 className="text-xl font-semibold text-foreground">Demande non trouvée</h2>
          <Button className="mt-4" onClick={() => navigate('/demandes')}>
            Retour aux demandes
          </Button>
        </div>
      </Layout>
    );
  }

  const getQuoteStatusBadge = () => {
    if (!quote) return null;
    const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
      draft: { label: 'Brouillon', variant: 'secondary' },
      sent: { label: 'Envoyé', variant: 'default' },
      validated: { label: 'Validé', variant: 'default' },
      refused: { label: 'Refusé', variant: 'destructive' },
      invoiced: { label: 'Facturé', variant: 'default' },
    };
    return statusConfig[quote.status];
  };

  const getInvoiceStatusBadge = () => {
    if (!invoice) return null;
    const statusConfig: Record<string, { label: string; variant: 'default' | 'secondary' | 'destructive' | 'outline' }> = {
      unpaid: { label: 'Non payée', variant: 'secondary' },
      partial: { label: 'Partiel', variant: 'outline' },
      paid: { label: 'Payée', variant: 'default' },
      overdue: { label: 'En retard', variant: 'destructive' },
    };
    return statusConfig[invoice.status];
  };

  const quoteStatus = getQuoteStatusBadge();
  const invoiceStatus = getInvoiceStatusBadge();

  const hasSupplierInfo = demande.supplierName || demande.supplierReference || demande.supplierNotes;
  const hasPurchaseOrder = demande.clientPurchaseOrderUrl;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-center gap-4">
            <Button variant="ghost" size="icon" onClick={() => navigate('/demandes')}>
              <ArrowLeft className="h-5 w-5" />
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Détails de la demande</h1>
              <p className="text-muted-foreground">
                {format(new Date(demande.date), 'dd MMMM yyyy', { locale: fr })}
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <Button variant="outline" onClick={() => navigate(`/demandes/${id}/edit`)}>
              <Edit className="mr-2 h-4 w-4" />
              Modifier
            </Button>
            {!demande.quoteId && (
              <Button onClick={() => navigate(`/quotes/new?demandeId=${demande.id}`)}>
                <FileText className="mr-2 h-4 w-4" />
                Créer un devis
              </Button>
            )}
            {demande.quoteId && !demande.invoiceId && (
              <Button onClick={() => navigate(`/invoices/new?demandeId=${demande.id}`)}>
                <Receipt className="mr-2 h-4 w-4" />
                Créer une facture
              </Button>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Objet du mail</CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-foreground font-medium">{demande.mailSubject}</p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Contenu de la demande</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="whitespace-pre-wrap text-foreground">
                  {demande.mailContent || <span className="text-muted-foreground italic">Aucun contenu</span>}
                </div>
              </CardContent>
            </Card>

            {/* Supplier Info */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Truck className="h-5 w-5" />
                  Informations fournisseur
                </CardTitle>
              </CardHeader>
              <CardContent>
                {hasSupplierInfo ? (
                  <div className="space-y-3">
                    {demande.supplierName && (
                      <div>
                        <p className="text-sm text-muted-foreground">Fournisseur</p>
                        <p className="font-medium text-foreground">{demande.supplierName}</p>
                      </div>
                    )}
                    {demande.supplierReference && (
                      <div>
                        <p className="text-sm text-muted-foreground">Référence</p>
                        <p className="font-medium text-foreground">{demande.supplierReference}</p>
                      </div>
                    )}
                    {demande.supplierNotes && (
                      <div>
                        <p className="text-sm text-muted-foreground">Notes</p>
                        <p className="text-foreground whitespace-pre-wrap">{demande.supplierNotes}</p>
                      </div>
                    )}
                  </div>
                ) : (
                  <p className="text-muted-foreground italic">Aucune information fournisseur</p>
                )}
              </CardContent>
            </Card>

            {/* Client Purchase Order */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <FileText className="h-5 w-5" />
                  Bon de commande client
                </CardTitle>
              </CardHeader>
              <CardContent>
                {hasPurchaseOrder ? (
                  <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                    <FileText className="h-8 w-8 text-primary" />
                    <div className="flex-1">
                      <p className="font-medium text-foreground">
                        {demande.clientPurchaseOrderFilename || 'Bon de commande'}
                      </p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      asChild
                    >
                      <a 
                        href={demande.clientPurchaseOrderUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                      >
                        <ExternalLink className="mr-2 h-4 w-4" />
                        Voir
                      </a>
                    </Button>
                  </div>
                ) : (
                  <p className="text-muted-foreground italic">Aucun bon de commande importé</p>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Client</CardTitle>
              </CardHeader>
              <CardContent>
                {client ? (
                  <div className="space-y-1">
                    <p className="font-semibold text-foreground">{client.name}</p>
                    <p className="text-sm text-muted-foreground">{client.address}</p>
                    <p className="text-sm text-muted-foreground">{client.city}, {client.country}</p>
                    {client.email && <p className="text-sm text-muted-foreground">{client.email}</p>}
                    {client.phone && <p className="text-sm text-muted-foreground">{client.phone}</p>}
                  </div>
                ) : (
                  <p className="text-muted-foreground">Client inconnu</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Devis associé</CardTitle>
              </CardHeader>
              <CardContent>
                {quote ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Link to={`/quotes/${quote.id}`} className="text-primary hover:underline font-medium">
                        Devis N° {quote.number}
                      </Link>
                      {quoteStatus && (
                        <Badge variant={quoteStatus.variant}>{quoteStatus.label}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Montant: {quote.total.toLocaleString('fr-FR')} Ar
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Aucun devis associé</p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Facture associée</CardTitle>
              </CardHeader>
              <CardContent>
                {invoice ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <Link to={`/invoices/${invoice.id}`} className="text-primary hover:underline font-medium">
                        Facture N° {invoice.number}
                      </Link>
                      {invoiceStatus && (
                        <Badge variant={invoiceStatus.variant}>{invoiceStatus.label}</Badge>
                      )}
                    </div>
                    <p className="text-sm text-muted-foreground">
                      Montant: {invoice.total.toLocaleString('fr-FR')} Ar
                    </p>
                  </div>
                ) : (
                  <p className="text-muted-foreground">Aucune facture associée</p>
                )}
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </Layout>
  );
}