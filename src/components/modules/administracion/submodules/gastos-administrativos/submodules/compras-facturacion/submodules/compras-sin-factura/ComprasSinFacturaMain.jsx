import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useProjects } from "../../../../../../../../../contexts/ProjectContext";
import ModuleDescription from "../../../../../../../_core/ModuleDescription/ModuleDescription";
import CompraSinFacturaForm from "./components/ComprasSinFacturaForm";
import ComprasSinFacturaList from "./components/ComprasSinFacturaList";
import ProveedoresSinFacturaList from "./components/ProveedoresSinFacturaList";
import Configuraciones from "../../components/Configuraciones";
import "./ComprasSinFacturaMain.css";
import "../../ComprasModern.css";

const IconArrowLeft = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <line x1="19" y1="12" x2="5" y2="12"></line>
    <polyline points="12 19 5 12 12 5"></polyline>
  </svg>
);

const IconList = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round">
    <path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path>
    <line x1="3" y1="6" x2="21" y2="6"></line>
    <path d="M16 10a4 4 0 0 1-8 0"></path>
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

const ComprasSinFacturaMain = ({ projectId }) => {
  const { selectedProject } = useProjects();
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState("lista-compras");
  const [compraEdit, setCompraEdit] = useState(null);
  const [refreshData, setRefreshData] = useState(0);
  const [comprasCount, setComprasCount] = useState(0);

  const [filtroCategoria, setFiltroCategoria] = useState("");
  const [filtroProveedor, setFiltroProveedor] = useState("");
  const [fechaInicio, setFechaInicio] = useState("");
  const [fechaFin, setFechaFin] = useState("");
  const [availableCategories, setAvailableCategories] = useState([]);

  const handleCompraSaved = () => {
    setCompraEdit(null);
    setRefreshData((prev) => prev + 1);
    setActiveTab("lista-compras");
  };

  const handleEditCompra = (compra) => {
    setCompraEdit(compra);
    setActiveTab("nueva-compra");
  };

  const handleCancelEdit = () => {
    setCompraEdit(null);
    setActiveTab("lista-compras");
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
        title="Compras sin Factura"
        description={`Control de compras informales, notas de entrega y comprobantes - ${
          selectedProject?.name || ""
        }`}
      />

      {/* Barra de Filtros Moderna */}
      {(activeTab === "lista-compras" || activeTab === "proveedores") && (
        <div className="compras-filters-card">
          <div className="compras-search-input-wrap">
            <input
              type="text"
              placeholder={
                activeTab === "proveedores"
                  ? "Buscar proveedor o RIF..."
                  : "Buscar proveedor, RIF o N° nota..."
              }
              className="compras-input"
              value={filtroProveedor}
              onChange={(e) => setFiltroProveedor(e.target.value)}
            />
          </div>

          {activeTab === "lista-compras" && (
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
        {activeTab === "lista-compras" && (
          <ComprasSinFacturaList
            projectId={projectId}
            projectName={selectedProject?.name || ""}
            onEditCompra={handleEditCompra}
            refreshTrigger={refreshData}
            parentFilters={{
              filtroCategoria,
              filtroProveedor,
              fechaInicio,
              fechaFin,
            }}
            onCategoriesLoaded={setAvailableCategories}
            onCountChange={setComprasCount}
          />
        )}

        {activeTab === "nueva-compra" && (
          <CompraSinFacturaForm
            projectId={projectId}
            onCompraSaved={handleCompraSaved}
            compraEdit={compraEdit}
            onCancelEdit={handleCancelEdit}
          />
        )}

        {activeTab === "proveedores" && (
          <ProveedoresSinFacturaList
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
          className={`tab-btn ${activeTab === "lista-compras" ? "active" : ""}`}
          onClick={() => {
            setCompraEdit(null);
            setActiveTab("lista-compras");
          }}
        >
          <div className="tab-icon-wrap">
            <IconList />
            {comprasCount > 0 && (
              <span className="tab-count-badge">{comprasCount}</span>
            )}
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Lista de Compras</span>
            <span className="tab-label-mobile">Lista</span>
          </span>
        </button>

        <button
          type="button"
          className={`tab-btn ${activeTab === "nueva-compra" ? "active" : ""}`}
          onClick={() => setActiveTab("nueva-compra")}
        >
          <div className="tab-icon-wrap">
            <IconPlus />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">
              {compraEdit ? "Editar Compra" : "Nueva Compra"}
            </span>
            <span className="tab-label-mobile">
              {compraEdit ? "Editar" : "Nueva"}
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
            <span className="tab-label-desktop">Proveedores</span>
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

export default ComprasSinFacturaMain;
