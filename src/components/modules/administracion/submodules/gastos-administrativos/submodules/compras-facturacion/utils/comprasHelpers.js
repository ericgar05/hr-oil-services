import * as XLSX from "xlsx";
import supabase from "../../../../../../../../api/supaBase";

export const DEFAULT_UNIDAD_TRIBUTARIA = 43;
const STORAGE_BUCKET = "compras-comprobantes";

/**
 * Obtiene el valor oficial vigente de la Unidad Tributaria desde Supabase
 */
export const fetchUnidadTributaria = async () => {
  try {
    const { data, error } = await supabase
      .from("configuracion_fiscal")
      .select("valor, updated_at")
      .eq("clave", "unidad_tributaria")
      .maybeSingle();

    if (error || !data) {
      return { valor: DEFAULT_UNIDAD_TRIBUTARIA, updated_at: null };
    }
    return {
      valor: Number(data.valor) || DEFAULT_UNIDAD_TRIBUTARIA,
      updated_at: data.updated_at || null,
    };
  } catch {
    return { valor: DEFAULT_UNIDAD_TRIBUTARIA, updated_at: null };
  }
};

/**
 * Actualiza el valor oficial de la Unidad Tributaria en Supabase
 */
export const saveUnidadTributaria = async (nuevoValor) => {
  const numericVal = parseFloat(nuevoValor);
  if (isNaN(numericVal) || numericVal <= 0) {
    throw new Error("El valor de la Unidad Tributaria debe ser mayor a 0.");
  }

  const now = new Date().toISOString();
  const { error } = await supabase.from("configuracion_fiscal").upsert(
    {
      clave: "unidad_tributaria",
      valor: numericVal,
      descripcion: "Valor oficial vigente de la Unidad Tributaria (Bs)",
      updated_at: now,
    },
    { onConflict: "clave" }
  );

  if (error) {
    if (error.code === "42P01" || error.message?.includes("configuracion_fiscal")) {
      throw new Error(
        "La tabla configuracion_fiscal aún no existe. Ejecuta el archivo SQL update_compras_fiscal_comprobantes.sql en Supabase."
      );
    }
    throw new Error(error.message || "Error al guardar la Unidad Tributaria.");
  }

  return { valor: numericVal, updated_at: now };
};

/**
 * Sube una foto o PDF de comprobante a Supabase Storage (con fallback DataURL si el bucket no está disponible)
 */
