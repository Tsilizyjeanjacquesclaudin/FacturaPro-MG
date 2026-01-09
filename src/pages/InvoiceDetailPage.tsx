import { useParams, Link } from 'react-router-dom';
import { useData } from '@/contexts/DataContext';
import { Layout } from '@/components/Layout';
import { DocumentPreview } from '@/components/DocumentPreview';
import { InvoiceStatusBadge } from '@/components/StatusBadge';
import { Button } from '@/components/ui/button';
import { 
  ArrowLeft, 
  Edit2,
  Printer,
  CreditCard,
  Download
} from 'lucide-react';
import { formatAmount, formatDate } from '@/lib/data';
import html2pdf from 'html2pdf.js';
import { useRef } from 'react';

export default function InvoiceDetailPage() {
  const { id } = useParams();
  const { getInvoiceById } = useData();
  const printRef = useRef<HTMLDivElement>(null);
  
  const invoice = getInvoiceById(id || '');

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

  const handlePrint = () => {
    window.print();
  };

  const handleExportPDF = () => {
    if (!printRef.current) return;
    
    const opt = {
      margin: 0,
      filename: `FACTURE_${invoice.number}.pdf`,
      image: { type: 'jpeg', quality: 1 },
      html2canvas: { scale: 3, useCORS: true, backgroundColor: '#ffffff' },
      jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };
    
    html2pdf().set(opt).from(printRef.current).save();
  };

  const remaining = invoice.total - invoice.amountPaid;

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
          <div className="flex items-center gap-4">
            <Link to="/invoices">
              <Button variant="ghost" size="icon">
                <ArrowLeft className="h-5 w-5" />
              </Button>
            </Link>
            <div>
              <h1 className="text-2xl font-bold text-foreground">FACTURE N°{invoice.number}</h1>
              <div className="flex items-center gap-2 mt-1">
                <InvoiceStatusBadge status={invoice.status} />
                {remaining > 0 && (
                  <span className="text-sm text-muted-foreground">
                    Reste à payer : {formatAmount(remaining)} Ar
                  </span>
                )}
              </div>
            </div>
          </div>
          
          <div className="flex items-center gap-2">
            <Link to={`/invoices/${invoice.id}/edit`}>
              <Button variant="outline" className="gap-2">
                <Edit2 className="h-4 w-4" />
                Modifier
              </Button>
            </Link>
            
            {invoice.status !== 'paid' && (
              <Link to={`/invoices/${invoice.id}/payment`}>
                <Button variant="outline" className="gap-2">
                  <CreditCard className="h-4 w-4" />
                  Paiement
                </Button>
              </Link>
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

        {/* Payment History */}
        {invoice.payments.length > 0 && (
          <div className="bg-card rounded-xl border border-border p-6 no-print">
            <h2 className="font-semibold text-lg mb-4">Historique des paiements</h2>
            <div className="space-y-2">
              {invoice.payments.map(payment => (
                <div key={payment.id} className="flex items-center justify-between p-3 bg-muted/50 rounded-lg">
                  <div>
                    <p className="font-medium">{formatDate(payment.date)}</p>
                    <p className="text-sm text-muted-foreground">{payment.method}</p>
                    {payment.notes && (
                      <p className="text-sm text-muted-foreground">{payment.notes}</p>
                    )}
                  </div>
                  <p className="font-semibold text-primary">{formatAmount(payment.amount)} Ar</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Document Preview */}
        <div className="max-w-4xl mx-auto print-area" ref={printRef}>
          <DocumentPreview type="invoice" document={invoice} />
        </div>
      </div>
    </Layout>
  );
}
