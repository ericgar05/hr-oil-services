import React, { useState, useEffect, useMemo } from "react";
import supabase from "../../../../../../../../../../api/supaBase";
import { useNotification } from "../../../../../../../../../../contexts/NotificationContext";
import { useOperaciones } from "../../../../../../../../../../contexts/OperacionesContext";
import FeedbackModal from "../../../../../../../../../common/FeedbackModal/FeedbackModal";
import FacturaDetailsModal from "./FacturaDetailsModal";
import {
  exportFacturasToExcel,
  recalculateProveedorTotals,
} from "../../../utils/comprasHelpers";
import { SackDollarIcon } from "../../../../../../../../../../assets/icons/Icons";

const FacturasList = ({
  projectId,
  projectName = "",
  onEditFactura,
  refreshTrigger,
  parentFilters,
  onCategoriesLoaded,
  onCountChange,
}) => {
  const { showToast } = useNotification();
  const { getFacturas } = useOperaciones();
  const [facturas, setFacturas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [viewFactura, setViewFactura] = useState(null);
  const [feedback, setFeedback] = useState({
    isOpen: false,
    type: "success",
    title: "",
    message: "",
  });

  const cargarFacturas = async () => {
    if (!projectId) return;
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from("facturas")
        .select("*")
        .eq("projectId", projectId)
        .neq("status", "deleted")
        .order("fechaFactura", { ascending: false });
      if (error) throw error;
      const rows = data || [];
      setFacturas(rows);

      if (onCountChange) onCountChange(rows.length);
      if (onCategoriesLoaded) {
        const uniqueCats = [...new Set(rows.map((f) => f.categoria).filter(Boolean))].sort();
        onCategoriesLoaded(uniqueCats);
      }
    } catch (error) {
      console.error("Error cargando facturas:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (projectId) {
      cargarFacturas();
    }
  }, [projectId, refreshTrigger]);

  const facturasFiltradas = useMemo(() => {
    const {
      filtroCategoria = "",
      filtroProveedor = "",
      fechaInicio = "",
      fechaFin = "",
    } = parentFilters || {};

    return facturas.filter((factura) => {
      const q = String(filtroProveedor || "").toLowerCase().trim();
      const cumpleProveedor =
        !q ||
        String(factura.proveedor || "").toLowerCase().includes(q) ||
        String(factura.rif || "").toLowerCase().includes(q) ||
        String(factura.numeroFactura || "").toLowerCase().includes(q);
      const cumpleCategoria = !filtroCategoria || factura.categoria === filtroCategoria;
      const cumpleFechaInicio = !fechaInicio || (factura.fechaFactura && factura.fechaFactura >= fechaInicio);
      const cumpleFechaFin = !fechaFin || (factura.fechaFactura && factura.fechaFactura <= fechaFin);
      return cumpleProveedor && cumpleCategoria && cumpleFechaInicio && cumpleFechaFin;
    });
  }, [facturas, parentFilters]);

  const totals = useMemo(() => {
    const totalUSD = facturasFiltradas.reduce(
      (sum, f) => sum + (Number(f.totalPagarDolares) || 0),
      0
    );
    const totalBs = facturasFiltradas.reduce(
      (sum, f) => sum + (Number(f.totalPagar) || 0),
      0
    );
    const retencionesPendientes = facturasFiltradas.reduce(
      (sum, f) =>
        sum +
        (Number(f.retencionIvaPendiente) || 0) +
        (Number(f.retencionIslrPendiente) || 0),
      0
    );
    return { totalUSD, totalBs, retencionesPendientes };
  }, [facturasFiltradas]);

  const handleDelete = async (factura) => {
    const targetId = typeof factura === "object" ? factura.id : factura;
    const targetObj = typeof factura === "object" ? factura : facturas.find((f) => f.id === targetId);

    if (window.confirm(`¿Está seguro de eliminar la factura ${targetObj?.numeroFactura || ""}?`)) {
      try {
        const { error } = await supabase
          .from("facturas")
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
          getFacturas ? getFacturas() : Promise.resolve(),
        ]);

        await cargarFacturas();
        setFeedback({
          isOpen: true,
          type: "success",
          title: "Factura Eliminada",
          message: "La factura ha sido eliminada exitosamente.",
        });
      } catch (error) {
        console.error("Error al eliminar factura:", error);
        setFeedback({
          isOpen: true,
          type: "error",
          title: "Error",
          message: "Error al eliminar la factura.",
        });
      }
    }
  };

  const handleExportExcel = () => {
    if (facturasFiltradas.length === 0) {
      showToast("No hay facturas filtradas para exportar.", "warning");
      return;
    }
    exportFacturasToExcel(facturasFiltradas, projectName);
    showToast(`Exportadas ${facturasFiltradas.length} factura(s) a Excel.`, "success");
  };

  const formatSubcategorias = (factura) => {
    if (Array.isArray(factura.subcategorias)) {
      const subs = factura.subcategorias
        .map((s) => (s == null ? "" : String(s).trim()))
        .filter(Boolean);
      return subs.length > 0 ? subs.join(", ") : "-";
    }
    if (typeof factura.subcategorias === "string" && factura.subcategorias.trim()) {
      return factura.subcategorias.trim();
    }
    return factura.subcategoria ? String(factura.subcategoria) : "-";
  };

  const getRetencionStatus = (factura) => {
    const pendIva = Number(factura.retencionIvaPendiente) || 0;
    const pendIslr = Number(factura.retencionIslrPendiente) || 0;
    const totalPend = pendIva + pendIslr;
    return { pendIva, pendIslr, totalPend, isPending: totalPend > 0 };
  };

  return (
    <div className="ccf-facturas-list">
      {/* KPIs + Botón Exportar Excel */}
      <div className="compras-list-kpi-bar">
        <div className="compras-kpi-cards">
          <div className="compras-kpi-mini">
            <span className="compras-kpi-label">Facturas</span>
            <strong className="compras-kpi-val">{facturasFiltradas.length}</strong>
          </div>
          <div className="compras-kpi-mini highlight">
            <span className="compras-kpi-label">Total a Pagar ($)</span>
            <strong className="compras-kpi-val text-green">
              ${" "}
              {totals.totalUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
          <div className="compras-kpi-mini">
            <span className="compras-kpi-label">Total a Pagar (Bs)</span>
            <strong className="compras-kpi-val">
              Bs.{" "}
              {totals.totalBs.toLocaleString("es-VE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
          <div className="compras-kpi-mini">
            <span className="compras-kpi-label">Ret. Pendientes</span>
            <strong
              className={`compras-kpi-val ${
                totals.retencionesPendientes > 0 ? "text-amber" : "text-green"
              }`}
            >
              Bs.{" "}
              {totals.retencionesPendientes.toLocaleString("es-VE", {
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
          disabled={facturasFiltradas.length === 0}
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
          <p>Cargando facturas...</p>
        </div>
      ) : facturasFiltradas.length === 0 ? (
        <div className="no-data">
          <p>No hay facturas para mostrar con los filtros actuales.</p>
        </div>
      ) : (
        <div className="ccf-facturas-table">
          {/* Vista Móvil - Tarjetas Modernas */}
          <div className="mobile-facturas-list">
            {facturasFiltradas.map((factura) => {
              const provName = String(factura.proveedor || "");
              const initials = provName
                ? provName
                    .split(" ")
                    .filter(Boolean)
                    .map((n) => n[0])
                    .join("")
                    .substring(0, 2)
                    .toUpperCase()
                : "?";
              const ret = getRetencionStatus(factura);

              return (
                <div className="mobile-factura-card" key={factura.id}>
                  <div className="card-header-dark">
                    <div className="provider-avatar">
                      <span>{initials}</span>
                    </div>
                    <div className="provider-info">
                      <h4>{factura.proveedor}</h4>
                      <span className="provider-rif">
                        {factura.tipoRif}
                        {factura.rif} • Fact. {factura.numeroFactura || "S/N"}
                      </span>
                    </div>
                    <div className="valuacion-tag">
                      {factura.valuacion || "SIN VAL."}
                    </div>
                  </div>

                  <div className="card-body-white">
                    <div className="status-row">
                      <span className="date-pill-modern">{factura.fechaFactura}</span>
                      <div className="badges-right-group">
                        <span className={`ret-pill ${ret.isPending ? "pending" : "ok"}`}>
                          {ret.isPending ? "Ret. Pendiente" : "Al día"}
                        </span>
                        {factura.comprobante_url && (
                          <span className="adjunto-pill" title="Tiene comprobante adjunto">
                            📎 Foto
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="details-box">
                      <div className="details-cat-row">
                        <span className="category-pill">{factura.categoria}</span>
                        <span className="subcategory-text">
                          {formatSubcategorias(factura)}
                        </span>
                      </div>
                      <p className="details-text">
                        {factura.descripcion || "Sin descripción"}
                      </p>
                    </div>

                    <div className="card-footer-row">
                      <div className="rate-info">
                        <span className="label">TASA</span>
                        <span className="value">
                          Bs. {Number(factura.tasaPago || 0).toFixed(2)}
                        </span>
                      </div>
                      <div className="total-box-green">
                        <span className="label">TOTAL A PAGAR</span>
                        <span className="value">
                          ${" "}
                          {Number(factura.totalPagarDolares || 0).toLocaleString("en-US", {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </span>
                        <span className="sub-bs">
                          Bs.{" "}
                          {Number(factura.totalPagar || 0).toLocaleString("es-VE", {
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
                        onClick={() => setViewFactura(factura)}
                      >
                        Ver Detalle
                      </button>
                      <button
                        type="button"
                        className="m-act-btn edit"
                        onClick={() => onEditFactura(factura)}
                      >
                        Editar
                      </button>
                      <button
                        type="button"
                        className="m-act-btn delete"
                        onClick={() => handleDelete(factura)}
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
                  <th>Factura / Val.</th>
                  <th>Categoría</th>
                  <th>Total a Pagar</th>
                  <th>Pagado</th>
                  <th>Retenciones</th>
                  <th>Adjunto</th>
                  <th style={{ textAlign: "right" }}>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {facturasFiltradas.map((factura) => {
                  const ret = getRetencionStatus(factura);
                  return (
                    <tr key={factura.id}>
                      <td>
                        <div className="cell-stack">
                          <strong>{factura.fechaFactura}</strong>
                          {factura.fechaRecibida && (
                            <small>Rec: {factura.fechaRecibida}</small>
                          )}
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong>{factura.proveedor}</strong>
                          <small>
                            {factura.tipoRif}
                            {factura.rif}
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong>{factura.numeroFactura || "-"}</strong>
                          <small>{factura.valuacion || "Sin valuación"}</small>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <span className="table-cat-badge">{factura.categoria}</span>
                          <small>{formatSubcategorias(factura)}</small>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong className="amount-usd-cell">
                            ${" "}
                            {Number(factura.totalPagarDolares || 0).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </strong>
                          <small>
                            Bs.{" "}
                            {Number(factura.totalPagar || 0).toLocaleString("es-VE", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </small>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <strong>
                            ${" "}
                            {Number(factura.pagadoDolares || 0).toLocaleString("en-US", {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </strong>
                          <small>{factura.modoPago || "-"}</small>
                        </div>
                      </td>
                      <td>
                        <div className="cell-stack">
                          <span className={`ret-pill ${ret.isPending ? "pending" : "ok"}`}>
                            {ret.isPending ? "Pendiente" : "Al día"}
                          </span>
                          {ret.isPending && (
                            <small>Bs. {ret.totalPend.toFixed(2)}</small>
                          )}
                        </div>
                      </td>
                      <td>
                        {factura.comprobante_url ? (
                          <a
                            href={factura.comprobante_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="adjunto-link-pill"
                            title={factura.comprobante_nombre || "Ver comprobante"}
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
                            onClick={() => setViewFactura(factura)}
                            title="Ver detalle completo"
                          >
                            Detalle
                          </button>
                          <button
                            type="button"
                            className="t-act-btn edit"
                            onClick={() => onEditFactura(factura)}
                          >
                            Editar
                          </button>
                          <button
                            type="button"
                            className="t-act-btn delete"
                            onClick={() => handleDelete(factura)}
                          >
                            Eliminar
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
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

      <FacturaDetailsModal
        isOpen={!!viewFactura}
        onClose={() => setViewFactura(null)}
        factura={viewFactura}
        onEdit={onEditFactura}
        onDelete={handleDelete}
      />
    </div>
  );
};

export default FacturasList;