export const uploadComprobanteFile = async (file, projectId, folder = "facturas") => {
  if (!file) return { url: null, nombre: null };

  const maxSizeMB = 10;
  if (file.size > maxSizeMB * 1024 * 1024) {
    throw new Error(`El archivo excede el tamaño máximo permitido (${maxSizeMB} MB).`);
  }

  const uniqueId =
    typeof crypto !== "undefined" && crypto.randomUUID
      ? crypto.randomUUID()
      : `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
  const sanitizedName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
  const storagePath = `${projectId || "global"}/${folder}/${uniqueId}_${sanitizedName}`;

  try {
    const { data: uploadData, error: uploadErr } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(storagePath, file, {
        cacheControl: "3600",
        upsert: true,
        contentType: file.type || undefined,
      });

    if (!uploadErr && uploadData) {
      const { data: pubData } = supabase.storage
        .from(STORAGE_BUCKET)
        .getPublicUrl(storagePath);

      if (pubData?.publicUrl) {
        return { url: pubData.publicUrl, nombre: file.name };
      }
    } else if (uploadErr) {
      console.warn("Storage compras-comprobantes no disponible, usando DataURL:", uploadErr.message);
    }
  } catch (err) {
    console.warn("Error subiendo comprobante a Storage, usando fallback DataURL:", err);
  }

  // Fallback seguro a DataURL para imágenes/PDFs pequeños si Storage aún no fue creado
  if (file.size > 3 * 1024 * 1024) {
    throw new Error(
      "El bucket 'compras-comprobantes' aún no está activo en Supabase Storage. Ejecuta el SQL de migración para subir archivos mayores a 3 MB."
    );
  }

  const dataUrl = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("No se pudo leer el archivo seleccionado."));
    reader.readAsDataURL(file);
  });

  return { url: dataUrl, nombre: file.name };
};

/**
 * Recalcula los acumulados reales de un proveedor en la tabla `proveedores`
 * consultando facturas y compras_sin_factura activas para evitar desfases al editar o eliminar.
 */
export const recalculateProveedorTotals = async ({ nombre, tipoRif, rif }) => {
  if (!nombre && !rif) return;

  try {
    let provQuery = supabase.from("proveedores").select("id, nombre, tiporif, rif").limit(1).maybeSingle();
    if (rif && rif.trim()) {
      provQuery = provQuery.eq("tiporif", tipoRif).eq("rif", rif.trim());
    } else {
      provQuery = provQuery.eq("nombre", nombre);
    }

    const { data: prov } = await provQuery;
    if (!prov) return;

    let fQuery = supabase.from("facturas").select("subTotalDolares, totalPagarDolares").neq("status", "deleted");
    let cQuery = supabase.from("compras_sin_factura").select("totalDolares").neq("status", "deleted");

    if (prov.rif && prov.rif.trim()) {
      fQuery = fQuery.eq("tipoRif", prov.tiporif).eq("rif", prov.rif);
      cQuery = cQuery.eq("tipoRif", prov.tiporif).eq("rif", prov.rif);
    } else {
      fQuery = fQuery.eq("proveedor", prov.nombre);
      cQuery = cQuery.eq("proveedor", prov.nombre);
    }

    const [{ data: fRows }, { data: cRows }] = await Promise.all([fQuery, cQuery]);

    const countFacturas = (fRows?.length || 0) + (cRows?.length || 0);
    const totalGastado =
      (fRows || []).reduce((acc, f) => acc + (Number(f.totalPagarDolares ?? f.subTotalDolares) || 0), 0) +
      (cRows || []).reduce((acc, c) => acc + (Number(c.totalDolares) || 0), 0);

    await supabase
      .from("proveedores")
      .update({
        total_facturas: countFacturas,
        total_gastado_dolares: Number(totalGastado.toFixed(2)),
        updatedat: new Date().toISOString(),
      })
      .eq("id", prov.id);
  } catch (err) {
    console.warn("No se pudo recalcular acumulados del proveedor:", err);
  }
};

/**
 * Exporta el listado filtrado de Compras con Factura a un archivo Excel (.xlsx)
 */
export const exportFacturasToExcel = (facturas = [], projectName = "Proyecto") => {
  if (!facturas.length) return false;

  const formatSubs = (f) => {
    if (Array.isArray(f.subcategorias)) {
      return f.subcategorias.filter((s) => s && s.trim() !== "").join(", ") || "-";
    }
    return f.subcategoria || "-";
  };

  const rows = facturas.map((f) => {
    const retIva =
      f.retencionIva === "IVA 75%"
        ? (Number(f.iva) || 0) * 0.75
        : f.retencionIva === "IVA 100%"
        ? Number(f.iva) || 0
        : 0;
    const retPendiente = (Number(f.retencionIvaPendiente) || 0) + (Number(f.retencionIslrPendiente) || 0);

    return {
      "Fecha Emisión": f.fechaFactura || "",
      "Fecha Recibida": f.fechaRecibida || "",
      Proveedor: f.proveedor || "",
      RIF: `${f.tipoRif || ""}${f.rif || ""}`,
      "N° Factura": f.numeroFactura || "",
      "N° Control": f.numeroControl || "",
      Categoría: f.categoria || "",
      Subcategorías: formatSubs(f),
      Descripción: f.descripcion || "",
      Valuación: f.valuacion || "",
      "Obra / Contrato": f.obraContrato || "",
      "Exento (Bs)": Number(f.excento || 0),
      "Base Imponible (Bs)": Number(f.baseImponible || 0),
      "IVA 16% (Bs)": Number(f.iva || 0),
      "SubTotal (Bs)": Number(f.subTotalPagar || 0),
      "Tasa (Bs/$)": Number(f.tasaPago || 0),
      "U.T. Aplicada (Bs)": Number(f.unidadTributaria || DEFAULT_UNIDAD_TRIBUTARIA),
      "Retención IVA": f.retencionIva || "N/A",
      "Monto Ret. IVA (Bs)": Number(retIva.toFixed(2)),
      "Concepto ISLR": f.conceptoIslr || "N/A",
      "Monto Ret. ISLR (Bs)": Number(f.retencionIslr || 0),
      "Total a Pagar (Bs)": Number(f.totalPagar || 0),
      "Total a Pagar ($)": Number(f.totalPagarDolares || 0),
      "Pagado (Bs)": Number(f.montoPagado || 0),
      "Pagado ($)": Number(f.pagadoDolares || 0),
      "Ret. Pendiente (Bs)": Number(retPendiente.toFixed(2)),
      "Estatus Retenciones": retPendiente > 0 ? "Pendiente" : "Al día",
      "Método de Pago": f.modoPago || "",
      "Comprobante Adjunto": f.comprobante_url ? "Sí" : "No",
      Observaciones: f.observaciones || "",
    };
  });

  // Fila de Totales
  rows.push({
    "Fecha Emisión": "TOTALES",
    "Fecha Recibida": "",
    Proveedor: `${facturas.length} factura(s)`,
    RIF: "",
    "N° Factura": "",
    "N° Control": "",
    Categoría: "",
    Subcategorías: "",
    Descripción: "",
    Valuación: "",
    "Obra / Contrato": "",
    "Exento (Bs)": rows.reduce((a, r) => a + (Number(r["Exento (Bs)"]) || 0), 0),
    "Base Imponible (Bs)": rows.reduce((a, r) => a + (Number(r["Base Imponible (Bs)"]) || 0), 0),
    "IVA 16% (Bs)": rows.reduce((a, r) => a + (Number(r["IVA 16% (Bs)"]) || 0), 0),
    "SubTotal (Bs)": rows.reduce((a, r) => a + (Number(r["SubTotal (Bs)"]) || 0), 0),
    "Tasa (Bs/$)": "",
    "U.T. Aplicada (Bs)": "",
    "Retención IVA": "",
    "Monto Ret. IVA (Bs)": rows.reduce((a, r) => a + (Number(r["Monto Ret. IVA (Bs)"]) || 0), 0),
    "Concepto ISLR": "",
    "Monto Ret. ISLR (Bs)": rows.reduce((a, r) => a + (Number(r["Monto Ret. ISLR (Bs)"]) || 0), 0),
    "Total a Pagar (Bs)": rows.reduce((a, r) => a + (Number(r["Total a Pagar (Bs)"]) || 0), 0),
    "Total a Pagar ($)": rows.reduce((a, r) => a + (Number(r["Total a Pagar ($)"]) || 0), 0),
    "Pagado (Bs)": rows.reduce((a, r) => a + (Number(r["Pagado (Bs)"]) || 0), 0),
    "Pagado ($)": rows.reduce((a, r) => a + (Number(r["Pagado ($)"]) || 0), 0),
    "Ret. Pendiente (Bs)": rows.reduce((a, r) => a + (Number(r["Ret. Pendiente (Bs)"]) || 0), 0),
    "Estatus Retenciones": "",
    "Método de Pago": "",
    "Comprobante Adjunto": "",
    Observaciones: "",
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0]).map((key) => ({
    wch: Math.max(key.length + 3, 15),
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Compras con Factura");
  const safeProject = (projectName || "Proyecto").replace(/[^a-zA-Z0-9_-]/g, "_");
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Compras_Con_Factura_${safeProject}_${dateStr}.xlsx`);
  return true;
};

