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
import { Switch } from '@/components/ui/switch';
import { ArrowLeft, Plus, Trash2, Eye, Clock } from 'lucide-react';
import { Quote, LineItem } from '@/types';
import { toast } from 'sonner';

const LABOR_RATE = 80000; // 1H = 80 000 Ar

export default function QuoteFormPage() {
  const { id } = useParams();
  const [searchParams] = useSearchParams();
  const demandeId = searchParams.get('demandeId');
  const navigate = useNavigate();
  const { clients, quotes, addQuote, updateQuote, getQuoteById, getDemandeById, updateDemande } = useData();
  
  const existingQuote = id ? getQuoteById(id) : null;
  const demande = demandeId ? getDemandeById(demandeId) : null;
  const isEditing = !!existingQuote;
  
  const currentYear = new Date().getFullYear();
  const quoteCount = quotes.filter(q => q.number.includes(`/${String(currentYear).slice(-2)}`)).length;
  const defaultNumber = existingQuote?.number || `${String(quoteCount + 1).padStart(3, '0')}/${String(currentYear).slice(-2)}`;

  const [formData, setFormData] = useState({
    clientId: existingQuote?.clientId || demande?.clientId || '',
    reference: existingQuote?.reference || demande?.mailSubject || '',
    description: existingQuote?.description || demande?.mailContent || '',
    discountPercent: existingQuote?.discountPercent || 0,
    status: existingQuote?.status || 'draft' as Quote['status'],
    deliveryNotes: existingQuote?.deliveryNotes || 'Disponibilité : Articles disponibles en stock ou en importation.\nDélai de livraison : 10 à 15 jours ouvrables.',
  });

  const [items, setItems] = useState<LineItem[]>(
    existingQuote?.items || [
      { id: '1', designation: '', quantity: '', unitPrice: 0, total: 0 },
    ]
  );

  // Main d'oeuvre state
  const [laborEnabled, setLaborEnabled] = useState(false);
  const [laborHours, setLaborHours] = useState(1);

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
    
    // Recalculate total if unitPrice or quantity changes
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
  const discount = subtotal * (formData.discountPercent / 100);
  const total = subtotal - discount;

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

  const buildQuote = (): Quote => ({
    id: existingQuote?.id || String(Date.now()),
    number: defaultNumber,
    date: existingQuote?.date || new Date(),
    clientId: formData.clientId,
    reference: formData.reference,
    description: formData.description,
    items: getAllItems(),
    subtotal,
    discount,
    discountPercent: formData.discountPercent,
    total,
    status: formData.status,
    deliveryNotes: formData.deliveryNotes,
    createdAt: existingQuote?.createdAt || new Date(),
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

    if (items.every(item => !item.designation)) {
      toast.error('Veuillez ajouter au moins un élément');
      return;
    }

    const quoteData = {
      number: defaultNumber,
      date: existingQuote?.date || new Date(),
      clientId: formData.clientId,
      reference: formData.reference,
      description: formData.description,
      items: getAllItems(),
      subtotal,
      discount,
      discountPercent: formData.discountPercent,
      total,
      status: formData.status,
      deliveryNotes: formData.deliveryNotes,
    };

    if (isEditing && existingQuote) {
      await updateQuote({
        ...existingQuote,
        ...quoteData,
        updatedAt: new Date(),
      });
      toast.success('Devis modifié avec succès');
    } else {
      const newQuote = await addQuote(quoteData);
      
      // Link quote to demande if created from demande
      if (newQuote && demandeId && demande) {
        await updateDemande({
          ...demande,
          quoteId: newQuote.id,
          updatedAt: new Date(),
        });
      }
      
      if (newQuote) {
        toast.success('Devis créé avec succès');
      } else {
        toast.error('Erreur lors de la création du devis');
        return;
      }
    }

    navigate('/quotes');
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Link to="/quotes">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-5 w-5" />
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isEditing ? `Modifier DEVIS N°${defaultNumber}` : 'Nouveau devis'}
            </h1>
            <p className="text-muted-foreground">
              {isEditing ? 'Modifiez les informations du devis' : `DEVIS N°${defaultNumber}`}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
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

              <div>
                <Label htmlFor="reference">Référence / Objet *</Label>
                <Input
                  id="reference"
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  placeholder="Travaux à effectuer sur..."
                />
              </div>

              <div>
                <Label htmlFor="description">Description détaillée</Label>
                <Textarea
                  id="description"
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  placeholder="Détails des travaux (un par ligne)..."
                  rows={4}
                />
              </div>

              <div>
                <Label htmlFor="deliveryNotes">Notes de livraison / Disponibilité</Label>
                <Textarea
                  id="deliveryNotes"
                  value={formData.deliveryNotes}
                  onChange={(e) => setFormData({ ...formData, deliveryNotes: e.target.value })}
                  placeholder="Une note par ligne (ex: Disponibilité : En stock)"
                  rows={3}
                />
                <p className="text-xs text-muted-foreground mt-1">Chaque ligne sera affichée avec un tiret dans le document</p>
              </div>

              <div>
                <Label htmlFor="status">Statut</Label>
                <Select value={formData.status} onValueChange={(v) => setFormData({ ...formData, status: v as Quote['status'] })}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="draft">Brouillon</SelectItem>
                    <SelectItem value="sent">Envoyé</SelectItem>
                    <SelectItem value="validated">Validé</SelectItem>
                    <SelectItem value="refused">Refusé</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="bg-card rounded-xl border border-border p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-semibold">Lignes du devis</h2>
                <Button type="button" variant="outline" size="sm" onClick={addItem} className="gap-2">
                  <Plus className="h-4 w-4" />
                  Ajouter
                </Button>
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
                <div className="flex justify-between items-center">
                  <span className="text-muted-foreground">Sous-total HT</span>
                  <span className="font-medium">{subtotal.toLocaleString('fr-FR')} Ar</span>
                </div>
                <div className="flex items-center gap-4">
                  <Label className="text-muted-foreground whitespace-nowrap">Remise (%)</Label>
                  <Input
                    type="number"
                    value={formData.discountPercent || ''}
                    onChange={(e) => setFormData({ ...formData, discountPercent: parseFloat(e.target.value) || 0 })}
                    className="w-20"
                    min={0}
                    max={100}
                  />
                  <span className="text-muted-foreground">= {discount.toLocaleString('fr-FR')} Ar</span>
                </div>
                <div className="flex justify-between items-center text-lg font-bold">
                  <span>Total</span>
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
                {isEditing ? 'Enregistrer' : 'Créer le devis'}
              </Button>
            </div>
          </form>

          {/* Preview */}
          {showPreview && formData.clientId && (
            <div className="animate-fade-in">
              <DocumentPreview type="quote" document={buildQuote()} />
            </div>
          )}
        </div>
      </div>
    </Layout>
  );
}