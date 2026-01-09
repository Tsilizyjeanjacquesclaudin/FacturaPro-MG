import { useParams, Link, useNavigate } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { DocumentPreview } from '@/components/DocumentPreview';
import { QuoteStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { 
  ArrowLeft, 
  Edit2, 
  Download,
  ArrowRightLeft,
  Printer
} from 'lucide-react';
import { toast } from 'sonner';
import { Quote } from '@/types';
import html2pdf from 'html2pdf.js';
import { useRef } from 'react';

export default function QuoteDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { getQuoteById, updateQuote } = useData();
  const printRef = useRef<HTMLDivElement>(null);
  
  const quote = getQuoteById(id || '');

  if (!quote) {
    return (
      <Layout>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Devis non trouvé</p>
          <Link to="/quotes">
            <Button variant="outline" className="mt-4">
              Retour aux devis
            </Button>
          </Link>
        </div>
      </Layout>
    );
  }

  const handleStatusChange = async (status: Quote['status']) => {
    await updateQuote({ ...quote, status, updatedAt: new Date() });
    toast.success('Statut mis à jour');
  };

  const handleConvertToInvoice = () => {
    // Navigate to invoice form with quote items for selection
    navigate(`/invoices/new?quoteId=${quote.id}`);
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    if (!printRef.current) return;
    
    const opt = {
      margin: 0,
      filename: `DEVIS_${quote.number}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { scale: 3, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    html2pdf().set(opt).from(printRef.current).save();
    toast.success('PDF téléchargé');
  };

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div className="flex items-center gap-4">
            <Link to="/quotes">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">DEVIS N°{quote.number}</h1>
              <div className="flex items-center gap-2 mt-1">
                <QuoteStatusBadge status={quote.status} />
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Select value={quote.status} onValueChange={handleStatusChange}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="draft">Brouillon</SelectItem>
                <SelectItem value="sent">Envoyé</SelectItem>
                <SelectItem value="validated">Validé</SelectItem>
                <SelectItem value="refused">Refusé</SelectItem>
                <SelectItem value="invoiced">Facturé</SelectItem>
              </SelectContent>
            </Select>
            
            <Link to={`/quotes/${quote.id}/edit`}>
              <Button variant="outline" className="gap-2">
                <Edit2 className="h-4 w-4" />
                Modifier
              </Button>
            </Link>
            
            {quote.status === 'validated' && (
              <Button 
                variant="outline" 
                className="gap-2"
                onClick={handleConvertToInvoice}
              >
                <ArrowRightLeft className="h-4 w-4" />
                Facturer
              </Button>
            )}
            
            <Button variant="outline" className="gap-2" onClick={handlePrint}>
              <Printer className="h-4 w-4" />
              Imprimer
            </Button>
            
            <Button className="gap-2" onClick={handleExportPDF}>
              <Download className="h-4 w-4" />
              Exporter PDF
            </Button>
          </div>
        </div>

        {/* Document Preview */}
        <div className="max-w-4xl mx-auto print-area" ref={printRef}>
          <DocumentPreview type="quote" document={quote} />
        </div>
      </div>
    </Layout>
  );
}
