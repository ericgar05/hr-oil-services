import React from "react";
import Modal from "../../../../../../../../../common/Modal/Modal";
import { DEFAULT_UNIDAD_TRIBUTARIA } from "../../../utils/comprasHelpers";
import "./FacturaDetailsModal.css";

const FacturaDetailsModal = ({ isOpen, onClose, factura, onEdit, onDelete }) => {
  if (!factura) return null;

  const formatCurrency = (amount, currency = "Bs") => {
    return `${currency}. ${
      Number(amount || 0).toLocaleString("es-VE", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })
    }`;
  };

  const getInitials = (name) => {
    return name
      ? name
          .split(" ")
          .map((n) => n[0])
          .join("")
          .substring(0, 2)
          .toUpperCase()
      : "?";
  };

  const retPendiente =
    (Number(factura.retencionIvaPendiente) || 0) +
    (Number(factura.retencionIslrPendiente) || 0);

  const isComprobanteImg =
    factura.comprobante_url &&
    (factura.comprobante_url.startsWith("data:image/") ||
      /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(factura.comprobante_url));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalle de Factura"
      size="md"
    >
      <div className="factura-details-content">
        {/* Header Section */}
        <div className="details-header-section">
          <div className="provider-badge">
            <div className="provider-avatar-large">
              <span>{getInitials(factura.proveedor)}</span>
            </div>
            <div className="provider-info-large">
              <h3>{factura.proveedor}</h3>
              <span className="rif-tag">
                {factura.tipoRif}
                {factura.rif}
              </span>
            </div>
          </div>
          <div
            className={`status-badge ${retPendiente > 0 ? "pending" : "active"}`}
          >
            {retPendiente > 0 ? "RET. PENDIENTE" : "AL DÍA"}
          </div>
        </div>

        {/* Info Grid */}
        <div className="details-grid">
          <div className="detail-group">
            <label>N° Factura</label>
            <div className="detail-value highlight">
              {factura.numeroFactura || "-"}
            </div>
          </div>
          <div className="detail-group">
            <label>N° Control</label>
            <div className="detail-value">{factura.numeroControl || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Fecha Emisión</label>
            <div className="detail-value">{factura.fechaFactura || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Fecha Recepción</label>
            <div className="detail-value">{factura.fechaRecibida || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Valuación Asociada</label>
            <div className="detail-value">{factura.valuacion || "Sin valuación"}</div>
          </div>
          <div className="detail-group">
            <label>Método de Pago</label>
            <div className="detail-value">{factura.modoPago || "-"}</div>
          </div>
        </div>

        <div className="details-section">
          <label className="section-label">Categorización</label>
          <div className="category-tags">
            <span className="cat-tag main">{factura.categoria || "Sin categoría"}</span>
            {factura.subcategorias &&
              Array.isArray(factura.subcategorias) &&
              factura.subcategorias.map(
                (sub, idx) =>
                  sub && (
                    <span key={idx} className="cat-tag sub">
                      {sub}
                    </span>
                  )
              )}
          </div>
        </div>

        <div className="details-section">
          <label className="section-label">Descripción del Servicio</label>
          <div className="description-box">
            {factura.descripcion || "Sin descripción"}
          </div>
        </div>

        {factura.observaciones && (
          <div className="details-section">
            <label className="section-label">Observaciones</label>
            <div className="description-box warning">{factura.observaciones}</div>
          </div>
        )}

        {/* Comprobante Adjunto */}
        {factura.comprobante_url && (
          <div className="details-section">
            <label className="section-label">Comprobante Adjunto</label>
            <div className="detail-comprobante-box">
              {isComprobanteImg ? (
                <a
                  href={factura.comprobante_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="detail-comprobante-img-link"
                >
                  <img
                    src={factura.comprobante_url}
                    alt={factura.comprobante_nombre || "Comprobante"}
                    className="detail-comprobante-img"
                  />
                </a>
              ) : null}
              <div className="detail-comprobante-footer">
                <span>{factura.comprobante_nombre || "Comprobante adjunto"}</span>
                <a
                  href={factura.comprobante_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn-open-comprobante"
                >
                  Abrir completo ↗
                </a>
              </div>
            </div>
          </div>
        )}

        <div className="details-divider"></div>

        {/* Financials */}
        <div className="financials-grid">
          <div className="financial-row">
            <span>Base Imponible</span>
            <span>{formatCurrency(factura.baseImponible)}</span>
          </div>
          <div className="financial-row">
            <span>IVA (16%)</span>
            <span>{formatCurrency(factura.iva)}</span>
          </div>
          {Number(factura.excento) > 0 && (
            <div className="financial-row">
              <span>Exento</span>
              <span>{formatCurrency(factura.excento)}</span>
            </div>
          )}
          <div className="financial-row">
            <span>Retención IVA ({factura.retencionIva || "N/A"})</span>
            <span>
              {formatCurrency(
                factura.retencionIva === "IVA 75%"
                  ? (Number(factura.iva) || 0) * 0.75
                  : factura.retencionIva === "IVA 100%"
                  ? Number(factura.iva) || 0
                  : 0
              )}
            </span>
          </div>
          <div className="financial-row">
            <span>Retención ISLR ({factura.conceptoIslr || "N/A"})</span>
            <span>{formatCurrency(factura.retencionIslr)}</span>
          </div>
          {retPendiente > 0 && (
            <div className="financial-row" style={{ color: "#d97706", fontWeight: 700 }}>
              <span>Retenciones Pendientes</span>
              <span>{formatCurrency(retPendiente)}</span>
            </div>
          )}
          <div className="financial-row total">
            <span>Total a Pagar (Bs)</span>
            <span className="amount-bs">{formatCurrency(factura.totalPagar)}</span>
          </div>
          <div className="financial-row total-usd">
            <span>Equivalente ($)</span>
            <span className="amount-usd">
              $ {Number(factura.totalPagarDolares || 0).toFixed(2)}
            </span>
          </div>
          <div className="financial-row rate">
            <small>
              Tasa: {formatCurrency(factura.tasaPago)}/$ • U.T. aplicada: Bs.{" "}
              {Number(factura.unidadTributaria || DEFAULT_UNIDAD_TRIBUTARIA).toFixed(2)}
            </small>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="details-footer">
          {onDelete && (
            <button
              className="btn-delete-action"
              onClick={() => {
                onClose();
                onDelete(factura);
              }}
            >
              Eliminar
            </button>
          )}
          {onEdit && (
            <button
              className="btn-edit-action"
              onClick={() => {
                onClose();
                onEdit(factura);
              }}
            >
              Editar Factura
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default FacturaDetailsModal;
