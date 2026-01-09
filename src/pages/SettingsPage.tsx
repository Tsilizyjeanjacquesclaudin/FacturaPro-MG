import { useState } from 'react';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { CompanyInfo } from '@/types';
import { toast } from 'sonner';
import logo from '@/assets/logo.png';

export default function SettingsPage() {
  const { companyInfo, updateCompanyInfo } = useData();
  
  const [formData, setFormData] = useState<CompanyInfo>(companyInfo);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateCompanyInfo(formData);
    toast.success('Paramètres enregistrés');
  };

  return (
    <Layout>
      <div className="space-y-6 max-w-2xl">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold text-foreground">Paramètres</h1>
          <p className="text-muted-foreground">Configurez les informations de votre entreprise</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Logo */}
          <div className="bg-card rounded-xl border border-border p-6">
            <h2 className="font-semibold mb-4">Logo de l'entreprise</h2>
            <div className="flex items-center gap-4">
              <img src={logo} alt="Logo" className="h-16 w-auto border border-border rounded-lg p-2" />
              <p className="text-sm text-muted-foreground">
                Pour modifier le logo, remplacez le fichier logo.png dans les assets.
              </p>
            </div>
          </div>

          {/* Company Info */}
          <div className="bg-card rounded-xl border border-border p-6 space-y-4">
            <h2 className="font-semibold">Informations de l'entreprise</h2>
            
            <div>
              <Label htmlFor="name">Nom de l'entreprise</Label>
              <Input
                id="name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              />
            </div>

            <div>
              <Label htmlFor="address">Adresse</Label>
              <Textarea
                id="address"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                rows={2}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="city">Ville</Label>
                <Input
                  id="city"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="country">Pays</Label>
                <Input
                  id="country"
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="nif">NIF</Label>
                <Input
                  id="nif"
                  value={formData.nif}
                  onChange={(e) => setFormData({ ...formData, nif: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="stat">STAT</Label>
                <Input
                  id="stat"
                  value={formData.stat}
                  onChange={(e) => setFormData({ ...formData, stat: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="phone">Téléphone</Label>
                <Input
                  id="phone"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="capital">Capital social</Label>
              <Input
                id="capital"
                value={formData.capital}
                onChange={(e) => setFormData({ ...formData, capital: e.target.value })}
                placeholder="20 000 000 Ar"
              />
            </div>
          </div>

          {/* Bank Info */}
          <div className="bg-card rounded-xl border border-border p-6 space-y-4">
            <h2 className="font-semibold">Coordonnées bancaires</h2>
            
            <div>
              <Label htmlFor="bankName">Nom de la banque</Label>
              <Input
                id="bankName"
                value={formData.bankName}
                onChange={(e) => setFormData({ ...formData, bankName: e.target.value })}
              />
            </div>

            <div className="grid grid-cols-4 gap-4">
              <div>
                <Label htmlFor="bankCode">Code Banque</Label>
                <Input
                  id="bankCode"
                  value={formData.bankCode}
                  onChange={(e) => setFormData({ ...formData, bankCode: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="branchCode">Code Guichet</Label>
                <Input
                  id="branchCode"
                  value={formData.branchCode}
                  onChange={(e) => setFormData({ ...formData, branchCode: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="accountNumber">N° de Compte</Label>
                <Input
                  id="accountNumber"
                  value={formData.accountNumber}
                  onChange={(e) => setFormData({ ...formData, accountNumber: e.target.value })}
                />
              </div>
              <div>
                <Label htmlFor="accountKey">Clé</Label>
                <Input
                  id="accountKey"
                  value={formData.accountKey}
                  onChange={(e) => setFormData({ ...formData, accountKey: e.target.value })}
                />
              </div>
            </div>
          </div>

          <Button type="submit" className="w-full">
            Enregistrer les modifications
          </Button>
        </form>
      </div>
    </Layout>
  );
}
