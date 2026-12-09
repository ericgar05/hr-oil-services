import React, { useState, useEffect } from "react";
import { useNotification } from "../../../../../../../../contexts/NotificationContext";
import {
  fetchUnidadTributaria,
  saveUnidadTributaria,
  DEFAULT_UNIDAD_TRIBUTARIA,
} from "../utils/comprasHelpers";

const UnidadTributariaManager = () => {
  const { showToast } = useNotification();
  const [valorUT, setValorUT] = useState(DEFAULT_UNIDAD_TRIBUTARIA);
  const [updatedAt, setUpdatedAt] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    const loadUT = async () => {
      setLoading(true);
      const res = await fetchUnidadTributaria();
      setValorUT(res.valor);
      setUpdatedAt(res.updated_at);
      setLoading(false);
    };
    loadUT();
  }, []);

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg("");
    setSaving(true);
    try {
      const saved = await saveUnidadTributaria(valorUT);
      setValorUT(saved.valor);
      setUpdatedAt(saved.updated_at);
      showToast(
        `Unidad Tributaria actualizada a Bs ${Number(saved.valor).toFixed(2)}.`,
        "success"
      );
    } catch (err) {
      setErrorMsg(err.message || "Error al guardar la Unidad Tributaria.");
      showToast(err.message || "Error al guardar la Unidad Tributaria.", "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="manager-container ut-manager-panel">
      <div className="manager-header">
        <div>
          <h3 style={{ margin: 0, color: "#0f172a" }}>Configuración Fiscal • Unidad Tributaria (U.T.)</h3>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: "0.875rem" }}>
            Define el valor oficial en Bolívares usado automáticamente para el cálculo de sustraendo ISLR (Personas Naturales).
          </p>
        </div>
      </div>

      {loading ? (
        <p style={{ color: "#64748b" }}>Cargando valor vigente...</p>
      ) : (
        <form onSubmit={handleSave} className="ut-form-card">
          {errorMsg && <div className="ut-error-banner">{errorMsg}</div>}

          <div className="ut-input-row">
            <div className="ut-field">
              <label htmlFor="ut-input">Valor Oficial Vigente (Bs / U.T.)</label>
              <input
                id="ut-input"
                type="number"
                step="0.01"
                min="0.01"
                value={valorUT}
                onChange={(e) => setValorUT(e.target.value)}
                required
              />
            </div>

            <button type="submit" className="ut-save-btn" disabled={saving}>
              {saving ? "Guardando..." : "Guardar U.T."}
            </button>
          </div>

          <div className="ut-meta-info">
            <span>
              <strong>Base de sustraendo actual (83,3333 U.T.):</strong> Bs{" "}
              {((Number(valorUT) || 0) * 83.3333).toLocaleString("es-VE", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
            {updatedAt && (
              <span>
                Última actualización:{" "}
                {new Date(updatedAt).toLocaleString("es-VE")}
              </span>
            )}
          </div>
        </form>
      )}
    </div>
  );
};

export default UnidadTributariaManager;
