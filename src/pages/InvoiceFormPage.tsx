import { useState, useEffect } from 'react';
import { useNavigate, useParams, Link, useSearchParams } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { DocumentPreview } from '@/components/DocumentPreview';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Plus, Trash2, Eye, Clock, FileText } from 'lucide-react';
import { Invoice, LineItem } from '@/types';
import { toast } from 'sonner';

const LABOR_RATE = 80000; // 1H = 80 000 Ar

export default function InvoiceFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const demandeId = searchParams.get('demandeId');
  const quoteId = searchParams.get('quoteId');
  const navigate = useNavigate();
  const { 
    clients, 
    invoices,
    demandes,
    addInvoice, 
    updateInvoice, 
    getInvoiceById, 
    getDemandeById, 
    getQuoteById,
    updateDemande,
    updateQuote 
  } = useData();
  
  const existingInvoice = id ? getInvoiceById(id) : null;
  const demande = demandeId ? getDemandeById(demandeId) : null;
  const sourceQuote = quoteId ? getQuoteById(quoteId) : (demande?.quoteId ? getQuoteById(demande.quoteId) : null);
  const isEditing = !!existingInvoice;
  
  const currentYear = new Date().getFullYear();
  const invoiceCount = invoices.filter(i => i.number.includes(`/${String(currentYear).slice(-2)}`)).length;
  const defaultNumber = existingInvoice?.number || `${String(invoiceCount + 1).padStart(3, '0')}/${String(currentYear).slice(-2)}`;

  const [formData, setFormData] = useState({
    clientId: existingInvoice?.clientId || sourceQuote?.clientId || demande?.clientId || '',
    reference: existingInvoice?.reference || sourceQuote?.reference || demande?.mailSubject || '',
    description: existingInvoice?.description || sourceQuote?.description || demande?.mailContent || '',
    date: existingInvoice ? new Date(existingInvoice.date).toISOString().split('T')[0] : new Date().toISOString().split('T')[0],
    dueDate: existingInvoice ? new Date(existingInvoice.dueDate).toISOString().split('T')[0] : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
  });

  // Selected items from quote (for partial invoicing)
  const [selectedQuoteItems, setSelectedQuoteItems] = useState<Record<string, boolean>>({});
  const [showQuoteItemSelector, setShowQuoteItemSelector] = useState(!!sourceQuote && !isEditing);

  const [items, setItems] = useState<LineItem[]>(
    existingInvoice?.items || [
      { id: '1', designation: '', quantity: '', unitPrice: 0, total: 0 },
    ]
  );

  // Main d'oeuvre state
  const [laborEnabled, setLaborEnabled] = useState(false);
  const [laborHours, setLaborHours] = useState(1);

  // Initialize selected items from quote
  useEffect(() => {
    if (sourceQuote && !isEditing) {
      const initialSelection: Record<string, boolean> = {};
      sourceQuote.items.forEach(item => {
        initialSelection[item.id] = true;
      });
      setSelectedQuoteItems(initialSelection);
    }
  }, [sourceQuote, isEditing]);

  // Apply selected quote items to the form
  const applyQuoteItems = () => {
    if (!sourceQuote) return;
    
    const selectedItems = sourceQuote.items.filter(item => selectedQuoteItems[item.id]);
    
    // Separate labor items from regular items
    const laborItem = selectedItems.find(item => item.id === 'labor' || item.designation.toLowerCase().includes("main d'œuvre"));
    const regularItems = selectedItems.filter(item => item.id !== 'labor' && !item.designation.toLowerCase().includes("main d'œuvre"));
    
    if (laborItem) {
      setLaborEnabled(true);
      const hours = parseInt(laborItem.quantity.replace(/[^\d]/g, '')) || 1;
      setLaborHours(hours);
    }
    
    setItems(regularItems.length > 0 ? regularItems : [{ id: '1', designation: '', quantity: '', unitPrice: 0, total: 0 }]);
    setShowQuoteItemSelector(false);
    toast.success('Articles du devis importés');
  };

  const [showPreview, setShowPreview] = useState(false);

  const calculateTotal = (item: LineItem): number => {
    if (item.unitPrice > 0 && item.quantity) {
      const qty = parseFloat(item.quantity.replace(/[^\d.]/g, '')) || 1;
      return item.unitPrice * qty;
    }
    return item.total;
  };

  const handleItemChange = (index: number, field: keyof LineItem, value: string | number) => {
    const newItems = [...items];
    newItems[index] = { ...newItems[index], [field]: value };
    
    if (field === 'unitPrice' || field === 'quantity') {
      newItems[index].total = calculateTotal(newItems[index]);
    }
    
    setItems(newItems);
  };

  const addItem = () => {
    setItems([...items, { id: String(Date.now()), designation: '', quantity: '', unitPrice: 0, total: 0 }]);
  };

  const removeItem = (index: number) => {
    if (items.length > 1) {
      setItems(items.filter((_, i) => i !== index));
    }
  };

  const laborTotal = laborEnabled ? laborHours * LABOR_RATE : 0;
  const itemsSubtotal = items.reduce((sum, item) => sum + item.total, 0);
  const subtotal = itemsSubtotal + laborTotal;
  const total = subtotal;

  // Add labor as an item if enabled
  const getAllItems = (): LineItem[] => {
    if (laborEnabled && laborHours > 0) {
      const laborItem: LineItem = {
        id: 'labor',
        designation: `Main d'œuvre`,
        quantity: `${laborHours}H`,
        unitPrice: LABOR_RATE,
        total: laborTotal,
      };
      return [...items.filter(i => i.designation), laborItem];
    }
    return items.filter(i => i.designation);
  };

  const buildInvoice = (): Invoice => ({
    id: existingInvoice?.id || String(Date.now()),
    number: defaultNumber,
    date: new Date(formData.date),
    dueDate: new Date(formData.dueDate),
    clientId: formData.clientId,
    quoteId: sourceQuote?.id,
    reference: formData.reference,
    description: formData.description,
    items: getAllItems(),
    subtotal,
    total,
    amountPaid: existingInvoice?.amountPaid || 0,
    status: existingInvoice?.status || 'unpaid',
    payments: existingInvoice?.payments || [],
    createdAt: existingInvoice?.createdAt || new Date(),
    updatedAt: new Date(),
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientId) {
      toast.error('Veuillez sélectionner un client');
      return;
    }

    if (!formData.reference) {
      toast.error('Veuillez saisir une référence');
      return;
    }

    if (items.every(item => !item.designation) && !laborEnabled) {
      toast.error('Veuillez ajouter au moins un élément');
      return;
    }

    const invoiceData = {
      number: defaultNumber,
      date: new Date(formData.date),
      dueDate: new Date(formData.dueDate),
      clientId: formData.clientId,
      quoteId: sourceQuote?.id,
      reference: formData.reference,
      description: formData.description,
      items: getAllItems(),
      subtotal,
      total,
      amountPaid: existingInvoice?.amountPaid || 0,
      status: existingInvoice?.status || 'unpaid' as Invoice['status'],
      payments: existingInvoice?.payments || [],
    };

    if (isEditing && existingInvoice) {
      await updateInvoice({
        ...existingInvoice,
        ...invoiceData,
        updatedAt: new Date(),
      });
      toast.success('Facture modifiée avec succès');
    } else {
      const newInvoice = await addInvoice(invoiceData);
      
      if (!newInvoice) {
        toast.error('Erreur lors de la création de la facture');
        return;
      }
      
      // Link invoice to demande if created from demande
      if (demandeId && demande) {
        await updateDemande({
          ...demande,
          invoiceId: newInvoice.id,
          updatedAt: new Date(),
        });
      }
      
      // Update quote status to invoiced
      if (sourceQuote) {
        await updateQuote({
          ...sourceQuote,
          status: 'invoiced',
          updatedAt: new Date(),
        });
        
        // Find and update associated demande if we have a sourceQuote
        // This handles the case when invoice is created directly from quote detail page
        const associatedDemande = demandes.find(d => d.quoteId === sourceQuote.id);
        if (associatedDemande && !demandeId) {
          await updateDemande({
            ...associatedDemande,
            invoiceId: newInvoice.id,
            updatedAt: new Date(),
          });
        }
      }
      
      toast.success('Facture créée avec succès');
    }

    navigate('/invoices');
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/invoices">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isEditing ? `Modifier FACTURE N°${defaultNumber}` : 'Nouvelle facture'}
            </h1>
            <p className="text-muted-foreground">
              {isEditing ? 'Modifiez les informations de la facture' : `FACTURE N°${defaultNumber}`}
              {sourceQuote && ` (depuis devis N°${sourceQuote.number})`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Quote Item Selector */}
          {showQuoteItemSelector && sourceQuote && (
            <div className="lg:col-span-2 bg-card rounded-xl border border-border p-6 space-y-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-primary" />
                <h2 className="font-semibold">Sélectionnez les articles du devis à facturer</h2>
              </div>
              <p className="text-sm text-muted-foreground">
                Le devis N°{sourceQuote.number} contient les articles suivants. Cochez ceux que vous souhaitez inclure dans la facture.
              </p>
              
              <div className="space-y-2">
                {sourceQuote.items.map(item => (
                  <div key={item.id} className="flex items-start gap-3 p-3 bg-muted/50 rounded-lg">
                    <Checkbox
                      id={`item-${item.id}`}
                      checked={selectedQuoteItems[item.id] || false}
                      onCheckedChange={(checked) => 
                        setSelectedQuoteItems(prev => ({ ...prev, [item.id]: !!checked }))
                      }
                    />
                    <div className="flex-1">
                      <label htmlFor={`item-${item.id}`} className="font-medium cursor-pointer">
                        {item.designation}
                      </label>
                      <div className="text-sm text-muted-foreground">
                        Qté: {item.quantity} | Prix unit: {item.unitPrice.toLocaleString('fr-FR')} Ar | Total: {item.total.toLocaleString('fr-FR')} Ar
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              
              <div className="flex gap-4">
                <Button type="button" onClick={applyQuoteItems} className="flex-1">
                  Importer les articles sélectionnés
                </Button>
                <Button type="button" variant="outline" onClick={() => setShowQuoteItemSelector(false)}>
                  Annuler
                </Button>
              </div>
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
              <h2 className="font-semibold">Informations générales</h2>
              
              <div>
                <Label htmlFor="client">Client *</Label>
                <Select value={formData.clientId} onValueChange={(v) => setFormData({ ...formData, clientId: v })}>
                  <SelectTrigger>
                    <SelectValue placeholder="Sélectionner un client" />
                  </SelectTrigger>
                  <SelectContent>
                    {clients.map(client => (
                      <SelectItem key={client.id} value={client.id}>
                        {client.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="date">Date de facturation</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="dueDate">Date d'échéance</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={formData.dueDate}
                    onChange={(e) => setFormData({ ...formData, dueDate: e.target.value })}
                  />
                </div>
              </div>

              <div>
                <Label htmlFor="reference">Référence / Objet *</Label>
                <Input
                  id="reference"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  placeholder="Travaux effectués sur..."
                />
              </div>

              <div>
                <Label htmlFor="description">Description détaillée</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Détails des travaux..."
                  rows={3}
                />
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Lignes de la facture</h2>
                <div className="flex gap-2">
                  {sourceQuote && !showQuoteItemSelector && (
                    <Button type="button" variant="outline" size="sm" onClick={() => setShowQuoteItemSelector(true)} className="gap-2">
                      <FileText className="h-4 w-4" />
                      Importer du devis
                    </Button>
                  )}
                  <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-2">
                    <Plus className="h-4 w-4" />
                    Ajouter
                  </Button>
                </div>
              </div>
              
              {items.map((item, index) => (
                <div key={item.id} className="grid grid-cols-12 gap-2 items-start p-3 bg-muted/50 rounded-lg">
                  <div className="col-span-5">
                    <Label className="text-xs">Désignation</Label>
                    <Textarea
                      value={item.designation}
                      onChange={(e) => handleItemChange(index, 'designation', e.target.value)}
                      placeholder="Description"
                      rows={2}
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Quantité</Label>
                    <Input
                      value={item.quantity}
                      onChange={(e) => handleItemChange(index, 'quantity', e.target.value)}
                      placeholder="01"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Prix unit.</Label>
                    <Input
                      type="number"
                      value={item.unitPrice || ''}
                      onChange={(e) => handleItemChange(index, 'unitPrice', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                    />
                  </div>
                  <div className="col-span-2">
                    <Label className="text-xs">Total</Label>
                    <Input
                      type="number"
                      value={item.total || ''}
                      onChange={(e) => handleItemChange(index, 'total', parseFloat(e.target.value) || 0)}
                      placeholder="0"
                    />
                  </div>
                  <div className="col-span-1 pt-6">
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="icon"
                      onClick={() => removeItem(index)}
                      className="text-destructive hover:text-destructive"
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
              ))}

              {/* Main d'oeuvre section */}
              <div className="p-3 bg-muted/50 rounded-lg space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-muted-foreground" />
                    <Label className="font-medium">Main d'œuvre</Label>
                    <span className="text-xs text-muted-foreground">(1H = {LABOR_RATE.toLocaleString('fr-FR')} Ar)</span>
                  </div>
                  <Switch checked={laborEnabled} onCheckedChange={setLaborEnabled} />
                </div>
                
                {laborEnabled && (
                  <div className="flex items-center gap-4">
                    <div className="flex-1">
                      <Label className="text-xs">Nombre d'heures</Label>
                      <Input
                        type="number"
                        value={laborHours}
                        onChange={(e) => setLaborHours(Math.max(1, parseInt(e.target.value) || 1))}
                        min={1}
                        className="mt-1"
                      />
                    </div>
                    <div className="flex-1">
                      <Label className="text-xs">Total main d'œuvre</Label>
                      <div className="mt-1 p-2 bg-background rounded border border-border font-medium">
                        {laborTotal.toLocaleString('fr-FR')} Ar
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="pt-4 border-t border-border space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Sous-total articles</span>
                  <span className="font-medium">{itemsSubtotal.toLocaleString('fr-FR')} Ar</span>
                </div>
                {laborEnabled && (
                  <div className="flex justify-between items-center">
                    <span className="text-muted-foreground">Main d'œuvre ({laborHours}H)</span>
                    <span className="font-medium">{laborTotal.toLocaleString('fr-FR')} Ar</span>
                  </div>
                )}
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total HT</span>
                  <span className="text-primary">{total.toLocaleString('fr-FR')} Ar</span>
                </div>
              </div>
            </div>

            <div className="flex gap-4">
              <Button type="button" variant="outline" className="flex-1 gap-2" onClick={() => setShowPreview(!showPreview)}>
                <Eye className="h-4 w-4" />
                {showPreview ? 'Masquer aperçu' : 'Aperçu'}
              </Button>
              <Button type="submit" className="flex-1">
                {isEditing ? 'Enregistrer' : 'Créer la facture'}
              </Button>
            </div>
          </form>

          {/* Preview */}
          {showPreview && formData.clientId && (
            <div className="animate-fade-in">
              <DocumentPreview type="invoice" document={buildInvoice()} />
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}