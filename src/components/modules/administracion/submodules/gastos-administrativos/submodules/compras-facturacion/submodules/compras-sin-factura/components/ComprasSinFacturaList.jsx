import { useState, useEffect, useMemo } from "react";
import supabase from "../../../../../../../../../../api/supaBase";
import { useNotification } from "../../../../../../../../../../contexts/NotificationContext";
import { useOperaciones } from "../../../../../../../../../../contexts/OperacionesContext";
import FeedbackModal from "../../../../../../../../../common/FeedbackModal/FeedbackModal";
import CompraSinFacturaDetailsModal from "./CompraSinFacturaDetailsModal";
import {
  exportComprasSinFacturaToExcel,
  recalculateProveedorTotals,
} from "../../../utils/comprasHelpers";

const ComprasSinFacturaList = ({
  projectId,
  projectName = "",
  onEditCompra,
  refreshTrigger,
  parentFilters,
  onCategoriesLoaded,
  onCountChange,
}) => {
  const { showToast } = useNotification();
  const { getComprasSinFactura } = useOperaciones();
  const [compras, setCompras] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewCompra, setViewCompra] = useState(null);
  const [feedback, setFeedback] = useState({
    isOpen: false,
    type: "success",
    title: "",
    message: "",
  });

  const cargarCompras = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("compras_sin_factura")
        .select("*")
        .eq("projectId", projectId)
        .neq("status", "deleted")
        .order("fechaCompra", { ascending: false });

      if (error) throw error;
      const rows = data || [];
      setCompras(rows);

      if (onCountChange) onCountChange(rows.length);
      if (onCategoriesLoaded) {
        const uniqueCategories = [
          ...new Set(rows.map((c) => c.categoria).filter(Boolean)),
        ].sort();
        onCategoriesLoaded(uniqueCategories);
      }
    } catch (error) {
      console.error("Error cargando compras sin factura:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    cargarCompras();
  }, [projectId, refreshTrigger]);

  const comprasFiltrados = useMemo(() => {
    const {
      filtroCategoria = "",
      filtroProveedor = "",
      fechaInicio = "",
      fechaFin = "",
    } = parentFilters || {};

    return compras.filter((compra) => {
      const q = String(filtroProveedor || "").toLowerCase().trim();
      const cumpleProveedor =
        !q ||
        String(compra.proveedor || "").toLowerCase().includes(q) ||
        String(compra.rif || "").toLowerCase().includes(q) ||
        String(compra.numeroNotaEntrega || "").toLowerCase().includes(q);
      const cumpleCategoria = !filtroCategoria || compra.categoria === filtroCategoria;
      const cumpleFechaInicio = !fechaInicio || (compra.fechaCompra && compra.fechaCompra >= fechaInicio);
      const cumpleFechaFin = !fechaFin || (compra.fechaCompra && compra.fechaCompra <= fechaFin);
      return cumpleProveedor && cumpleCategoria && cumpleFechaInicio && cumpleFechaFin;
    });
  }, [compras, parentFilters]);

  const totals = useMemo(() => {
    const totalUSD = comprasFiltrados.reduce(
      (sum, item) => sum + (Number(item.totalDolares) || 0),
      0
    );
    const totalBs = comprasFiltrados.reduce(
      (sum, item) => sum + (Number(item.pagoBolivares) || 0),
      0
    );
    return { totalUSD, totalBs };
  }, [comprasFiltrados]);

  const formatSubcategorias = (compra) => {
    if (Array.isArray(compra.subcategorias)) {
      const subs = compra.subcategorias
        .map((sub) => (sub == null ? "" : String(sub).trim()))
        .filter(Boolean);
      return subs.length > 0 ? subs.join(", ") : "-";
    }
    if (typeof compra.subcategorias === "string" && compra.subcategorias.trim()) {
      return compra.subcategorias.trim();
    }
    return compra.subcategoria ? String(compra.subcategoria) : "-";
  };

  const handleDelete = async (compra) => {
    const targetId = typeof compra === "object" ? compra.id : compra;
    const targetObj =
      typeof compra === "object" ? compra : compras.find((c) => c.id === targetId);

    if (window.confirm("¿Está seguro de que desea eliminar esta compra?")) {
      try {
        const { error } = await supabase
          .from("compras_sin_factura")
          .update({ status: "deleted" })
          .eq("id", targetId);
        if (error) throw error;

        await Promise.all([
          targetObj
            ? recalculateProveedorTotals({
                nombre: targetObj.proveedor,
                tipoRif: targetObj.tipoRif,
                rif: targetObj.rif,
              })
            : Promise.resolve(),
          getComprasSinFactura ? getComprasSinFactura() : Promise.resolve(),
        ]);

        await cargarCompras();
        setFeedback({
          isOpen: true,
          type: "success",
          title: "Compra Eliminada",
          message: "La compra ha sido eliminada exitosamente.",
        });
      } catch (error) {
        console.error("Error al eliminar compra:", error);
        setFeedback({
          isOpen: true,
          type: "error",
          title: "Error",
          message: "Error al eliminar la compra. " + error.message,
        });
      }
    }
  };

  const handleExportExcel = () => {
    if (comprasFiltrados.length === 0) {
      showToast("No hay compras filtradas para exportar.", "warning");
      return;
    }
    exportComprasSinFacturaToExcel(comprasFiltrados, projectName);
    showToast(`Exportadas ${comprasFiltrados.length} compra(s) a Excel.`, "success");
  };

  return (
    <div className="compras-sin-factura-list">
      {/* KPIs + Botón Exportar Excel */}
      <div className="compras-list-kpi-bar">
        <div className="compras-kpi-cards">
          <div className="compras-kpi-mini">
            <span className="compras-kpi-label">Compras</span>
            <strong className="compras-kpi-val">{comprasFiltrados.length}</strong>
          </div>
          <div className="compras-kpi-mini highlight">
            <span className="compras-kpi-label">Total Dólares ($)</span>
            <strong className="compras-kpi-val text-green">
              ${" "}
              {totals.totalUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
          <div className="compras-kpi-mini">
            <span className="compras-kpi-label">Total Bolívares</span>
            <strong className="compras-kpi-val">
              Bs.{" "}
              {totals.totalBs.toLocaleString("es-VE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        </div>

        <button
          type="button"
          className="btn-export-excel"
          onClick={handleExportExcel}
          disabled={comprasFiltrados.length === 0}
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path>
            <polyline points="7 10 12 15 17 10"></polyline>
            <line x1="12" y1="15" x2="12" y2="3"></line>
          </svg>
          Exportar Excel
        </button>
      </div>

      {loading ? (
        <div className="no-data">
          <p>Cargando compras sin factura...</p>
        </div>
      ) : comprasFiltrados.length === 0 ? (
        <div className="no-data">
          <p>No hay compras registradas con los filtros actuales.</p>
        </div>
      ) : (
        <div className="ccf-facturas-table">
          {/* Vista Móvil - Tarjetas Modernas */}
          <div className="mobile-facturas-list">
            {comprasFiltrados.map((compra) => {
              const provName = String(compra.proveedor || "");
              const initials = provName
                ? provName
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase()
                : "?";
              const modoPagoStr = compra.modoPago ? String(compra.modoPago) : "";

              return (
                <div className="mobile-factura-card" key={compra.id}>
                  <div className="card-header-dark">
                    <div className="provider-avatar">
                      <span>{initials}</span>
                    </div>
                    <div className="provider-info">
                      <h4>{compra.proveedor}</h4>
                      <span className="provider-rif">
                        {compra.tipoRif}
                        {compra.rif || "N/A"}
                        {compra.numeroNotaEntrega
                          ? ` • NE ${compra.numeroNotaEntrega}`
                          : ""}
                      </span>
                    </div>
                    <div className="valuacion-tag">
                      {compra.valuacion || "SIN VAL."}
                    </div>
                  </div>

                  <div className="card-body-white">
                    <div className="status-row">
                      <span className="date-pill-modern">{compra.fechaCompra}</span>
                      <div className="badges-right-group">
                        {modoPagoStr && (
                          <span className="ret-pill ok">
                            {modoPagoStr.startsWith("Multi-Banco")
                              ? "Multi-Banco"
                              : modoPagoStr}
                          </span>
                        )}
                        {compra.comprobante_url && (
                          <span className="adjunto-pill">📎 Foto</span>
                        )}
                      </div>
                    </div>

                    <div className="details-box">
                      <div className="details-cat-row">
                        <span className="category-pill">{compra.categoria}</span>
                        <span className="subcategory-text">
                          {formatSubcategorias(compra)}
                        </span>
                      </div>
                      <p className="details-text">
                        {compra.descripcion || "Sin descripción"}
                      </p>
                    </div>

                    <div className="card-footer-row">
                      <div className="rate-info">
                        <span className="label">TASA</span>
                        <span className="value">
                          Bs. {(Number(compra.tasaPago) || 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="total-box-green">
                        <span className="label">TOTAL COMPRA</span>
                        <span className="value">
                          ${" "}
                          {(Number(compra.totalDolares) || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <span className="sub-bs">
                          Bs.{" "}
                          {(Number(compra.pagoBolivares) || 0).toLocaleString("es-VE", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                      </div>
                    </div>

                    <div className="mobile-card-actions-bar">
                      <button
                        type="button"
                        className="m-act-btn detail"
                        onClick={() => setViewCompra(compra)}
                      >
                        Ver Detalle
                      </button>
                      <button
                        type="button"
                        className="m-act-btn edit"
                        onClick={() => onEditCompra(compra)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="m-act-btn delete"
                        onClick={() => handleDelete(compra)}
                      >
                        Eliminar
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Vista Desktop - Tabla Compacta Profesional */}
          <div className="desktop-facturas-table">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Proveedor / RIF</th>
                  <th>Nota Entrega / Val.</th>
                  <th>Categoría</th>
                  <th>Total ($) / (Bs)</th>
                  <th>Tasa / Método</th>
                  <th>Adjunto</th>
                  <th style={{ textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {comprasFiltrados.map((compra) => (
                  <tr key={compra.id}>
                    <td>
                      <div className="cell-stack">
                        <strong>{compra.fechaCompra}</strong>
                        {compra.fechaRecibida && (
                          <small>Rec: {compra.fechaRecibida}</small>
                        )}
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{compra.proveedor}</strong>
                        <small>
                          {compra.tipoRif}
                          {compra.rif || "N/A"}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>{compra.numeroNotaEntrega || "-"}</strong>
                        <small>{compra.valuacion || "Sin valuación"}</small>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <span className="table-cat-badge">{compra.categoria}</span>
                        <small>{formatSubcategorias(compra)}</small>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong className="amount-usd-cell">
                          ${" "}
                          {(Number(compra.totalDolares) || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </strong>
                        <small>
                          Bs.{" "}
                          {(Number(compra.pagoBolivares) || 0).toLocaleString("es-VE", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </small>
                      </div>
                    </td>
                    <td>
                      <div className="cell-stack">
                        <strong>Bs. {(Number(compra.tasaPago) || 0).toFixed(2)}/$</strong>
                        <small>{compra.modoPago ? String(compra.modoPago) : "-"}</small>
                      </div>
                    </td>
                    <td>
                      {compra.comprobante_url ? (
                        <a
                          href={compra.comprobante_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="adjunto-link-pill"
                          title={compra.comprobante_nombre || "Ver comprobante"}
                        >
                          📎 Ver
                        </a>
                      ) : (
                        <span className="text-muted-dash">—</span>
                      )}
                    </td>
                    <td>
                      <div className="table-actions-row">
                        <button
                          type="button"
                          className="t-act-btn view"
                          onClick={() => setViewCompra(compra)}
                        >
                          Detalle
                        </button>
                        <button
                          type="button"
                          className="t-act-btn edit"
                          onClick={() => onEditCompra(compra)}
                        >
                          Editar
                        </button>
                        <button
                          type="button"
                          className="t-act-btn delete"
                          onClick={() => handleDelete(compra)}
                        >
                          Eliminar
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <FeedbackModal
        isOpen={feedback.isOpen}
        onClose={() => setFeedback((prev) => ({ ...prev, isOpen: false }))}
        type={feedback.type}
        title={feedback.title}
        message={feedback.message}
      />

      <CompraSinFacturaDetailsModal
        isOpen={!!viewCompra}
        onClose={() => setViewCompra(null)}
        compra={viewCompra}
        onEdit={onEditCompra}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default ComprasSinFacturaList;
