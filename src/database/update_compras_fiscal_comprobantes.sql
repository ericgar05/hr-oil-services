-- ============================================================================
-- Migración: Configuración Fiscal (Unidad Tributaria) y Comprobantes de Compras
-- Ejecutar en el SQL Editor de Supabase
-- ============================================================================

-- 1. Tabla de configuración fiscal (Unidad Tributaria persistente)
CREATE TABLE IF NOT EXISTS public.configuracion_fiscal (
  clave TEXT PRIMARY KEY,
  valor NUMERIC(14, 4) NOT NULL,
  descripcion TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insertar valor inicial de la Unidad Tributaria si no existe
INSERT INTO public.configuracion_fiscal (clave, valor, descripcion)
VALUES ('unidad_tributaria', 43, 'Valor oficial vigente de la Unidad Tributaria (Bs)')
ON CONFLICT (clave) DO NOTHING;

-- 2. Agregar columnas a la tabla facturas (Unidad Tributaria + Comprobante adjunto)
ALTER TABLE public.facturas
ADD COLUMN IF NOT EXISTS "unidadTributaria" NUMERIC(14, 4) DEFAULT 43,
ADD COLUMN IF NOT EXISTS comprobante_url TEXT,
ADD COLUMN IF NOT EXISTS comprobante_nombre TEXT;

-- 3. Agregar columnas de comprobante adjunto a compras_sin_factura
ALTER TABLE public.compras_sin_factura
ADD COLUMN IF NOT EXISTS comprobante_url TEXT,
ADD COLUMN IF NOT EXISTS comprobante_nombre TEXT;

-- 4. Crear bucket de Storage para fotos/PDFs de comprobantes de compras
INSERT INTO storage.buckets (id, name, public)
VALUES ('compras-comprobantes', 'compras-comprobantes', true)
ON CONFLICT (id) DO NOTHING;

-- Políticas de Storage para permitir subir, ver y reemplazar comprobantes
DROP POLICY IF EXISTS "Public read compras-comprobantes" ON storage.objects;
CREATE POLICY "Public read compras-comprobantes"
ON storage.objects FOR SELECT
USING (bucket_id = 'compras-comprobantes');

DROP POLICY IF EXISTS "Allow upload compras-comprobantes" ON storage.objects;
CREATE POLICY "Allow upload compras-comprobantes"
ON storage.objects FOR INSERT
WITH CHECK (bucket_id = 'compras-comprobantes');

DROP POLICY IF EXISTS "Allow update compras-comprobantes" ON storage.objects;
CREATE POLICY "Allow update compras-comprobantes"
ON storage.objects FOR UPDATE
USING (bucket_id = 'compras-comprobantes');

DROP POLICY IF EXISTS "Allow delete compras-comprobantes" ON storage.objects;
CREATE POLICY "Allow delete compras-comprobantes"
ON storage.objects FOR DELETE
USING (bucket_id = 'compras-comprobantes');
