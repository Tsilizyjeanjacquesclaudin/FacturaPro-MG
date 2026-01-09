- Create storage bucket for client purchase orders
INSERT INTO storage.buckets (id, name, public)
VALUES ('purchase-orders', 'purchase-orders', true);

-- Allow public read access
CREATE POLICY "Public read access for purchase orders"
ON storage.objects FOR SELECT
USING (bucket_id = 'purchase-orders');

-- Allow all insert/update/delete for now (no auth required)
CREATE POLICY "Allow all uploads to purchase orders"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'purchase-orders');

CREATE POLICY "Allow all updates to purchase orders"
ON storage.objects FOR UPDATE
USING (bucket_id = 'purchase-orders');

CREATE POLICY "Allow all deletes from purchase orders"
ON storage.objects FOR DELETE
USING (bucket_id = 'purchase-orders');