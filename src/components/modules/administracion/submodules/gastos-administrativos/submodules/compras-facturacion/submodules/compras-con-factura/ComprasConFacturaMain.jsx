import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjects } from "../../../../../../../../../contexts/ProjectContext";
import ModuleDescription from "../../../../../../../_core/ModuleDescription/ModuleDescription";
import FacturaForm from "./components/FacturaForm";
import FacturasList from "./components/FacturasList";
import ProveedoresList from "./components/ProveedoresList";
import Configuraciones from "../../components/Configuraciones";
import "./ComprasConFacturaMain.css";
import "../../ComprasModern.css";

const IconArrowLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);

const IconList = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
  </svg>
);

const IconPlus = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="5" x2="12" y2="19"></line>
    <line x1="5" y1="12" x2="19" y2="12"></line>
  </svg>
);

const IconUsers = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
    <circle cx="9" cy="7" r="4"></circle>
    <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
    <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
  </svg>
);

const IconSettings = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="3"></circle>
    <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"></path>
  </svg>
);

const ComprasConFacturaMain = ({ projectId }) => {
  const { selectedProject } = useProjects();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("lista-facturas");
  const [facturaEdit, setFacturaEdit] = useState(null);
  const [refreshData, setRefreshData] = useState(0);
  const [facturasCount, setFacturasCount] = useState(0);

  // Filtros compartidos
  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroProveedor, setFiltroProveedor] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [availableCategories, setAvailableCategories] = useState([]);

  const handleFacturaSaved = () => {
    setFacturaEdit(null);
    setRefreshData((prev) => prev + 1);
    setActiveTab("lista-facturas");
  };

  const handleEditFactura = (factura) => {
    setFacturaEdit(factura);
    setActiveTab("nueva-factura");
  };

  const handleCancelEdit = () => {
    setFacturaEdit(null);
    setActiveTab("lista-facturas");
  };

  const handleBack = () => {
    navigate(
      `/project/${selectedProject?.id || projectId}/administracion/gastos-administrativos/compra-facturacion`
    );
  };

  const hasActiveFilters = Boolean(
    filtroProveedor || filtroCategoria || fechaInicio || fechaFin
  );

  const clearFilters = () => {
    setFiltroProveedor("");
    setFiltroCategoria("");
    setFechaInicio("");
    setFechaFin("");
  };

  return (
    <div className="compras-modern-main">
      <ModuleDescription
        title="Compras con Factura"
        description={`Gestión fiscal de facturas, retenciones IVA/ISLR y comprobantes - ${
          selectedProject?.name || ""
        }`}
      />

      {/* Barra de Filtros Moderna */}
      {(activeTab === "lista-facturas" || activeTab === "proveedores") && (
        <div className="compras-filters-card">
          <div className="compras-search-input-wrap">
            <input
              type="text"
              placeholder={
                activeTab === "proveedores"
                  ? "Buscar proveedor o RIF..."
                  : "Buscar proveedor, RIF o N° factura..."
              }
              className="compras-input"
              value={filtroProveedor}
              onChange={(e) => setFiltroProveedor(e.target.value)}
            />
          </div>

          {activeTab === "lista-facturas" && (
            <>
              <select
                className="compras-select"
                value={filtroCategoria}
                onChange={(e) => setFiltroCategoria(e.target.value)}
              >
                <option value="">Todas las categorías</option>
                {availableCategories.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>

              <div className="compras-dates-group">
                <div className="compras-date-item">
                  <label>Desde</label>
                  <input
                    type="date"
                    className="compras-date-input"
                    value={fechaInicio}
                    onChange={(e) => setFechaInicio(e.target.value)}
                  />
                </div>
                <div className="compras-date-item">
                  <label>Hasta</label>
                  <input
                    type="date"
                    className="compras-date-input"
                    value={fechaFin}
                    onChange={(e) => setFechaFin(e.target.value)}
                  />
                </div>
              </div>
            </>
          )}

          {hasActiveFilters && (
            <button
              type="button"
              className="btn-clear-filters"
              onClick={clearFilters}
            >
              Limpiar
            </button>
          )}
        </div>
      )}

      {/* Área de Contenido */}
      <div className="compras-content-card">
        {activeTab === "lista-facturas" && (
          <FacturasList
            projectId={projectId}
            projectName={selectedProject?.name || ""}
            onEditFactura={handleEditFactura}
            refreshTrigger={refreshData}
            parentFilters={{
              filtroCategoria,
              filtroProveedor,
              fechaInicio,
              fechaFin,
            }}
            onCategoriesLoaded={setAvailableCategories}
            onCountChange={setFacturasCount}
          />
        )}

        {activeTab === "nueva-factura" && (
          <FacturaForm
            projectId={projectId}
            onFacturaSaved={handleFacturaSaved}
            facturaEdit={facturaEdit}
            onCancelEdit={handleCancelEdit}
          />
        )}

        {activeTab === "proveedores" && (
          <ProveedoresList
            projectId={projectId}
            refreshTrigger={refreshData}
            parentFilters={{
              filtroProveedor,
            }}
          />
        )}

        {activeTab === "configuraciones" && (
          <Configuraciones projectId={projectId} />
        )}
      </div>

      {/* Barra de Navegación Fija Inferior (PC y Móvil) */}
      <nav className="compras-bottom-tabs-bar">
        <button
          type="button"
          className="tab-btn tab-btn-back"
          onClick={handleBack}
          title="Volver a Compra & Facturación"
        >
          <div className="tab-icon-wrap">
            <IconArrowLeft />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Volver a Compras</span>
            <span className="tab-label-mobile">Compras</span>
          </span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === "lista-facturas" ? "active" : ""}`}
          onClick={() => {
            setFacturaEdit(null);
            setActiveTab("lista-facturas");
          }}
        >
          <div className="tab-icon-wrap">
            <IconList />
            {facturasCount > 0 && (
              <span className="tab-count-badge">{facturasCount}</span>
            )}
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Lista de Facturas</span>
            <span className="tab-label-mobile">Facturas</span>
          </span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === "nueva-factura" ? "active" : ""}`}
          onClick={() => setActiveTab("nueva-factura")}
        >
          <div className="tab-icon-wrap">
            <IconPlus />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">
              {facturaEdit ? "Editar Factura" : "Nueva Factura"}
            </span>
            <span className="tab-label-mobile">
              {facturaEdit ? "Editar" : "Nueva"}
            </span>
          </span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === "proveedores" ? "active" : ""}`}
          onClick={() => setActiveTab("proveedores")}
        >
          <div className="tab-icon-wrap">
            <IconUsers />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Proveedores y Ret.</span>
            <span className="tab-label-mobile">Proveed.</span>
          </span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === "configuraciones" ? "active" : ""}`}
          onClick={() => setActiveTab("configuraciones")}
        >
          <div className="tab-icon-wrap">
            <IconSettings />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Configuraciones</span>
            <span className="tab-label-mobile">Config.</span>
          </span>
        </button>
      </nav>
    </div>
  );
};

export default ComprasConFacturaMain;
