import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import ModuleDescription from "../../../../../_core/ModuleDescription/ModuleDescription";
import { useProjects } from "../../../../../../../contexts/ProjectContext";
import supabase from "../../../../../../../api/supaBase";
import {
  ClipBoardIcon,
  CartShoppingIcon,
  InfoIcon,
  ConfigIcon,
  MultiUsersIcon,
  SackDollarIcon,
} from "../../../../../../../assets/icons/Icons";
import Modal from "../../../../../../common/Modal/Modal";
import "./ComprasFacturacionMain.css";

const ComprasFacturacionMain = ({ projectId }) => {
  const navigate = useNavigate();
  const { selectedProject } = useProjects();
  const [showInfoModal, setShowInfoModal] = useState(false);
  const [summaryData, setSummaryData] = useState({
    countFacturas: 0,
    countSinFactura: 0,
    countProveedores: 0,
    totalFacturasUSD: 0,
    totalSinFacturaUSD: 0,
  });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const fetchSummaryData = async () => {
      if (!projectId) return;
      setLoading(true);
      try {
        const [facturasRes, sinFacturaRes] = await Promise.all([
          supabase
            .from("facturas")
            .select("id, tipoRif, rif, proveedor, totalPagarDolares")
            .eq("projectId", projectId)
            .neq("status", "deleted"),
          supabase
            .from("compras_sin_factura")
            .select("id, tipoRif, rif, proveedor, totalDolares")
            .eq("projectId", projectId)
            .neq("status", "deleted"),
        ]);

        if (facturasRes.error) throw facturasRes.error;
        if (sinFacturaRes.error) throw sinFacturaRes.error;

        const facturasRows = facturasRes.data || [];
        const sinFacturaRows = sinFacturaRes.data || [];

        const totalFacturasUSD = facturasRows.reduce(
          (sum, item) => sum + (Number(item.totalPagarDolares) || 0),
          0
        );
        const totalSinFacturaUSD = sinFacturaRows.reduce(
          (sum, item) => sum + (Number(item.totalDolares) || 0),
          0
        );

        const proveedores = new Set([
          ...facturasRows.map((f) => `${f.tipoRif || ""}${f.rif || f.proveedor || ""}`),
          ...sinFacturaRows.map((c) => `${c.tipoRif || ""}${c.rif || c.proveedor || ""}`),
        ]);

        setSummaryData({
          countFacturas: facturasRows.length,
          countSinFactura: sinFacturaRows.length,
          countProveedores: proveedores.size,
          totalFacturasUSD,
          totalSinFacturaUSD,
        });
      } catch (error) {
        console.error("Error fetching summary data:", error);
      } finally {
        setLoading(false);
      }
    };

    fetchSummaryData();
  }, [projectId]);

  const submodules = [
    {
      id: "compras-con-factura",
      title: "Compras con Factura",
      description:
        "Registro fiscal, cálculo de IVA/ISLR con Unidad Tributaria, comprobantes y retenciones",
      icon: <ClipBoardIcon />,
      path: "compras-con-factura",
      badge: `${summaryData.countFacturas} registros`,
      amount: summaryData.totalFacturasUSD,
    },
    {
      id: "compras-sin-factura",
      title: "Compras sin Factura",
      description:
        "Control de gastos menores, notas de entrega, comprobantes y pagos Multi-Banco",
      icon: <CartShoppingIcon />,
      path: "compras-sin-factura",
      badge: `${summaryData.countSinFactura} registros`,
      amount: summaryData.totalSinFacturaUSD,
    },
    {
      id: "configuraciones",
      title: "Configuraciones y U.T.",
      description:
        "Unidad Tributaria oficial vigente, categorías, subcategorías y proveedores globales",
      icon: <ConfigIcon />,
      path: "configuraciones",
      badge: `${summaryData.countProveedores} proveedores`,
      amount: null,
    },
  ];

  const granTotalUSD =
    (summaryData.totalFacturasUSD || 0) + (summaryData.totalSinFacturaUSD || 0);

  if (!projectId) {
    return (
      <div className="compras-facturacion-main">
        <ModuleDescription title="COMPRA & FACTURACIÓN" />
        <p>Por favor, seleccione un proyecto para gestionar las compras y facturas.</p>
      </div>
    );
  }

  return (
    <div className="compras-facturacion-main">
      <button
        className="cf-back-button"
        onClick={() =>
          navigate(`/project/${projectId}/administracion/gastos-administrativos`)
        }
      >
        ← Volver a Gastos Administrativos
      </button>

      <ModuleDescription
        title="Compra & Facturación"
        description={`Gestión integral de compras fiscales, gastos menores y retenciones - ${
          selectedProject?.name || ""
        }`}
        action={
          <button
            className="btn-info-circle"
            onClick={() => setShowInfoModal(true)}
            title="Ver información del módulo"
          >
            <InfoIcon />
          </button>
        }
      />

      {/* Tarjeta de Identidad del Módulo */}
      <div className="cf-identity-card">
        <div className="cf-identity-content">
          <div className="cf-identity-tags">
            <span className="cf-tag primary">GASTOS ADMINISTRATIVOS</span>
            <span className="cf-tag neutral">
              Proyecto: <strong>{selectedProject?.name || ""}</strong>
            </span>
          </div>
          <h3 className="cf-identity-title">Consolidado de Compras</h3>
          <p className="cf-identity-sub">
            {loading
              ? "Actualizando estadísticas..."
              : `${summaryData.countFacturas + summaryData.countSinFactura} operaciones registradas con ${summaryData.countProveedores} proveedor(es) activos`}
          </p>
        </div>

        <div className="cf-grand-total-pill">
          <span className="cf-pill-label">Gran Total Acumulado</span>
          <span className="cf-pill-value">
            ${granTotalUSD.toLocaleString("en-US", {
              minimumFractionDigits: 2,
              maximumFractionDigits: 2,
            })}
          </span>
        </div>
      </div>

      {/* KPIs Ejecutivos */}
      <div className="cf-kpi-grid">
        <div className="cf-kpi-card">
          <div className="cf-kpi-icon primary">
            <ClipBoardIcon width={22} height={22} />
          </div>
          <div className="cf-kpi-body">
            <span className="cf-kpi-label">Con Factura ({summaryData.countFacturas})</span>
            <strong className="cf-kpi-value">
              ${summaryData.totalFacturasUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        </div>

        <div className="cf-kpi-card">
          <div className="cf-kpi-icon info">
            <CartShoppingIcon width={22} height={22} />
          </div>
          <div className="cf-kpi-body">
            <span className="cf-kpi-label">Sin Factura ({summaryData.countSinFactura})</span>
            <strong className="cf-kpi-value">
              ${summaryData.totalSinFacturaUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        </div>

        <div className="cf-kpi-card">
          <div className="cf-kpi-icon purple">
            <MultiUsersIcon width={22} height={22} />
          </div>
          <div className="cf-kpi-body">
            <span className="cf-kpi-label">Proveedores Activos</span>
            <strong className="cf-kpi-value">{summaryData.countProveedores}</strong>
          </div>
        </div>

        <div className="cf-kpi-card">
          <div className="cf-kpi-icon success">
            <SackDollarIcon width={22} height={22} />
          </div>
          <div className="cf-kpi-body">
            <span className="cf-kpi-label">Gran Total USD</span>
            <strong className="cf-kpi-value text-green">
              ${granTotalUSD.toLocaleString("en-US", {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </strong>
          </div>
        </div>
      </div>

      {/* Tarjetas de Acceso a Submódulos */}
      <div className="compras-facturacion-grid">
        {submodules.map((submodule) => (
          <div
            key={submodule.id}
            className="compras-facturacion-card"
            onClick={() =>
              navigate(
                `/project/${projectId}/administracion/gastos-administrativos/compra-facturacion/${submodule.path}`
              )
            }
          >
            <div className="cf-card-top">
              <div className="compras-card-icon">{submodule.icon}</div>
              <span className="cf-card-badge">{submodule.badge}</span>
            </div>
            <div className="compras-card-content">
              <h3>{submodule.title}</h3>
              <p>{submodule.description}</p>
            </div>
            <div className="compras-card-footer">
              {submodule.amount !== null ? (
                <strong className="cf-card-amount">
                  ${" "}
                  {submodule.amount.toLocaleString("en-US", {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </strong>
              ) : (
                <small>Parámetros fiscales y catálogos</small>
              )}
              <span className="card-arrow">Ingresar →</span>
            </div>
          </div>
        ))}
      </div>

      <Modal
        isOpen={showInfoModal}
        onClose={() => setShowInfoModal(false)}
        title="Información del Módulo"
      >
        <div className="modal-info-content">
          <p>
            Este módulo centraliza las compras fiscales y gastos operativos del proyecto.
          </p>
          <h3>Capacidades Activas:</h3>
          <ul className="info-list">
            <li>Cálculo automático de IVA (16%), retenciones IVA/ISLR y Unidad Tributaria persistente.</li>
            <li>Adjunto digital de fotos o PDFs de comprobantes en cada compra o factura.</li>
            <li>Exportación directa a Excel (.xlsx) respetando los filtros aplicados.</li>
            <li>Sincronización inmediata con el Resumen Ejecutivo del proyecto.</li>
          </ul>
        </div>
      </Modal>
    </div>
  );
};

export default ComprasFacturacionMain;
