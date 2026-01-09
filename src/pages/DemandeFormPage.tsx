import { useState, useEffect, useRef } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { useData } from '@/contexts/DataContext';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ArrowLeft, Save, Upload, FileText, X, Truck } from 'lucide-react';
import { toast } from '@/hooks/use-toast';
import { Demande } from '@/types';
import { supabase } from '@/integrations/supabase/client';

export default function DemandeFormPage() {
  const navigate = useNavigate();
  const { id } = useParams();
  const { clients, demandes, addDemande, updateDemande, getDemandeById } = useData();
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const isEditing = Boolean(id);
  const existingDemande = id ? getDemandeById(id) : null;

  const [formData, setFormData] = useState({
    date: new Date().toISOString().split('T')[0],
    clientId: '',
    mailSubject: '',
    mailContent: '',
    supplierName: '',
    supplierReference: '',
    supplierNotes: '',
  });

  const [purchaseOrderFile, setPurchaseOrderFile] = useState<File | null>(null);
  const [existingPurchaseOrderUrl, setExistingPurchaseOrderUrl] = useState<string | undefined>();
  const [existingPurchaseOrderFilename, setExistingPurchaseOrderFilename] = useState<string | undefined>();
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (existingDemande) {
      setFormData({
        date: new Date(existingDemande.date).toISOString().split('T')[0],
        clientId: existingDemande.clientId,
        mailSubject: existingDemande.mailSubject,
        mailContent: existingDemande.mailContent,
        supplierName: existingDemande.supplierName || '',
        supplierReference: existingDemande.supplierReference || '',
        supplierNotes: existingDemande.supplierNotes || '',
      });
      setExistingPurchaseOrderUrl(existingDemande.clientPurchaseOrderUrl);
      setExistingPurchaseOrderFilename(existingDemande.clientPurchaseOrderFilename);
    }
  }, [existingDemande]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setPurchaseOrderFile(file);
      setExistingPurchaseOrderUrl(undefined);
      setExistingPurchaseOrderFilename(undefined);
    }
  };

  const removePurchaseOrder = () => {
    setPurchaseOrderFile(null);
    setExistingPurchaseOrderUrl(undefined);
    setExistingPurchaseOrderFilename(undefined);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const uploadPurchaseOrder = async (file: File): Promise<{ url: string; filename: string } | null> => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
    const filePath = `${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from('purchase-orders')
      .upload(filePath, file);

    if (uploadError) {
      console.error('Error uploading file:', uploadError);
      return null;
    }

    const { data: { publicUrl } } = supabase.storage
      .from('purchase-orders')
      .getPublicUrl(filePath);

    return { url: publicUrl, filename: file.name };
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.clientId) {
      toast({
        title: "Erreur",
        description: "Veuillez sélectionner un client",
        variant: "destructive",
      });
      return;
    }

    if (!formData.mailSubject.trim()) {
      toast({
        title: "Erreur",
        description: "Veuillez saisir l'objet du mail",
        variant: "destructive",
      });
      return;
    }

    setUploading(true);

    let purchaseOrderUrl = existingPurchaseOrderUrl;
    let purchaseOrderFilename = existingPurchaseOrderFilename;

    // Upload new file if selected
    if (purchaseOrderFile) {
      const result = await uploadPurchaseOrder(purchaseOrderFile);
      if (result) {
        purchaseOrderUrl = result.url;
        purchaseOrderFilename = result.filename;
      } else {
        toast({
          title: "Erreur",
          description: "Erreur lors de l'upload du bon de commande",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }
    }

    if (isEditing && existingDemande) {
      const demande: Demande = {
        id: id!,
        date: new Date(formData.date),
        clientId: formData.clientId,
        mailSubject: formData.mailSubject,
        mailContent: formData.mailContent,
        quoteId: existingDemande.quoteId,
        invoiceId: existingDemande.invoiceId,
        supplierName: formData.supplierName || undefined,
        supplierReference: formData.supplierReference || undefined,
        supplierNotes: formData.supplierNotes || undefined,
        clientPurchaseOrderUrl: purchaseOrderUrl,
        clientPurchaseOrderFilename: purchaseOrderFilename,
        createdAt: existingDemande.createdAt,
        updatedAt: new Date(),
      };
      await updateDemande(demande);
      toast({
        title: "Demande modifiée",
        description: "La demande a été modifiée avec succès.",
      });
    } else {
      const result = await addDemande({
        date: new Date(formData.date),
        clientId: formData.clientId,
        mailSubject: formData.mailSubject,
        mailContent: formData.mailContent,
        supplierName: formData.supplierName || undefined,
        supplierReference: formData.supplierReference || undefined,
        supplierNotes: formData.supplierNotes || undefined,
        clientPurchaseOrderUrl: purchaseOrderUrl,
        clientPurchaseOrderFilename: purchaseOrderFilename,
      });
      if (result) {
        toast({
          title: "Demande créée",
          description: "La demande a été créée avec succès.",
        });
      } else {
        toast({
          title: "Erreur",
          description: "Erreur lors de la création de la demande.",
          variant: "destructive",
        });
        setUploading(false);
        return;
      }
    }

    setUploading(false);
    navigate('/demandes');
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" onClick={() => navigate('/demandes')}>
            <ArrowLeft className="h-5 w-5" />
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-foreground">
              {isEditing ? 'Modifier la demande' : 'Nouvelle demande'}
            </h1>
            <p className="text-muted-foreground">
              {isEditing ? 'Modifiez les informations de la demande' : 'Enregistrez une nouvelle demande client'}
            </p>
          </div>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Basic Info */}
          <Card>
            <CardHeader>
              <CardTitle>Informations de la demande</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="date">Date de la demande</Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => setFormData(prev => ({ ...prev, date: e.target.value }))}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="client">Client</Label>
                  <Select
                    value={formData.clientId}
                    onValueChange={(value) => setFormData(prev => ({ ...prev, clientId: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Sélectionner un client" />
                    </SelectTrigger>
                    <SelectContent>
                      {clients.map((client) => (
                        <SelectItem key={client.id} value={client.id}>
                          {client.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="mailSubject">Objet du mail</Label>
                <Input
                  id="mailSubject"
                  value={formData.mailSubject}
                  onChange={(e) => setFormData(prev => ({ ...prev, mailSubject: e.target.value }))}
                  placeholder="Ex: Demande de devis pour maintenance"
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="mailContent">Contenu du mail / Demande</Label>
                <Textarea
                  id="mailContent"
                  value={formData.mailContent}
                  onChange={(e) => setFormData(prev => ({ ...prev, mailContent: e.target.value }))}
                  placeholder="Copiez le contenu du mail ou décrivez la demande..."
                  rows={8}
                />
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
            <CardContent className="space-y-6">
              <p className="text-sm text-muted-foreground">
                Renseignez les informations du fournisseur qui dispose des pièces pour cette demande.
              </p>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label htmlFor="supplierName">Nom du fournisseur</Label>
                  <Input
                    id="supplierName"
                    value={formData.supplierName}
                    onChange={(e) => setFormData(prev => ({ ...prev, supplierName: e.target.value }))}
                    placeholder="Ex: Fournisseur ABC"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="supplierReference">Référence chez le fournisseur</Label>
                  <Input
                    id="supplierReference"
                    value={formData.supplierReference}
                    onChange={(e) => setFormData(prev => ({ ...prev, supplierReference: e.target.value }))}
                    placeholder="Ex: REF-12345"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="supplierNotes">Notes fournisseur</Label>
                <Textarea
                  id="supplierNotes"
                  value={formData.supplierNotes}
                  onChange={(e) => setFormData(prev => ({ ...prev, supplierNotes: e.target.value }))}
                  placeholder="Informations complémentaires sur les pièces, délais, etc."
                  rows={3}
                />
              </div>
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
            <CardContent className="space-y-4">
              <p className="text-sm text-muted-foreground">
                Importez le bon de commande client relatif au devis validé.
              </p>

              {(purchaseOrderFile || existingPurchaseOrderUrl) ? (
                <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
                  <FileText className="h-8 w-8 text-primary" />
                  <div className="flex-1">
                    <p className="font-medium">
                      {purchaseOrderFile?.name || existingPurchaseOrderFilename || 'Bon de commande'}
                    </p>
                    {existingPurchaseOrderUrl && !purchaseOrderFile && (
                      <a 
                        href={existingPurchaseOrderUrl} 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="text-sm text-primary hover:underline"
                      >
                        Voir le document
                      </a>
                    )}
                  </div>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    onClick={removePurchaseOrder}
                    className="text-destructive hover:text-destructive"
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </div>
              ) : (
                <div 
                  className="border-2 border-dashed border-border rounded-lg p-8 text-center cursor-pointer hover:border-primary transition-colors"
                  onClick={() => fileInputRef.current?.click()}
                >
                  <Upload className="h-10 w-10 mx-auto text-muted-foreground mb-4" />
                  <p className="text-muted-foreground">
                    Cliquez pour importer un bon de commande
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    PDF, JPG, PNG acceptés
                  </p>
                </div>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png"
                onChange={handleFileChange}
                className="hidden"
              />
            </CardContent>
          </Card>

          <div className="flex justify-end gap-4">
            <Button type="button" variant="outline" onClick={() => navigate('/demandes')}>
              Annuler
            </Button>
            <Button type="submit" disabled={uploading}>
              <Save className="mr-2 h-4 w-4" />
              {uploading ? 'Enregistrement...' : (isEditing ? 'Enregistrer les modifications' : 'Créer la demande')}
            </Button>
          </div>
        </form>
      </div>
    </Layout>
  );
}