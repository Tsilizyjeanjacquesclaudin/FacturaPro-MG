export interface Client {
  id: string;
  name: string;
  address: string;
  city: string;
  country: string;
  nif: string;
  stat: string;
  email?: string;
  phone?: string;
  createdAt: Date;
}

export interface LineItem {
  id: string;
  designation: string;
  quantity: string;
  unitPrice: number;
  total: number;
}

export interface Quote {
  id: string;
  number: string;
  date: Date;
  clientId: string;
  client?: Client;
  reference: string;
  description: string;
  items: LineItem[];
  subtotal: number;
  discount: number;
  discountPercent: number;
  total: number;
  status: 'draft' | 'sent' | 'validated' | 'refused' | 'invoiced';
  deliveryNotes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface Invoice {
  id: string;
  number: string;
  date: Date;
  dueDate: Date;
  clientId: string;
  client?: Client;
  quoteId?: string;
  reference: string;
  description: string;
  items: LineItem[];
  subtotal: number;
  total: number;
  amountPaid: number;
  status: 'unpaid' | 'partial' | 'paid' | 'overdue';
  payments: Payment[];
  createdAt: Date;
  updatedAt: Date;
}

export interface Payment {
  id: string;
  invoiceId: string;
  amount: number;
  date: Date;
  method: string;
  notes?: string;
}

export interface CompanyInfo {
  name: string;
  address: string;
  city: string;
  country: string;
  nif: string;
  stat: string;
  email: string;
  phone: string;
  bankName: string;
  bankCode: string;
  branchCode: string;
  accountNumber: string;
  accountKey: string;
  capital: string;
}

export interface Demande {
  id: string;
  date: Date;
  clientId: string;
  client?: Client;
  mailSubject: string;
  mailContent: string;
  quoteId?: string;
  invoiceId?: string;
  // Supplier info
  supplierName?: string;
  supplierReference?: string;
  supplierNotes?: string;
  // Client purchase order
  clientPurchaseOrderUrl?: string;
  clientPurchaseOrderFilename?: string;
  createdAt: Date;
  updatedAt: Date;
}

export type QuoteStatus = Quote['status'];
export type InvoiceStatus = Invoice['status'];
export type DemandeStatus = 'pending' | 'quote_sent' | 'quote_validated' | 'invoiced';