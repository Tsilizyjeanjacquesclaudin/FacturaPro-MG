import { useState } from 'react';
import { useNavigate, useParams, Link } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ArrowLeft } from 'lucide-react';
import { formatAmount, formatDate } from '@/lib/data';
import { Payment } from '@/types';
import { toast } from 'sonner';

export default function PaymentPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getInvoiceById, updateInvoice, getClientById } = useData();
  
  const invoice = getInvoiceById(id || '');
  
  const [formData, setFormData] = useState({
    amount: invoice ? invoice.total - invoice.amountPaid : 0,
    date: new Date().toISOString().split('T')[0],
    method: 'Virement',
    notes: '',
  });

  if (!invoice) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Facture non trouvée</p>
          <Link to="/invoices">
            <Button variant="outline" className="mt-4">
              Retour aux factures
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const client = getClientById(invoice.clientId);
  const remaining = invoice.total - invoice.amountPaid;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (formData.amount <= 0) {
      toast.error('Le montant doit être supérieur à 0');
      return;
    }

    if (formData.amount > remaining) {
      toast.error('Le montant ne peut pas dépasser le reste à payer');
      return;
    }

    const payment: Payment = {
      id: String(Date.now()),
      invoiceId: invoice.id,
      amount: formData.amount,
      date: new Date(formData.date),
      method: formData.method,
      notes: formData.notes || undefined,
    };

    const newAmountPaid = invoice.amountPaid + formData.amount;
    const newStatus = newAmountPaid >= invoice.total ? 'paid' : 'partial';

    await updateInvoice({
      ...invoice,
      amountPaid: newAmountPaid,
      status: newStatus,
      payments: [...invoice.payments, payment],
      updatedAt: new Date(),
    });

    toast.success('Paiement enregistré avec succès');
    navigate(`/invoices/${invoice.id}`);
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-xl mx-auto">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to={`/invoices/${invoice.id}`}>
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">Enregistrer un paiement</h1>
            <p className="text-muted-foreground">FACTURE N°{invoice.number}</p>
          </div>
        </div>

        {/* Invoice Summary */}
        <div className="bg-card rounded-xl border border-border p-6">
          <h2 className="font-semibold mb-4">Récapitulatif</h2>
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Client</span>
              <span className="font-medium">{client?.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Date d'échéance</span>
              <span>{formatDate(invoice.dueDate)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Montant total</span>
              <span>{formatAmount(invoice.total)} Ar</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Déjà payé</span>
              <span className="text-primary">{formatAmount(invoice.amountPaid)} Ar</span>
            </div>
            <div className="flex justify-between text-lg font-bold pt-2 border-t border-border">
              <span>Reste à payer</span>
              <span className="text-destructive">{formatAmount(remaining)} Ar</span>
            </div>
          </div>
        </div>

        {/* Payment Form */}
        <form onSubmit={handleSubmit} className="bg-card rounded-xl border border-border p-6 space-y-4">
          <h2 className="font-semibold">Nouveau paiement</h2>
          
          <div>
            <Label htmlFor="amount">Montant (Ar) *</Label>
            <Input
              id="amount"
              type="number"
              value={formData.amount || ''}
              onChange={(e) => setFormData({ ...formData, amount: parseFloat(e.target.value) || 0 })}
              max={remaining}
              placeholder="Montant du paiement"
            />
            <p className="text-xs text-muted-foreground mt-1">
              Maximum : {formatAmount(remaining)} Ar
            </p>
          </div>

          <div>
            <Label htmlFor="date">Date du paiement</Label>
            <Input
              id="date"
              type="date"
              value={formData.date}
              onChange={(e) => setFormData({ ...formData, date: e.target.value })}
            />
          </div>

          <div>
            <Label htmlFor="method">Mode de paiement</Label>
            <Select value={formData.method} onValueChange={(v) => setFormData({ ...formData, method: v })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="Virement">Virement bancaire</SelectItem>
                <SelectItem value="Chèque">Chèque</SelectItem>
                <SelectItem value="Espèces">Espèces</SelectItem>
                <SelectItem value="Mobile Money">Mobile Money</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label htmlFor="notes">Notes (optionnel)</Label>
            <Textarea
              id="notes"
              value={formData.notes}
              onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
              placeholder="Référence du paiement, commentaires..."
              rows={2}
            />
          </div>

          <div className="flex gap-4 pt-4">
            <Link to={`/invoices/${invoice.id}`} className="flex-1">
              <Button type="button" variant="outline" className="w-full">
                Annuler
              </Button>
            </Link>
            <Button type="submit" className="flex-1">
              Enregistrer le paiement
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}
