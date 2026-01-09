import React, { createContext, useContext, useState, useEffect, ReactNode, useCallback } from 'react';
import { Client, Quote, Invoice, CompanyInfo, Demande, LineItem, Payment } from '@/types';
import { supabase } from '@/integrations/supabase/client';
import { companyInfo as defaultCompanyInfo } from '@/lib/data';

interface DataContextType {
  clients: Client[];
  quotes: Quote[];
  invoices: Invoice[];
  demandes: Demande[];
  companyInfo: CompanyInfo;
  loading: boolean;
  addClient: (client: Omit<Client, 'id' | 'createdAt'>) => Promise<Client | null>;
  updateClient: (client: Client) => Promise<void>;
  deleteClient: (id: string) => Promise<void>;
  addQuote: (quote: Omit<Quote, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Quote | null>;
  updateQuote: (quote: Quote) => Promise<void>;
  deleteQuote: (id: string) => Promise<void>;
  convertQuoteToInvoice: (quoteId: string) => Promise<Invoice | null>;
  addInvoice: (invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Invoice | null>;
  updateInvoice: (invoice: Invoice) => Promise<void>;
  deleteInvoice: (id: string) => Promise<void>;
  addDemande: (demande: Omit<Demande, 'id' | 'createdAt' | 'updatedAt'>) => Promise<Demande | null>;
  updateDemande: (demande: Demande) => Promise<void>;
  deleteDemande: (id: string) => Promise<void>;
  updateCompanyInfo: (info: CompanyInfo) => Promise<void>;
  getClientById: (id: string) => Client | undefined;
  getQuoteById: (id: string) => Quote | undefined;
  getInvoiceById: (id: string) => Invoice | undefined;
  getDemandeById: (id: string) => Demande | undefined;
  refreshData: () => Promise<void>;
}

const DataContext = createContext<DataContextType | undefined>(undefined);

// Helper functions to convert between DB and App types
const dbClientToClient = (dbClient: any): Client => ({
  id: dbClient.id,
  name: dbClient.name,
  address: dbClient.address || '',
  city: dbClient.city || '',
  country: dbClient.country || 'Madagascar',
  nif: dbClient.nif || '',
  stat: dbClient.stat || '',
  email: dbClient.email || '',
  phone: dbClient.phone || '',
  createdAt: new Date(dbClient.created_at),
});

const dbQuoteToQuote = (dbQuote: any): Quote => ({
  id: dbQuote.id,
  number: dbQuote.number,
  date: new Date(dbQuote.date),
  clientId: dbQuote.client_id || '',
  reference: dbQuote.reference || '',
  description: dbQuote.description || '',
  items: (dbQuote.items as LineItem[]) || [],
  subtotal: Number(dbQuote.subtotal) || 0,
  discount: 0,
  discountPercent: 0,
  total: Number(dbQuote.total) || 0,
  status: dbQuote.status as Quote['status'],
  deliveryNotes: dbQuote.delivery_notes || '',
  createdAt: new Date(dbQuote.created_at),
  updatedAt: new Date(dbQuote.updated_at),
});

const dbInvoiceToInvoice = (dbInvoice: any): Invoice => ({
  id: dbInvoice.id,
  number: dbInvoice.number,
  date: new Date(dbInvoice.date),
  dueDate: dbInvoice.due_date ? new Date(dbInvoice.due_date) : new Date(),
  clientId: dbInvoice.client_id || '',
  quoteId: dbInvoice.quote_id || undefined,
  reference: dbInvoice.reference || '',
  description: dbInvoice.description || '',
  items: (dbInvoice.items as LineItem[]) || [],
  subtotal: Number(dbInvoice.subtotal) || 0,
  total: Number(dbInvoice.total) || 0,
  amountPaid: Number(dbInvoice.amount_paid) || 0,
  status: dbInvoice.status as Invoice['status'],
  payments: (dbInvoice.payments as Payment[]) || [],
  createdAt: new Date(dbInvoice.created_at),
  updatedAt: new Date(dbInvoice.updated_at),
});

const dbDemandeTodemande = (dbDemande: any): Demande => ({
  id: dbDemande.id,
  date: new Date(dbDemande.date),
  clientId: dbDemande.client_id || '',
  mailSubject: dbDemande.mail_subject,
  mailContent: dbDemande.mail_content || '',
  quoteId: dbDemande.quote_id || undefined,
  invoiceId: dbDemande.invoice_id || undefined,
  supplierName: dbDemande.supplier_name || undefined,
  supplierReference: dbDemande.supplier_reference || undefined,
  supplierNotes: dbDemande.supplier_notes || undefined,
  clientPurchaseOrderUrl: dbDemande.client_purchase_order_url || undefined,
  clientPurchaseOrderFilename: dbDemande.client_purchase_order_filename || undefined,
  createdAt: new Date(dbDemande.created_at),
  updatedAt: new Date(dbDemande.updated_at),
});

const dbCompanyInfoToCompanyInfo = (dbInfo: any): CompanyInfo => ({
  name: dbInfo.name || defaultCompanyInfo.name,
  address: dbInfo.address || defaultCompanyInfo.address,
  city: dbInfo.city || defaultCompanyInfo.city,
  country: dbInfo.country || defaultCompanyInfo.country,
  nif: dbInfo.nif || '',
  stat: dbInfo.stat || '',
  email: dbInfo.email || defaultCompanyInfo.email,
  phone: dbInfo.phone || defaultCompanyInfo.phone,
  bankName: dbInfo.bank_name || '',
  bankCode: dbInfo.bank_code || '',
  branchCode: dbInfo.branch_code || '',
  accountNumber: dbInfo.bank_account || '',
  accountKey: dbInfo.account_key || '',
  capital: dbInfo.capital || defaultCompanyInfo.capital,
});

export function DataProvider({ children }: { children: ReactNode }) {
  const [clients, setClients] = useState<Client[]>([]);
  const [quotes, setQuotes] = useState<Quote[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [demandes, setDemandes] = useState<Demande[]>([]);
  const [companyInfo, setCompanyInfo] = useState<CompanyInfo>(defaultCompanyInfo);
  const [loading, setLoading] = useState(true);

  const fetchClients = async () => {
    const { data, error } = await supabase.from('clients').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching clients:', error);
      return;
    }
    setClients((data || []).map(dbClientToClient));
  };

  const fetchQuotes = async () => {
    const { data, error } = await supabase.from('quotes').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching quotes:', error);
      return;
    }
    setQuotes((data || []).map(dbQuoteToQuote));
  };

  const fetchInvoices = async () => {
    const { data, error } = await supabase.from('invoices').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching invoices:', error);
      return;
    }
    setInvoices((data || []).map(dbInvoiceToInvoice));
  };

