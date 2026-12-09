import React from "react";
import Modal from "../../../../../../../../../common/Modal/Modal";
import "../../compras-con-factura/components/FacturaDetailsModal.css";

const CompraSinFacturaDetailsModal = ({
  isOpen,
  onClose,
  compra,
  onEdit,
  onDelete,
}) => {
  if (!compra) return null;

  const formatBs = (amount) =>
    `Bs. ${Number(amount || 0).toLocaleString("es-VE", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;

  const getInitials = (name) => {
    const clean = String(name || "").trim();
    return clean
      ? clean
          .split(" ")
          .filter(Boolean)
          .map((n) => n[0])
          .join("")
          .substring(0, 2)
          .toUpperCase()
      : "?";
  };

  const comprobanteStr = compra.comprobante_url ? String(compra.comprobante_url) : "";
  const isComprobanteImg =
    Boolean(comprobanteStr) &&
    (comprobanteStr.startsWith("data:image/") ||
      /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(comprobanteStr));

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Detalle de Compra sin Factura"
      size="md"
    >
      <div className="factura-details-content">
        <div className="details-header-section">
          <div className="provider-badge">
            <div className="provider-avatar-large">
              <span>{getInitials(compra.proveedor)}</span>
            </div>
            <div className="provider-info-large">
              <h3>{compra.proveedor}</h3>
              <span className="rif-tag">
                {compra.tipoRif}
                {compra.rif || "N/A"}
              </span>
            </div>
          </div>
          <div className="status-badge active">REGISTRADA</div>
        </div>

        <div className="details-grid">
          <div className="detail-group">
            <label>N° Nota Entrega</label>
            <div className="detail-value highlight">
              {compra.numeroNotaEntrega || "-"}
            </div>
          </div>
          <div className="detail-group">
            <label>Valuación Asociada</label>
            <div className="detail-value">{compra.valuacion || "Sin valuación"}</div>
          </div>
          <div className="detail-group">
            <label>Fecha Compra</label>
            <div className="detail-value">{compra.fechaCompra || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Fecha Recepción</label>
            <div className="detail-value">{compra.fechaRecibida || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Método de Pago</label>
            <div className="detail-value">{compra.modoPago || "-"}</div>
          </div>
          <div className="detail-group">
            <label>Contrato</label>
            <div className="detail-value">{compra.contrato || "-"}</div>
          </div>
        </div>

        <div className="details-section">
          <label className="section-label">Categorización</label>
          <div className="category-tags">
            <span className="cat-tag main">
              {compra.categoria || "Sin categoría"}
            </span>
            {Array.isArray(compra.subcategorias) &&
              compra.subcategorias.map(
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
          <label className="section-label">Descripción de la Compra</label>
          <div className="description-box">
            {compra.descripcion || "Sin descripción"}
          </div>
        </div>

        {compra.observaciones && (
          <div className="details-section">
            <label className="section-label">Observaciones</label>
            <div className="description-box warning">{compra.observaciones}</div>
          </div>
        )}

        {compra.comprobante_url && (
          <div className="details-section">
            <label className="section-label">Comprobante / Nota Adjunta</label>
            <div className="detail-comprobante-box">
              {isComprobanteImg ? (
                <a
                  href={compra.comprobante_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="detail-comprobante-img-link"
                >
                  <img
                    src={compra.comprobante_url}
                    alt={compra.comprobante_nombre || "Comprobante"}
                    className="detail-comprobante-img"
                  />
                </a>
              ) : null}
              <div className="detail-comprobante-footer">
                <span>{compra.comprobante_nombre || "Comprobante adjunto"}</span>
                <a
                  href={compra.comprobante_url}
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

        <div className="financials-grid">
          <div className="financial-row total">
            <span>Pago en Bolívares</span>
            <span className="amount-bs">{formatBs(compra.pagoBolivares)}</span>
          </div>
          <div className="financial-row total-usd">
            <span>Total en Dólares ($)</span>
            <span className="amount-usd">
              $ {Number(compra.totalDolares || 0).toFixed(2)}
            </span>
          </div>
          <div className="financial-row rate">
            <small>Tasa de cambio aplicada: {formatBs(compra.tasaPago)}/$</small>
          </div>
        </div>

        <div className="details-footer">
          {onDelete && (
            <button
              className="btn-delete-action"
              onClick={() => {
                onClose();
                onDelete(compra);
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
                onEdit(compra);
              }}
            >
              Editar Compra
            </button>
          )}
        </div>
      </div>
    </Modal>
  );
};

export default CompraSinFacturaDetailsModal;
