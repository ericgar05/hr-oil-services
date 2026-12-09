import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import CategoriasManager from "./CategoriasManager";
import SubcategoriasManager from "./SubcategoriasManager";
import ProveedoresManager from "./ProveedoresManager";
import UnidadTributariaManager from "./UnidadTributariaManager";
import "./Configuraciones.css";

const Configuraciones = ({ projectId, isStandalone = false }) => {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState("unidad-tributaria");

  const renderSection = () => {
    switch (activeSection) {
      case "unidad-tributaria":
        return <UnidadTributariaManager />;
      case "categorias":
        return <CategoriasManager />;
      case "subcategorias":
        return <SubcategoriasManager />;
      case "proveedores":
        return <ProveedoresManager projectId={projectId} />;
      default:
        return null;
    }
  };

  return (
    <div className="configuraciones-container">
      {isStandalone && (
        <button
          type="button"
          className="config-back-button"
          onClick={() =>
            navigate(
              `/project/${projectId}/administracion/gastos-administrativos/compra-facturacion`
            )
          }
        >
          ← Volver a Compra & Facturación
        </button>
      )}
      <div className="config-header-modern">
        <h2>Configuraciones de Compras</h2>
        <p>
          Administra el valor oficial de la Unidad Tributaria, categorías, subcategorías y proveedores del sistema.
        </p>
      </div>

      <div className="config-grid">
        <div
          className={`config-card ${activeSection === "unidad-tributaria" ? "active" : ""}`}
          onClick={() => setActiveSection("unidad-tributaria")}
        >
          <span className="config-card-tag fiscal">FISCAL</span>
          <h3>Unidad Tributaria (U.T.)</h3>
          <p>Configurar valor oficial vigente en Bolívares</p>
        </div>

        <div
          className={`config-card ${activeSection === "categorias" ? "active" : ""}`}
          onClick={() => setActiveSection("categorias")}
        >
          <span className="config-card-tag">CATÁLOGO</span>
          <h3>Categorías</h3>
          <p>Administrar categorías principales de compras</p>
        </div>

        <div
          className={`config-card ${activeSection === "subcategorias" ? "active" : ""}`}
          onClick={() => setActiveSection("subcategorias")}
        >
          <span className="config-card-tag">CATÁLOGO</span>
          <h3>Subcategorías</h3>
          <p>Administrar destinos y subcategorías</p>
        </div>

        <div
          className={`config-card ${activeSection === "proveedores" ? "active" : ""}`}
          onClick={() => setActiveSection("proveedores")}
        >
          <span className="config-card-tag">DIRECTORIO</span>
          <h3>Proveedores</h3>
          <p>Administrar base de datos global de proveedores</p>
        </div>
      </div>

      {activeSection && (
        <div className="active-section-container">{renderSection()}</div>
      )}
    </div>
  );
};

export default Configuraciones;