  const fetchDemandes = async () => {
    const { data, error } = await supabase.from('demandes').select('*').order('created_at', { ascending: false });
    if (error) {
      console.error('Error fetching demandes:', error);
      return;
    }
    setDemandes((data || []).map(dbDemandeTodemande));
  };

  const fetchCompanyInfo = async () => {
    const { data, error } = await supabase.from('company_info').select('*').limit(1).maybeSingle();
    if (error) {
      console.error('Error fetching company info:', error);
      return;
    }
    if (data) {
      setCompanyInfo(dbCompanyInfoToCompanyInfo(data));
    }
  };

  const refreshData = useCallback(async () => {
    setLoading(true);
    await Promise.all([fetchClients(), fetchQuotes(), fetchInvoices(), fetchDemandes(), fetchCompanyInfo()]);
    setLoading(false);
  }, []);

  useEffect(() => {
    refreshData();
  }, [refreshData]);

  const addClient = async (client: Omit<Client, 'id' | 'createdAt'>): Promise<Client | null> => {
    const { data, error } = await supabase.from('clients').insert({
      name: client.name,
      address: client.address,
      city: client.city,
      country: client.country,
      nif: client.nif,
      stat: client.stat,
      email: client.email,
      phone: client.phone,
    }).select().single();

    if (error) {
      console.error('Error adding client:', error);
      return null;
    }
    const newClient = dbClientToClient(data);
    setClients(prev => [newClient, ...prev]);
    return newClient;
  };

  const updateClient = async (client: Client): Promise<void> => {
    const { error } = await supabase.from('clients').update({
      name: client.name,
      address: client.address,
      city: client.city,
      country: client.country,
      nif: client.nif,
      stat: client.stat,
      email: client.email,
      phone: client.phone,
    }).eq('id', client.id);

    if (error) {
      console.error('Error updating client:', error);
      return;
    }
    setClients(prev => prev.map(c => c.id === client.id ? client : c));
  };

  const deleteClient = async (id: string): Promise<void> => {
    const { error } = await supabase.from('clients').delete().eq('id', id);
    if (error) {
      console.error('Error deleting client:', error);
      return;
    }
    setClients(prev => prev.filter(c => c.id !== id));
  };

