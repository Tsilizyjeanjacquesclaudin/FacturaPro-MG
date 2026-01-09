--Add NIF and STAT columns to clients table
ALTER TABLE public.clients ADD COLUMNS IF NOT EXISTS nif text;
ALTER TABLE public.clients ADD COLUMNS IF NOT EXISTS stat text;

--Add bank_code, branch_code, and account_key columns to company_info table
ALTER TABLE public.company_info ADD COLUMNS IF NOT EXISTS bank_code text;
ALTER TABLE public.company_info ADD COLUMNS IF NOT EXISTS branch_code text;
ALTER TABLE public.company_info ADD COLUMNS IF NOT EXISTS account_key text;

--Add delivery_notes column to quote table

ALTER TABLE public.quotes ADD COLUMNS IF NOT EXISTS delivery_notes text;