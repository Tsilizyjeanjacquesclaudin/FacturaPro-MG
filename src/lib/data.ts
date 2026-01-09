import { Client, Quote, Invoice, CompanyInfo, LineItem } from '@/types';

// Default company info - will be loaded from Supabase
export const companyInfo: CompanyInfo = {
  name: "E.M.S",
  address: "Avaratra Imerinafovoany Talatamaty",
  city: "Antananarivo 101",
  country: "Madagascar",
  nif: "",
  stat: "",
  email: "contact@ems.mg",
  phone: "+261 34 00 000 00",
  bankName: "",
  bankCode: "",
  branchCode: "",
  accountNumber: "",
  accountKey: "",
  capital: "20 000 000 Ar"
};

// Helper functions
export const formatAmount = (amount: number): string => {
  return amount.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ");
};

export const formatDate = (date: Date): string => {
  const d = new Date(date);
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = String(d.getFullYear()).slice(-2);
  return `${day}/${month}/${year}`;
};

export const numberToWords = (num: number): string => {
  const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
  const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
  const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];

  if (num === 0) return 'zéro';
  
  const convertHundreds = (n: number): string => {
    if (n < 10) return units[n];
    if (n < 20) return teens[n - 10];
    if (n < 100) {
      const ten = Math.floor(n / 10);
      const unit = n % 10;
      if (ten === 7 || ten === 9) {
        return tens[ten - 1] + (unit === 1 && ten === 7 ? '-et-' : '-') + teens[unit];
      }
      return tens[ten] + (unit === 1 && ten < 8 ? '-et-' : unit ? '-' : '') + units[unit];
    }
    const hundred = Math.floor(n / 100);
    const rest = n % 100;
    return (hundred === 1 ? 'cent' : units[hundred] + ' cent') + (rest ? ' ' + convertHundreds(rest) : (hundred > 1 && rest === 0 ? 's' : ''));
  };

  const parts: string[] = [];
  
  if (num >= 1000000) {
    const millions = Math.floor(num / 1000000);
    parts.push(convertHundreds(millions) + ' million' + (millions > 1 ? 's' : ''));
    num %= 1000000;
  }
  
  if (num >= 1000) {
    const thousands = Math.floor(num / 1000);
    parts.push((thousands === 1 ? '' : convertHundreds(thousands) + ' ') + 'mille');
    num %= 1000;
  }
  
  if (num > 0) {
    parts.push(convertHundreds(num));
  }
  
  return parts.join(' ').trim().replace(/\s+/g, ' ');
};

export const getQuoteStatusLabel = (status: Quote['status']): string => {
  const labels: Record<Quote['status'], string> = {
    draft: 'Brouillon',
    sent: 'Envoyé',
    validated: 'Validé',
    refused: 'Refusé',
    invoiced: 'Facturé',
  };
  return labels[status];
};

export const getInvoiceStatusLabel = (status: Invoice['status']): string => {
  const labels: Record<Invoice['status'], string> = {
    unpaid: 'Non payée',
    partial: 'Partiellement payée',
    paid: 'Payée',
    overdue: 'En retard',
  };
  return labels[status];
};

export const generateQuoteNumber = (year: number, sequence: number): string => {
  return `${String(sequence).padStart(3, '0')}/${String(year).slice(-2)}`;
};

export const generateInvoiceNumber = (year: number, sequence: number): string => {
  return `${String(sequence).padStart(3, '0')}/${String(year).slice(-2)}`;
};