  const addQuote = async (quote: Omit<Quote, 'id' | 'createdAt' | 'updatedAt'>): Promise<Quote | null> => {
    const { data, error } = await supabase.from('quotes').insert({
      number: quote.number,
      date: quote.date.toISOString(),
      client_id: quote.clientId,
      reference: quote.reference,
      description: quote.description,
      items: quote.items as any,
      subtotal: quote.subtotal,
      total: quote.total,
      status: quote.status,
      delivery_notes: quote.deliveryNotes || null,
    }).select().single();

    if (error) {
      console.error('Error adding quote:', error);
      return null;
    }
    const newQuote = dbQuoteToQuote(data);
    setQuotes(prev => [newQuote, ...prev]);
    return newQuote;
  };

  const updateQuote = async (quote: Quote): Promise<void> => {
    const { error } = await supabase.from('quotes').update({
      number: quote.number,
      date: quote.date.toISOString(),
      client_id: quote.clientId,
      reference: quote.reference,
      description: quote.description,
      items: quote.items as any,
      subtotal: quote.subtotal,
      total: quote.total,
      status: quote.status,
      delivery_notes: quote.deliveryNotes || null,
    }).eq('id', quote.id);

    if (error) {
      console.error('Error updating quote:', error);
      return;
    }
    setQuotes(prev => prev.map(q => q.id === quote.id ? quote : q));
  };

  const deleteQuote = async (id: string): Promise<void> => {
    const { error } = await supabase.from('quotes').delete().eq('id', id);
    if (error) {
      console.error('Error deleting quote:', error);
      return;
    }
    setQuotes(prev => prev.filter(q => q.id !== id));
  };

  const convertQuoteToInvoice = async (quoteId: string): Promise<Invoice | null> => {
    const quote = quotes.find(q => q.id === quoteId);
    if (!quote) return null;

    const currentYear = new Date().getFullYear();
    const invoiceCount = invoices.filter(i => i.number.includes(`/${String(currentYear).slice(-2)}`)).length;
    
    const { data, error } = await supabase.from('invoices').insert({
      number: `${String(invoiceCount + 1).padStart(3, '0')}/${String(currentYear).slice(-2)}`,
      date: new Date().toISOString(),
      due_date: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      client_id: quote.clientId,
      quote_id: quote.id,
      reference: quote.reference,
      description: quote.description,
      items: quote.items as any,
      subtotal: quote.subtotal,
      total: quote.total,
      amount_paid: 0,
      status: 'unpaid',
      payments: [],
    }).select().single();

    if (error) {
      console.error('Error converting quote to invoice:', error);
      return null;
    }

    // Update quote status
    await supabase.from('quotes').update({ status: 'invoiced' }).eq('id', quoteId);
    
    const newInvoice = dbInvoiceToInvoice(data);
    setInvoices(prev => [newInvoice, ...prev]);
    setQuotes(prev => prev.map(q => q.id === quoteId ? { ...q, status: 'invoiced' as const } : q));
    
    return newInvoice;
  };

  const addInvoice = async (invoice: Omit<Invoice, 'id' | 'createdAt' | 'updatedAt'>): Promise<Invoice | null> => {
    const { data, error } = await supabase.from('invoices').insert({
      number: invoice.number,
      date: invoice.date.toISOString(),
      due_date: invoice.dueDate.toISOString(),
      client_id: invoice.clientId,
      quote_id: invoice.quoteId || null,
      reference: invoice.reference,
      description: invoice.description,
      items: invoice.items as any,
      subtotal: invoice.subtotal,
      total: invoice.total,
      amount_paid: invoice.amountPaid,
      status: invoice.status,
      payments: invoice.payments as any,
    }).select().single();

    if (error) {
      console.error('Error adding invoice:', error);
      return null;
    }
    const newInvoice = dbInvoiceToInvoice(data);
    setInvoices(prev => [newInvoice, ...prev]);
    return newInvoice;
  };

  const updateInvoice = async (invoice: Invoice): Promise<void> => {
    const { error } = await supabase.from('invoices').update({
      number: invoice.number,
      date: invoice.date.toISOString(),
      due_date: invoice.dueDate.toISOString(),
      client_id: invoice.clientId,
      quote_id: invoice.quoteId || null,
      reference: invoice.reference,
      description: invoice.description,
      items: invoice.items as any,
      subtotal: invoice.subtotal,
      total: invoice.total,
      amount_paid: invoice.amountPaid,
      status: invoice.status,
      payments: invoice.payments as any,
    }).eq('id', invoice.id);

    if (error) {
      console.error('Error updating invoice:', error);
      return;
    }
    setInvoices(prev => prev.map(i => i.id === invoice.id ? invoice : i));
  };

