import { Quote, Invoice } from '@/types';
import { formatAmount, formatDate, numberToWords } from '@/lib/data';
import { useData } from '@/contexts/DataContext';
import logoEurope from '@/assets/logo-europe.png';

interface DocumentPreviewProps {
  type: 'quote' | 'invoice';
  document: Quote | Invoice;
}

export function DocumentPreview({ type, document }: DocumentPreviewProps) {
  const { companyInfo, getClientById } = useData();
  const client = getClientById(document.clientId);
  
  const isInvoice = type === 'invoice';
  const invoice = isInvoice ? document as Invoice : null;

  // Extraire l'année du numéro de document (format XXX/YY)
  const documentYear = document.number.includes('/') 
    ? `20${document.number.split('/')[1]}` 
    : new Date().getFullYear().toString();

  return (
    <div className="bg-white" style={{ fontFamily: 'Arial, sans-serif', fontSize: '11px', color: '#000', lineHeight: '1.4', padding: '15mm 20mm', minHeight: '297mm', position: 'relative' }}>
        
        {/* HEADER - Logo à gauche, Numéro/Date à droite */}
        <div className="flex justify-between items-start mb-6">
          {/* Logo Europe Manutention Service */}
          <div className="flex-shrink-0">
            <img src={logoEurope} alt="Europe Manutention Service" className="h-16 w-auto" />
          </div>
          
          {/* Numéro et Date - aligné à droite */}
          <div className="text-right">
            <p className="font-bold text-base">
              {isInvoice ? 'FACTURE' : 'DEVIS'} N°{document.number}
            </p>
            <p className="mt-1">Date : {formatDate(document.date)}</p>
            {isInvoice && invoice && (
              <p>Date d'échéance : {formatDate(invoice.dueDate)}</p>
            )}
          </div>
        </div>

        {/* SECTION ÉMETTEUR / DESTINATAIRE - Table fusionnée */}
        <table className="w-full mb-6" style={{ borderCollapse: 'collapse' }}>
          <tbody>
            {/* Ligne des labels */}
            <tr>
              <td className="pb-1" style={{ width: '50%' }}>
                <span className="font-bold">Émetteur :</span>
              </td>
              <td className="pb-1" style={{ width: '50%' }}>
                <span className="font-bold">Adressé à :</span>
              </td>
            </tr>
            {/* Ligne des cadres fusionnés */}
            <tr>
              <td 
                className="align-top p-3"
                style={{ border: '1px solid #000', borderRight: 'none' }}
              >
                <p className="font-bold">{companyInfo.name}</p>
                <p>ADRESSE : {companyInfo.address.split('\n')[0]}</p>
                {companyInfo.address.split('\n').slice(1).map((line, i) => (
                  <p key={i}>{line}</p>
                ))}
                <p>{companyInfo.city} {companyInfo.country}</p>
                <p className="mt-2">NIF: {companyInfo.nif}</p>
                <p>STAT : {companyInfo.stat}</p>
                <p className="mt-1">Mail : <span className="text-blue-600 underline">{companyInfo.email}</span></p>
                <p>Tél : {companyInfo.phone}</p>
              </td>
              <td 
                className="align-top p-3"
                style={{ border: '1px solid #000',borderLeft:'none' }}
              >
                {client ? (
                  <>
                    <p className="font-bold">{client.name}</p>
                    {client.address.split('\n').map((line, i) => (
                      <p key={i}>{line}</p>
                    ))}
                    <p>{client.city}</p>
                    <p>{client.country}</p>
                    <p className="mt-2">NIF : {client.nif}</p>
                    <p>STAT : {client.stat}</p>
                  </>
                ) : (
                  <p className="text-gray-500">Client non trouvé</p>
                )}
              </td>
            </tr>
          </tbody>
        </table>

        {/* SECTION RÉFÉRENCE */}
        <div className="mb-4">
          <p className="font-bold underline">
            Réf: {document.reference} :
          </p>
          {document.description && (
            <ul className="mt-2 ml-4">
              {document.description.split('\n').map((line, i) => (
                <li key={i} className="flex items-start">
                  <span className="mr-2">-</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* TABLEAU - Bordures noires fines, pas de séparateurs horizontaux entre les lignes */}
        <div className="mt-4 mb-4">
          <table className="w-full" style={{ borderCollapse: 'collapse', border: '1px solid #000' }}>
            <thead>
              <tr style={{ backgroundColor: '#2d5a27', color: 'white' }}>
                <th className="py-2 px-3 text-left font-bold" style={{ width: '45%', borderRight: '1px solid #000' }}>
                  Désignation des produits
                </th>
                <th className="py-2 px-3 text-center font-bold" style={{ width: '15%', borderRight: '1px solid #000' }}>
                  Quantités
                </th>
                <th className="py-2 px-3 text-center font-bold" style={{ width: '20%', borderRight: '1px solid #000' }}>
                  Prix unitaire HT en Ariary
                </th>
                <th className="py-2 px-3 text-center font-bold" style={{ width: '20%' }}>
                  Total HT en Ariary
                </th>
              </tr>
            </thead>
            <tbody>
              {document.items.map((item) => (
                <tr key={item.id}>
                  <td 
                    className="py-2 px-3 whitespace-pre-line align-top"
                    style={{ borderRight: '1px solid #000' }}
                  >
                    {item.designation}
                  </td>
                  <td 
                    className="py-2 px-3 text-center align-top"
                    style={{ borderRight: '1px solid #000' }}
                  >
                    {Number(item.quantity) > 0 ? String(item.quantity).padStart(2, '0') : ''}
                  </td>
                  <td 
                    className="py-2 px-3 text-center align-top"
                    style={{ borderRight: '1px solid #000' }}
                  >
                    {item.unitPrice > 0 ? formatAmount(item.unitPrice) : ''}
                  </td>
                  <td className="py-2 px-3 text-center align-top">
                    {formatAmount(item.total)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* TOTAUX - Alignés à droite avec fond vert */}
        <div className="flex justify-end mb-6">
          <div className="text-right">
            {!isInvoice && (document as Quote).discountPercent > 0 && (
              <>
                <p className="mb-1">Montant HT en Ariary : {formatAmount((document as Quote).subtotal)}</p>
                <p className="mb-1">Remise de {(document as Quote).discountPercent}% : {formatAmount((document as Quote).discount)}</p>
              </>
            )}
            <p 
              className="font-bold px-4 py-1 inline-block"
              style={{ backgroundColor: '#2d5a27', color: 'white' }}
            >
              Total HT en Ariary : {formatAmount(document.total)}
            </p>
          </div>
        </div>

         {/* NOTES - Disponibilité et délai de livraison */}
        {!isInvoice && (document as Quote).deliveryNotes && (
          <div className="mb-6">
            <ul className="ml-4">
              {(document as Quote).deliveryNotes!.split('\n').map((line, i) => (
                <li key={i} className="flex items-start">
                  <span className="mr-2">-</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* SECTION SIGNATURE - Pour les devis */}
        {!isInvoice && (
          <div className="text-center mb-20 mt-8">
            <p className="font-bold">Cachet, Date, Signature et mention "Bon pour Accord"</p>
          </div>
        )}

        {/* MONTANT EN LETTRES - Pour les factures */}
        {isInvoice && (
          <div className="mb-6">
            <p className="font-bold underline">
              Arrêté à la somme de : {numberToWords(document.total).charAt(0).toUpperCase() + numberToWords(document.total).slice(1)} Ariary.
            </p>
          </div>
        )}

        {/* INFORMATIONS BANCAIRES - Positionné plus bas */}
        <div className="mb-4 mt-8">
          <p className="font-bold mb-2">Banque : {companyInfo.bankName}</p>
          <table className="text-left">
            <thead>
              <tr>
                <th className="pr-8 font-normal border-b border-gray-400 pb-1">Code Banque</th>
                <th className="pr-8 font-normal border-b border-gray-400 pb-1">Code Guichet</th>
                <th className="pr-8 font-normal border-b border-gray-400 pb-1">N°de Compte</th>
                <th className="font-normal border-b border-gray-400 pb-1">Clé</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="pr-8 pt-1">{companyInfo.bankCode}</td>
                <td className="pr-8 pt-1">{companyInfo.branchCode}</td>
                <td className="pr-8 pt-1">{companyInfo.accountNumber}</td>
                <td className="pt-1">{companyInfo.accountKey}</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* CONDITIONS DE PAIEMENT - Pour les factures */}
        {isInvoice && (
          <div className="text-center text-xs mb-6 mt-8">
            <p>Le mode de paiement s'effectuera à la commande à partir de la date de la facture en chèque au nom</p>
            <p>de la société Europe Manutention Service à la réception des travaux ou par Règlement en virement</p>
            <p>sur le compte bancaire suivant.</p>
          </div>
        )}

        {/* PIED DE PAGE - Position absolue en bas */}
        <div 
          className="text-center text-xs border-t border-gray-300 pt-2"
          style={{ 
            position: 'absolute', 
            bottom: '10mm', 
            left: '20mm', 
            right: '20mm'
          }}
        >
          <p>
            E.M.S au capital de {companyInfo.capital} sis à {companyInfo.address.split('\n')[0]} {companyInfo.city} {companyInfo.country}
          </p>
        </div>
    </div>
  );
}