/**
 * Exporta el listado filtrado de Compras sin Factura a un archivo Excel (.xlsx)
 */
export const exportComprasSinFacturaToExcel = (compras = [], projectName = "Proyecto") => {
  if (!compras.length) return false;

  const formatSubs = (c) => {
    if (Array.isArray(c.subcategorias)) {
      return c.subcategorias.filter((s) => s && s.trim() !== "").join(", ") || "-";
    }
    return c.subcategoria || "-";
  };

  const rows = compras.map((c) => ({
    "Fecha Compra": c.fechaCompra || "",
    "Fecha Recibida": c.fechaRecibida || "",
    Proveedor: c.proveedor || "",
    RIF: `${c.tipoRif || ""}${c.rif || ""}`,
    "N° Nota Entrega": c.numeroNotaEntrega || "",
    Categoría: c.categoria || "",
    Subcategorías: formatSubs(c),
    Descripción: c.descripcion || "",
    Valuación: c.valuacion || "",
    Contrato: c.contrato || "",
    "Tasa (Bs/$)": Number(c.tasaPago || 0),
    "Pago (Bs)": Number(c.pagoBolivares || 0),
    "Total ($)": Number(c.totalDolares || 0),
    "Método de Pago": c.modoPago || "",
    "Comprobante Adjunto": c.comprobante_url ? "Sí" : "No",
    Observaciones: c.observaciones || "",
  }));

  rows.push({
    "Fecha Compra": "TOTALES",
    "Fecha Recibida": "",
    Proveedor: `${compras.length} compra(s)`,
    RIF: "",
    "N° Nota Entrega": "",
    Categoría: "",
    Subcategorías: "",
    Descripción: "",
    Valuación: "",
    Contrato: "",
    "Tasa (Bs/$)": "",
    "Pago (Bs)": rows.reduce((a, r) => a + (Number(r["Pago (Bs)"]) || 0), 0),
    "Total ($)": rows.reduce((a, r) => a + (Number(r["Total ($)"]) || 0), 0),
    "Método de Pago": "",
    "Comprobante Adjunto": "",
    Observaciones: "",
  });

  const ws = XLSX.utils.json_to_sheet(rows);
  ws["!cols"] = Object.keys(rows[0]).map((key) => ({
    wch: Math.max(key.length + 3, 15),
  }));

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, "Compras sin Factura");
  const safeProject = (projectName || "Proyecto").replace(/[^a-zA-Z0-9_-]/g, "_");
  const dateStr = new Date().toISOString().slice(0, 10);
  XLSX.writeFile(wb, `Compras_Sin_Factura_${safeProject}_${dateStr}.xlsx`);
  return true;
};