  const deleteInvoice = async (id: string): Promise<void> => {
    const { error } = await supabase.from('invoices').delete().eq('id', id);
    if (error) {
      console.error('Error deleting invoice:', error);
      return;
    }
    setInvoices(prev => prev.filter(i => i.id !== id));
  };

  const addDemande = async (demande: Omit<Demande, 'id' | 'createdAt' | 'updatedAt'>): Promise<Demande | null> => {
    const { data, error } = await supabase.from('demandes').insert({
      date: demande.date.toISOString(),
      client_id: demande.clientId,
      mail_subject: demande.mailSubject,
      mail_content: demande.mailContent,
      quote_id: demande.quoteId || null,
      invoice_id: demande.invoiceId || null,
      supplier_name: demande.supplierName || null,
      supplier_reference: demande.supplierReference || null,
      supplier_notes: demande.supplierNotes || null,
      client_purchase_order_url: demande.clientPurchaseOrderUrl || null,
      client_purchase_order_filename: demande.clientPurchaseOrderFilename || null,
    }).select().single();

    if (error) {
      console.error('Error adding demande:', error);
      return null;
    }
    const newDemande = dbDemandeTodemande(data);
    setDemandes(prev => [newDemande, ...prev]);
    return newDemande;
  };

  const updateDemande = async (demande: Demande): Promise<void> => {
    const { error } = await supabase.from('demandes').update({
      date: demande.date.toISOString(),
      client_id: demande.clientId,
      mail_subject: demande.mailSubject,
      mail_content: demande.mailContent,
      quote_id: demande.quoteId || null,
      invoice_id: demande.invoiceId || null,
      supplier_name: demande.supplierName || null,
      supplier_reference: demande.supplierReference || null,
      supplier_notes: demande.supplierNotes || null,
      client_purchase_order_url: demande.clientPurchaseOrderUrl || null,
      client_purchase_order_filename: demande.clientPurchaseOrderFilename || null,
    }).eq('id', demande.id);

    if (error) {
      console.error('Error updating demande:', error);
      return;
    }
    setDemandes(prev => prev.map(d => d.id === demande.id ? demande : d));
  };

  const deleteDemande = async (id: string): Promise<void> => {
    const { error } = await supabase.from('demandes').delete().eq('id', id);
    if (error) {
      console.error('Error deleting demande:', error);
      return;
    }
    setDemandes(prev => prev.filter(d => d.id !== id));
  };

  const updateCompanyInfo = async (info: CompanyInfo): Promise<void> => {
    // First check if company info exists
    const { data: existing } = await supabase.from('company_info').select('id').limit(1).maybeSingle();
    
    const dbData = {
      name: info.name,
      address: info.address,
      city: info.city,
      country: info.country,
      nif: info.nif,
      stat: info.stat,
      email: info.email,
      phone: info.phone,
      bank_name: info.bankName,
      bank_code: info.bankCode,
      branch_code: info.branchCode,
      bank_account: info.accountNumber,
      account_key: info.accountKey,
      capital: info.capital,
    };

    if (existing) {
      const { error } = await supabase.from('company_info').update(dbData).eq('id', existing.id);
      if (error) {
        console.error('Error updating company info:', error);
        return;
      }
    } else {
      const { error } = await supabase.from('company_info').insert(dbData);
      if (error) {
        console.error('Error creating company info:', error);
        return;
      }
    }
    setCompanyInfo(info);
  };

  const getClientById = (id: string) => clients.find(c => c.id === id);
  const getQuoteById = (id: string) => quotes.find(q => q.id === id);
  const getInvoiceById = (id: string) => invoices.find(i => i.id === id);
  const getDemandeById = (id: string) => demandes.find(d => d.id === id);

  return (
    <DataContext.Provider value={{
      clients,
      quotes,
      invoices,
      demandes,
      companyInfo,
      loading,
      addClient,
      updateClient,
      deleteClient,
      addQuote,
      updateQuote,
      deleteQuote,
      convertQuoteToInvoice,
      addInvoice,
      updateInvoice,
      deleteInvoice,
      addDemande,
      updateDemande,
      deleteDemande,
      updateCompanyInfo,
      getClientById,
      getQuoteById,
      getInvoiceById,
      getDemandeById,
      refreshData,
    }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData() {
  const context = useContext(DataContext);
  if (context === undefined) {
    throw new Error('useData must be used within a DataProvider');
  }
  return context;
}
