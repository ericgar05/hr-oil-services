import { useMemo, useState, useRef, useEffect } from "react";
import { useProjects } from "../../../contexts/ProjectContext";
import { useBudget } from "../../../contexts/BudgetContext";
import { useCurrency } from "../../../contexts/CurrencyContext";
import { useValuation } from "../../../contexts/ValuationContext";
import { useOperaciones } from "../../../contexts/OperacionesContext";
import { usePersonal } from "../../../contexts/PersonalContext";
import { getMainCurrency } from "../../../utils/mainCurrency";
import ModuleDescription from "../_core/ModuleDescription/ModuleDescription";
import { ResumeCard } from "../../resume/ResumeCard";
import ValuacionResumenCard from "./components/ValuacionResumenCard";
import ValuacionCategoriasModal from "./components/ValuacionCategoriasModal";
import ValuacionPayrollModal from "./components/ValuacionPayrollModal";
import {
  SackDollarIcon,
  CartShoppingIcon,
  MultiUsersIcon,
} from "../../../assets/icons/Icons";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import "./ResumenMain.css";

// Iconos Outline para Barra de Navegación y KPIs
const IconOverview = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <rect x="3" y="3" width="7" height="9"></rect>
    <rect x="14" y="3" width="7" height="5"></rect>
    <rect x="14" y="12" width="7" height="9"></rect>
    <rect x="3" y="16" width="7" height="5"></rect>
  </svg>
);

const IconValuations = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
    <polyline points="14 2 14 8 20 8"></polyline>
    <line x1="16" y1="13" x2="8" y2="13"></line>
    <line x1="16" y1="17" x2="8" y2="17"></line>
  </svg>
);

const IconExpenses = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <line x1="12" y1="1" x2="12" y2="23"></line>
    <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
  </svg>
);

const IconTrendingUp = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="23 6 13.5 15.5 8.5 10.5 1 18"></polyline>
    <polyline points="17 6 23 6 23 12"></polyline>
  </svg>
);

const IconChevronUp = ({ rotated = false }) => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2.2"
    strokeLinecap="round"
    strokeLinejoin="round"
    style={{
      transform: rotated ? "rotate(180deg)" : "rotate(0deg)",
      transition: "transform 0.2s ease",
      flexShrink: 0,
    }}
  >
    <polyline points="18 15 12 9 6 15"></polyline>
  </svg>
);

const IconChevronLeft = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="15 18 9 12 15 6"></polyline>
  </svg>
);

const IconChevronRight = () => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <polyline points="9 18 15 12 9 6"></polyline>
  </svg>
);

const ResumenMain = () => {
  const { selectedProject } = useProjects();
  const { budget, loading: budgetLoading } = useBudget();
  const { valuations, loading: valuationsLoading } = useValuation();
  const { formatCurrency, convertToUSD, customRates } = useCurrency();
  const { facturas, comprasSinFactura } = useOperaciones();
  const { getPagosByProject, getPagosContratistasByProject } = usePersonal();

  const [allPagos, setAllPagos] = useState([]);
  const [allPagosContratistas, setAllPagosContratistas] = useState([]);
  const [loadingAllPagos, setLoadingAllPagos] = useState(true);

  // Pestaña activa: "general" | "valuaciones" | "gastos"
  const [activeTab, setActiveTab] = useState("general");
  const [isValSelectorOpen, setIsValSelectorOpen] = useState(false);
  const valSelectorRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (valSelectorRef.current && !valSelectorRef.current.contains(event.target)) {
        setIsValSelectorOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Modales globales
  const [showGastosGlobalesModal, setShowGastosGlobalesModal] = useState(false);
  const [showNominaGlobalModal, setShowNominaGlobalModal] = useState(false);

  useEffect(() => {
    const fetchAllPagos = async () => {
      if (selectedProject?.id) {
        setLoadingAllPagos(true);
        const [fetchedPagos, fetchedPagosContratistas] = await Promise.all([
          getPagosByProject(selectedProject.id),
          getPagosContratistasByProject(selectedProject.id),
        ]);
        setAllPagos(fetchedPagos || []);
        setAllPagosContratistas(fetchedPagosContratistas || []);
        setLoadingAllPagos(false);
      }
    };
    fetchAllPagos();
  }, [selectedProject?.id, getPagosByProject, getPagosContratistasByProject]);

  const mainCurrency = useMemo(() => getMainCurrency(budget), [budget]);
  const carouselRef = useRef(null);
  const [currentSlide, setCurrentSlide] = useState(0);
  const totalSlides = valuations?.length || 0;

  const nextSlide = () => setCurrentSlide((prev) => Math.min(prev + 1, totalSlides - 1));
  const prevSlide = () => setCurrentSlide((prev) => Math.max(prev - 1, 0));
  const goToSlide = (slideIndex) => setCurrentSlide(slideIndex);

  useEffect(() => {
    if (carouselRef.current) {
      const slideWidth =
        carouselRef.current.querySelector(".valuacion-card-carousel")?.offsetWidth || 0;
      carouselRef.current.style.transform = `translateX(${-currentSlide * slideWidth}px)`;
    }
  }, [currentSlide, totalSlides, activeTab]);

  useEffect(() => {
    setCurrentSlide(0);
  }, [valuations]);

  const safeConvertToUSD = (amount, currency) =>
    convertToUSD
      ? convertToUSD(Number(amount || 0), currency || "USD")
      : Number(amount || 0);

  const convertFromUSD = (amount) => {
    const rate = mainCurrency === "USD" ? 1 : customRates?.[mainCurrency] || 1;
    return amount * rate;
  };

  const {
    totalPresupuesto_USD,
    totalEjecutado_USD,
    porcentajeTotalEjecutado,
    presupuestoItems,
    totalGastosTodasValuaciones_USD,
    totalUtilidadProyectadaGlobal_USD,
    totalComisionesYDeduccionesGlobal_USD,
    budgetChartData,
    donutBase_USD,
    subtotalConIVA_USD,
    totalGastosOperativosYAdministrativos_USD,
    totalPagosNominaGlobal_USD,
    categoriasGlobalesOrdenadas,
    gastosPublicPorCategoria,
    valuationsByYearCount,
    valuationsComparisonData,
  } = useMemo(() => {
    const subtotales = {
      USD: { conIVA: 0, sinIVA: 0 },
      EUR: { conIVA: 0, sinIVA: 0 },
      BS: { conIVA: 0, sinIVA: 0 },
    };

    budget?.items?.forEach((item) => {
      if (!item || !item.moneda) return;
      const monto = Number(item.montoContrato || 0);
      const target = item.aplicaIVA ? "conIVA" : "sinIVA";
      subtotales[item.moneda] = subtotales[item.moneda] || { conIVA: 0, sinIVA: 0 };
      subtotales[item.moneda][target] += monto;
    });

    const subtotalConIVA_USD = Object.entries(subtotales).reduce(
      (sum, [curr, vals]) => sum + safeConvertToUSD(vals.conIVA, curr),
      0
    );
    const subtotalSinIVA_USD = Object.entries(subtotales).reduce(
      (sum, [curr, vals]) => sum + safeConvertToUSD(vals.sinIVA, curr),
      0
    );
    const totalPresupuesto_USD = subtotalConIVA_USD + subtotalSinIVA_USD;

    const totalEjecutado_USD =
      valuations?.reduce((sum, v) => {
        const subtotal = v.totales?.subtotal || 0;
        const currency = v.totales?.currency || mainCurrency;
        return sum + safeConvertToUSD(subtotal, currency);
      }, 0) || 0;

    const donutBase_USD = subtotalConIVA_USD > 0 ? subtotalConIVA_USD : totalPresupuesto_USD;
    const porcentajeTotalEjecutado =
      donutBase_USD > 0 ? (totalEjecutado_USD / donutBase_USD) * 100 : 0;

    const generarConversiones = (usdAmount) => {
      const tasaEUR = customRates?.EUR || 0.92;
      const eurAmount = usdAmount * tasaEUR;
      const conversiones = [];
      if (mainCurrency !== "USD") conversiones.push(formatCurrency(usdAmount, "USD"));
      if (mainCurrency !== "EUR") conversiones.push(formatCurrency(eurAmount, "EUR"));
      return conversiones.join(" | ");
    };

    // Totales globales consistentes usando totalPagarDolares ?? pagadoDolares
    const totalComprasConFacturaGlobal_USD = facturas
      ? facturas.reduce(
          (acc, curr) => acc + parseFloat(curr.totalPagarDolares ?? curr.pagadoDolares ?? 0),
          0
        )
      : 0;

    const totalComprasSinFacturaGlobal_USD = comprasSinFactura
      ? comprasSinFactura.reduce((acc, curr) => acc + parseFloat(curr.totalDolares || 0), 0)
      : 0;

    const totalPagosNominaEmpleados_USD = allPagos
      ? allPagos.reduce((acc, curr) => {
          const totalPagoUSD = (curr.pagos || []).reduce(
            (pagoAcc, pago) => pagoAcc + parseFloat(pago.montoTotalUSD || 0),
            0
          );
          return acc + totalPagoUSD;
        }, 0)
      : 0;

    const totalPagosContratistas_USD = allPagosContratistas
      ? allPagosContratistas.reduce((acc, curr) => {
          const pagosArray = Array.isArray(curr.pagos) ? curr.pagos : [];
          const totalPagoUSD = pagosArray.reduce(
            (pagoAcc, pago) => pagoAcc + parseFloat(pago.monto_total_usd || 0),
            0
          );
          return acc + totalPagoUSD;
        }, 0)
      : 0;

    const totalPagosNominaGlobal_USD =
      totalPagosNominaEmpleados_USD + totalPagosContratistas_USD;

    const totalGastosTodasValuaciones_USD =
      totalComprasConFacturaGlobal_USD +
      totalComprasSinFacturaGlobal_USD +
      totalPagosNominaGlobal_USD;

    // Conteo por año del proyecto actual para SENIAT (evita N+1 queries)
    const valuationsByYearCount = {};
    valuations?.forEach((v) => {
      if (!v.periodoInicio) return;
      const yr = new Date(v.periodoInicio).getFullYear();
      valuationsByYearCount[yr] = (valuationsByYearCount[yr] || 0) + 1;
    });

    let totalIngresosNetos_USD = 0;
    let totalComisionesYDeduccionesGlobal_USD = 0;
    const valuationsComparisonData = [];

    valuations?.forEach((valuacion, idx) => {
      const subtotalValuacion = valuacion.totales?.subtotal || 0;
      const currencyValuacion = valuacion.totales?.currency || mainCurrency;
      const subtotalValuacionUSD = safeConvertToUSD(subtotalValuacion, currencyValuacion);

      const montoBanco = subtotalValuacionUSD * (1 - 0.081);
      const diffSubtotalBanco = subtotalValuacionUSD - montoBanco;
      const dedAlcaldia = montoBanco * 0.03;
      const dedISLR = montoBanco * 0.01;
      const totalDedGov = dedAlcaldia + dedISLR;

      const baseComisiones = montoBanco - totalDedGov;
      const comisionCobro = baseComisiones * 0.15;
      const d25 = baseComisiones * 0.25;
      const baseOtras = baseComisiones - d25;
      const totalOtras = baseOtras * 0.12; // 8% + 2% + 2%
      const totalComisiones = comisionCobro + d25 + totalOtras;

      const deduccionesYComisiones = diffSubtotalBanco + totalDedGov + totalComisiones;
      const netoDisponible = montoBanco - totalDedGov - totalComisiones;

      totalComisionesYDeduccionesGlobal_USD += deduccionesYComisiones;
      totalIngresosNetos_USD += netoDisponible;

      valuationsComparisonData.push({
        name: valuacion.numero || `Val. ${idx + 1}`,
        Valuado: Number(subtotalValuacionUSD.toFixed(2)),
        "Neto Banco": Number(netoDisponible.toFixed(2)),
        Deducciones: Number(deduccionesYComisiones.toFixed(2)),
      });
    });

    const totalUtilidadProyectadaGlobal_USD =
      totalIngresosNetos_USD - totalGastosTodasValuaciones_USD;

    const disponible_USD = Math.max(0, donutBase_USD - totalEjecutado_USD);
    const budgetChartData = [
      {
        name: "Ejecutado",
        value: totalEjecutado_USD,
        color: "#1e40af",
        formattedValue: formatCurrency(convertFromUSD(totalEjecutado_USD), mainCurrency),
      },
      {
        name: "Disponible",
        value: disponible_USD,
        color: "#e2e8f0",
        formattedValue: formatCurrency(convertFromUSD(disponible_USD), mainCurrency),
      },
    ];

    const totalGastosOperativosYAdministrativos_USD =
      totalComprasConFacturaGlobal_USD + totalComprasSinFacturaGlobal_USD;

    const gastosPublicPorCategoria = {};
    facturas?.forEach((factura) => {
      const categoria = factura.categoria || "Sin Categoría";
      const monto = Number(factura.totalPagarDolares ?? factura.pagadoDolares ?? 0);
      if (!gastosPublicPorCategoria[categoria]) {
        gastosPublicPorCategoria[categoria] = { conFactura: 0, sinFactura: 0, total: 0 };
      }
      gastosPublicPorCategoria[categoria].conFactura += monto;
      gastosPublicPorCategoria[categoria].total += monto;
    });

    comprasSinFactura?.forEach((compra) => {
      const categoria = compra.categoria || "Sin Categoría";
      const monto = Number(compra.totalDolares || 0);
      if (!gastosPublicPorCategoria[categoria]) {
        gastosPublicPorCategoria[categoria] = { conFactura: 0, sinFactura: 0, total: 0 };
      }
      gastosPublicPorCategoria[categoria].sinFactura += monto;
      gastosPublicPorCategoria[categoria].total += monto;
    });

    const categoriasGlobalesOrdenadas = Object.entries(gastosPublicPorCategoria).sort(
      (a, b) => b[1].total - a[1].total
    );

    const presupuestoItems = [
      {
        label: "Subtotal Presupuesto",
        value: formatCurrency(convertFromUSD(subtotalConIVA_USD), mainCurrency),
        equivalentValue: generarConversiones(subtotalConIVA_USD),
        highlight: true,
      },
      {
        label: "Subtotal Gastos Reembolsables",
        value: formatCurrency(convertFromUSD(subtotalSinIVA_USD), mainCurrency),
        equivalentValue: generarConversiones(subtotalSinIVA_USD),
      },
      {
        label: "Total Presupuesto",
        value: formatCurrency(convertFromUSD(totalPresupuesto_USD), mainCurrency),
        equivalentValue: generarConversiones(totalPresupuesto_USD),
      },
      {
        label: "Total Ejecutado",
        value: formatCurrency(convertFromUSD(totalEjecutado_USD), mainCurrency),
        equivalentValue: generarConversiones(totalEjecutado_USD),
        color: "#1e40af",
      },
      {
        label: "Total Gastos en Nómina",
        value: formatCurrency(convertFromUSD(totalPagosNominaGlobal_USD), mainCurrency),
        equivalentValue: generarConversiones(totalPagosNominaGlobal_USD),
        color: "#dc2626",
      },
      {
        label: "Total Gastos Operativos y Administrativos",
        value: formatCurrency(
          convertFromUSD(totalGastosOperativosYAdministrativos_USD),
          mainCurrency
        ),
        equivalentValue: generarConversiones(totalGastosOperativosYAdministrativos_USD),
        color: "#dc2626",
      },
      {
        label: "Total Gastos",
        value: formatCurrency(convertFromUSD(totalGastosTodasValuaciones_USD), mainCurrency),
        equivalentValue: generarConversiones(totalGastosTodasValuaciones_USD),
        color: "#dc2626",
      },
    ];

    return {
      totalPresupuesto_USD,
      totalEjecutado_USD,
      porcentajeTotalEjecutado,
      presupuestoItems,
      totalGastosTodasValuaciones_USD,
      totalUtilidadProyectadaGlobal_USD,
      totalComisionesYDeduccionesGlobal_USD,
      budgetChartData,
      donutBase_USD,
      subtotalConIVA_USD,
      totalGastosOperativosYAdministrativos_USD,
      totalPagosNominaGlobal_USD,
      categoriasGlobalesOrdenadas,
      gastosPublicPorCategoria,
      valuationsByYearCount,
      valuationsComparisonData,
    };
  }, [
    budget,
    valuations,
    mainCurrency,
    formatCurrency,
    customRates,
    facturas,
    comprasSinFactura,
    allPagos,
    allPagosContratistas,
  ]);

  const isLoading = budgetLoading || valuationsLoading || loadingAllPagos;

  if (isLoading) {
    return (
      <div className="resumen-main-modern">
        <div className="loading-skeleton">
          {[...Array(2)].map((_, i) => (
            <div key={i} className="skeleton-card">
              <div className="skeleton-line" style={{ width: "40%" }}></div>
              <div className="skeleton-line"></div>
              <div className="skeleton-line"></div>
              <div className="skeleton-line" style={{ width: "60%" }}></div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="resumen-main-modern">
      <ModuleDescription
        title="Resumen Ejecutivo del Proyecto"
        description={`Control financiero global, avance contractual y balance de valuaciones - ${
          selectedProject?.name || ""
        }`}
      />

      {/* Tarjeta de Identidad del Proyecto (Estilo Valuaciones) */}
      <div className="resumen-identity-card">
        <div className="identity-content">
          <div className="identity-header-tags">
            <span className="tag-badge primary">RESUMEN EJECUTIVO</span>
            <span className="tag-badge currency">
              Moneda: <strong>{mainCurrency}</strong>
            </span>
            <span className="tag-badge status status-success">
              {totalSlides} Valuación(es)
            </span>
          </div>
          <h3 className="identity-number">
            {selectedProject?.name || "Proyecto Activo"}
          </h3>
          <p className="identity-name">
            {budget?.contratoNumero
              ? `Contrato N° ${budget.contratoNumero} • ${budget.nombreContrato || ""}`
              : "Consolidado presupuestario, gastos operativos y proyección financiera"}
          </p>
        </div>

        <div className="identity-progress-pill">
          <span className="progress-pill-label">Avance Contractual</span>
          <span className="progress-pill-value">
            {porcentajeTotalEjecutado.toFixed(1)}%
          </span>
          <div className="identity-mini-bar">
            <div
              className="identity-mini-fill"
              style={{ width: `${Math.min(porcentajeTotalEjecutado, 100)}%` }}
            />
          </div>
        </div>
      </div>

      {/* KPIs Ejecutivos Globales */}
      <div className="resumen-kpi-grid">
        <div className="resumen-kpi-card">
          <div className="kpi-icon primary">
            <SackDollarIcon width={22} height={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Total Presupuestado</span>
            <span className="kpi-value">
              {formatCurrency(convertFromUSD(totalPresupuesto_USD), mainCurrency)}
            </span>
          </div>
        </div>

        <div className="resumen-kpi-card">
          <div className="kpi-icon info">
            <IconTrendingUp />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Total Valuado</span>
            <span className="kpi-value">
              {formatCurrency(convertFromUSD(totalEjecutado_USD), mainCurrency)}
            </span>
          </div>
        </div>

        <div className="resumen-kpi-card">
          <div className="kpi-icon danger">
            <CartShoppingIcon width={22} height={22} />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Gastos Totales</span>
            <span className="kpi-value kpi-text-danger">
              {formatCurrency(convertFromUSD(totalGastosTodasValuaciones_USD), mainCurrency)}
            </span>
          </div>
        </div>

        <div className="resumen-kpi-card">
          <div className="kpi-icon success">
            <IconExpenses />
          </div>
          <div className="kpi-content">
            <span className="kpi-label">Utilidad Proyectada</span>
            <span
              className={`kpi-value ${
                totalUtilidadProyectadaGlobal_USD >= 0
                  ? "kpi-text-success"
                  : "kpi-text-danger"
              }`}
            >
              {formatCurrency(
                convertFromUSD(totalUtilidadProyectadaGlobal_USD),
                mainCurrency
              )}
            </span>
          </div>
        </div>
      </div>

      {/* Barra de Navegación Fija Inferior (Estilo Planificación / Ejecución) */}
      <div className="resumen-tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === "general" ? "active" : ""}`}
          onClick={() => {
            setIsValSelectorOpen(false);
            setActiveTab("general");
          }}
        >
          <div className="tab-icon-wrap">
            <IconOverview />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Visión General</span>
            <span className="tab-label-mobile">General</span>
          </span>
        </button>

        {/* Selector de Valuaciones con menú desplegable hacia arriba */}
        <div className="tab-val-selector-group" ref={valSelectorRef}>
          <button
            type="button"
            className={`tab-btn tab-btn-val-selector ${
              activeTab === "valuaciones" ? "active" : ""
            } ${isValSelectorOpen ? "open" : ""}`}
            onClick={() => {
              if (activeTab !== "valuaciones") {
                setActiveTab("valuaciones");
                if (totalSlides > 1) setIsValSelectorOpen(true);
              } else if (totalSlides > 0) {
                setIsValSelectorOpen((prev) => !prev);
              }
            }}
          >
            <div className="tab-icon-wrap">
              <IconValuations />
              {totalSlides > 0 && (
                <span className="tab-count-badge">{totalSlides}</span>
              )}
            </div>
            <span className="tab-label">
              <span className="tab-label-desktop">
                {activeTab === "valuaciones" && valuations?.[currentSlide]
                  ? valuations[currentSlide].numero || `Valuación ${currentSlide + 1}`
                  : "Detalle por Valuación"}
                {totalSlides > 0 && <IconChevronUp rotated={isValSelectorOpen} />}
              </span>
              <span className="tab-label-mobile">
                {activeTab === "valuaciones" && valuations?.[currentSlide]
                  ? `Val. ${currentSlide + 1}`
                  : "Valuaciones"}
                {totalSlides > 0 && <IconChevronUp rotated={isValSelectorOpen} />}
              </span>
            </span>
          </button>

          {/* Menú flotante hacia arriba en Desktop */}
          {isValSelectorOpen && totalSlides > 0 && (
            <div className="desktop-inline-vals-strip">
              <button
                type="button"
                className="desktop-inline-nav-arrow"
                onClick={prevSlide}
                disabled={currentSlide === 0}
                title="Valuación anterior"
              >
                <IconChevronLeft />
              </button>

              <div className="desktop-inline-vals-list">
                {valuations.map((val, idx) => (
                  <button
                    key={val.id}
                    type="button"
                    className={`desktop-inline-val-pill ${
                      idx === currentSlide ? "active" : ""
                    }`}
                    onClick={() => {
                      goToSlide(idx);
                      setActiveTab("valuaciones");
                      setIsValSelectorOpen(false);
                    }}
                  >
                    <span className="inline-val-num">
                      {val.numero || `Val. ${idx + 1}`}
                    </span>
                  </button>
                ))}
              </div>

              <button
                type="button"
                className="desktop-inline-nav-arrow"
                onClick={nextSlide}
                disabled={currentSlide === totalSlides - 1}
                title="Siguiente valuación"
              >
                <IconChevronRight />
              </button>
            </div>
          )}

          {/* Cajón desplegable hacia arriba en Móvil */}
          {isValSelectorOpen && totalSlides > 0 && (
            <>
              <div
                className="resumen-drawer-backdrop"
                onClick={() => setIsValSelectorOpen(false)}
              />
              <div className="resumen-val-selector-drawer">
                <div className="val-drawer-header">
                  <span>Seleccionar Valuación ({totalSlides})</span>
                  <button
                    type="button"
                    className="val-drawer-close"
                    onClick={() => setIsValSelectorOpen(false)}
                  >
                    ✕
                  </button>
                </div>
                <div className="val-drawer-list">
                  {valuations.map((val, idx) => {
                    const isSelected = idx === currentSlide;
                    const subtotal = val.totales?.subtotal || 0;
                    const curr = val.totales?.currency || mainCurrency;
                    return (
                      <button
                        key={val.id}
                        type="button"
                        className={`val-drawer-item ${isSelected ? "active" : ""}`}
                        onClick={() => {
                          goToSlide(idx);
                          setActiveTab("valuaciones");
                          setIsValSelectorOpen(false);
                        }}
                      >
                        <div className="val-drawer-item-left">
                          <span className="val-drawer-item-title">
                            {val.numero || `Valuación ${idx + 1}`}
                          </span>
                          {val.periodoInicio && val.periodoFin && (
                            <span className="val-drawer-item-dates">
                              {new Date(val.periodoInicio).toLocaleDateString()} -{" "}
                              {new Date(val.periodoFin).toLocaleDateString()}
                            </span>
                          )}
                        </div>
                        <span className="val-drawer-item-amount">
                          {formatCurrency(subtotal, curr)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>

        <button
          type="button"
          className={`tab-btn ${activeTab === "gastos" ? "active" : ""}`}
          onClick={() => {
            setIsValSelectorOpen(false);
            setActiveTab("gastos");
          }}
        >
          <div className="tab-icon-wrap">
            <IconExpenses />
          </div>
          <span className="tab-label">
            <span className="tab-label-desktop">Desglose de Gastos</span>
            <span className="tab-label-mobile">Gastos</span>
          </span>
        </button>
      </div>

      {/* Contenido de Pestañas */}
      <div className="resumen-tab-content">
        {activeTab === "general" && (
          <div className="resumen-general-grid">
            <div className="resumen-panel-card">
              <ResumeCard
                title="Resumen de Presupuesto"
                items={presupuestoItems.map((item) => {
                  if (item.label === "Total Gastos en Nómina") {
                    return {
                      ...item,
                      onClick: () => setShowNominaGlobalModal(true),
                      clickable: true,
                      subtitle: "Ver detalles de pagos globales",
                    };
                  }
                  if (item.label === "Total Gastos Operativos y Administrativos") {
                    return {
                      ...item,
                      onClick: () => setShowGastosGlobalesModal(true),
                      clickable: true,
                      subtitle: "Ver detalles por categorías globales",
                    };
                  }
                  return item;
                })}
                icon={<SackDollarIcon />}
                chartData={budgetChartData.map((d) => ({
                  ...d,
                  formattedValue:
                    donutBase_USD > 0
                      ? `${((d.value / donutBase_USD) * 100).toFixed(1)}%`
                      : "0.0%",
                }))}
                chartConfig={{ centerLabel: `${porcentajeTotalEjecutado.toFixed(0)}%` }}
                chartType="donut"
              />
            </div>

            {/* Gráfica Comparativa de Valuaciones */}
            <div className="resumen-chart-panel">
              <div className="chart-panel-header">
                <div>
                  <h4>Comparativa por Valuación (USD)</h4>
                  <p>Subtotal valuado vs. ingreso neto disponible y deducciones</p>
                </div>
              </div>

              {valuationsComparisonData.length > 0 ? (
                <div className="chart-panel-body">
                  <ResponsiveContainer width="100%" height={290}>
                    <BarChart
                      data={valuationsComparisonData}
                      margin={{ top: 10, right: 16, left: 0, bottom: 5 }}
                    >
                      <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                      <XAxis dataKey="name" tick={{ fontSize: 12, fill: "#475569" }} />
                      <YAxis
                        tick={{ fontSize: 11, fill: "#64748b" }}
                        tickFormatter={(val) => `$${(val / 1000).toFixed(0)}k`}
                      />
                      <Tooltip
                        formatter={(value) => formatCurrency(value, "USD")}
                        contentStyle={{
                          borderRadius: "10px",
                          border: "1px solid #e2e8f0",
                          boxShadow: "0 4px 12px rgba(0,0,0,0.08)",
                        }}
                      />
                      <Legend wrapperStyle={{ fontSize: "12px" }} />
                      <Bar dataKey="Valuado" fill="#1e40af" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Neto Banco" fill="#10b981" radius={[6, 6, 0, 0]} />
                      <Bar dataKey="Deducciones" fill="#f59e0b" radius={[6, 6, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="empty-state">
                  <div className="empty-icon">📊</div>
                  <p>No hay valuaciones registradas para comparar</p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === "valuaciones" && (
          <section className="valuaciones-resumen-container">
            <div className="section-header-modern">
              <div>
                <h3>Detalle por Valuación</h3>
                <p>Selecciona una valuación para inspeccionar sus ingresos, gastos y margen</p>
              </div>
              <span className="valuacion-badge">{totalSlides}</span>
            </div>

            {totalSlides > 0 ? (
              <>
                {/* Píldoras de salto rápido entre valuaciones */}
                {totalSlides > 1 && (
                  <div className="val-quick-pills">
                    {valuations.map((val, idx) => (
                      <button
                        key={val.id}
                        type="button"
                        className={`val-quick-pill ${idx === currentSlide ? "active" : ""}`}
                        onClick={() => goToSlide(idx)}
                      >
                        {val.numero || `Valuación ${idx + 1}`}
                      </button>
                    ))}
                  </div>
                )}

                <div className="valuaciones-carousel-container">
                  <div className="valuaciones-carousel-viewport">
                    <div className="valuaciones-carousel-grid" ref={carouselRef}>
                      {valuations.map((valuacion, index) => {
                        const cumulativeValuationUSD = valuations
                          .slice(0, index + 1)
                          .reduce((sum, v) => {
                            const valSum =
                              v.partidas?.reduce((acc, p) => {
                                if (p.aplicaIVA) {
                                  return (
                                    acc +
                                    safeConvertToUSD(
                                      p.montoTotal || 0,
                                      p.moneda || v.totales?.currency || mainCurrency
                                    )
                                  );
                                }
                                return acc;
                              }, 0) || 0;
                            return sum + valSum;
                          }, 0);

                        const yr = valuacion.periodoInicio
                          ? new Date(valuacion.periodoInicio).getFullYear()
                          : null;
                        const countInYear = yr ? valuationsByYearCount[yr] || 1 : 1;

                        return (
                          <div key={valuacion.id} className="valuacion-card-carousel">
                            <ValuacionResumenCard
                              valuacion={valuacion}
                              valuationIndex={index + 1}
                              valuationsInYearCount={countInYear}
                              mainCurrency={mainCurrency}
                              budgetTotalUSD={totalPresupuesto_USD}
                              cumulativeProgressUSD={cumulativeValuationUSD}
                              allPagos={allPagos}
                              allPagosContratistas={allPagosContratistas}
                            />
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  {totalSlides > 1 && (
                    <div className="carousel-controls">
                      <button
                        className="carousel-btn"
                        onClick={prevSlide}
                        disabled={currentSlide === 0}
                        aria-label="Valuación anterior"
                      >
                        <svg fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M12.707 5.293a1 1 0 010 1.414L9.414 10l3.293 3.293a1 1 0 01-1.414 1.414l-4-4a1 1 0 010-1.414l4-4a1 1 0 011.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>

                      <div className="carousel-indicators">
                        {Array.from({ length: totalSlides }).map((_, index) => (
                          <button
                            key={index}
                            className={`carousel-indicator ${
                              index === currentSlide ? "active" : ""
                            }`}
                            onClick={() => goToSlide(index)}
                            aria-label={`Ir a valuación ${index + 1}`}
                          />
                        ))}
                      </div>

                      <button
                        className="carousel-btn"
                        onClick={nextSlide}
                        disabled={currentSlide === totalSlides - 1}
                        aria-label="Siguiente valuación"
                      >
                        <svg fill="currentColor" viewBox="0 0 20 20">
                          <path
                            fillRule="evenodd"
                            d="M7.293 14.707a1 1 0 010-1.414L10.586 10 7.293 6.707a1 1 0 011.414-1.414l4 4a1 1 0 010 1.414l-4 4a1 1 0 01-1.414 0z"
                            clipRule="evenodd"
                          />
                        </svg>
                      </button>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <div className="empty-state">
                <div className="empty-icon">📋</div>
                <p>No hay valuaciones para mostrar</p>
                <small>
                  Las valuaciones de este proyecto aparecerán aquí una vez creadas.
                </small>
              </div>
            )}
          </section>
        )}

        {activeTab === "gastos" && (
          <section className="resumen-gastos-tab">
            <div className="section-header-modern">
              <div>
                <h3>Desglose Global de Gastos</h3>
                <p>Consolidado histórico de compras, categorías y nómina del proyecto</p>
              </div>
            </div>

            <div className="gastos-summary-cards">
              <div
                className="gastos-action-card"
                onClick={() => setShowGastosGlobalesModal(true)}
              >
                <div className="gastos-card-icon orange">
                  <CartShoppingIcon width={26} height={26} />
                </div>
                <div className="gastos-card-info">
                  <span className="gastos-card-label">
                    Compras Operativas y Administrativas
                  </span>
                  <span className="gastos-card-value">
                    {formatCurrency(totalGastosOperativosYAdministrativos_USD, "USD")}
                  </span>
                  <span className="gastos-card-hint">
                    Ver detalle por {categoriasGlobalesOrdenadas.length} categoría(s) →
                  </span>
                </div>
              </div>

              <div
                className="gastos-action-card"
                onClick={() => setShowNominaGlobalModal(true)}
              >
                <div className="gastos-card-icon blue">
                  <MultiUsersIcon width={26} height={26} />
                </div>
                <div className="gastos-card-info">
                  <span className="gastos-card-label">Nómina y Contrataciones</span>
                  <span className="gastos-card-value">
                    {formatCurrency(totalPagosNominaGlobal_USD, "USD")}
                  </span>
                  <span className="gastos-card-hint">
                    Ver detalle de {allPagos.length + allPagosContratistas.length} lote(s) de pago →
                  </span>
                </div>
              </div>
            </div>

            {categoriasGlobalesOrdenadas.length > 0 && (
              <div className="gastos-categories-list">
                <h4>Top Categorías de Gasto (USD)</h4>
                <div className="categories-bars">
                  {categoriasGlobalesOrdenadas.slice(0, 6).map(([cat, datos]) => {
                    const pct =
                      totalGastosOperativosYAdministrativos_USD > 0
                        ? (datos.total / totalGastosOperativosYAdministrativos_USD) * 100
                        : 0;
                    return (
                      <div key={cat} className="category-bar-row">
                        <div className="category-bar-meta">
                          <span className="category-name">{cat}</span>
                          <span className="category-amount">
                            {formatCurrency(datos.total, "USD")} ({pct.toFixed(1)}%)
                          </span>
                        </div>
                        <div className="category-progress-track">
                          <div
                            className="category-progress-fill"
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}
          </section>
        )}
      </div>

      {/* Global Modals */}
      <ValuacionCategoriasModal
        showModal={showGastosGlobalesModal}
        onClose={() => setShowGastosGlobalesModal(false)}
        categoriasOrdenadas={categoriasGlobalesOrdenadas}
        gastosPorCategoria={gastosPublicPorCategoria}
        facturasValuacion={facturas || []}
        comprasSinFacturaValuacion={comprasSinFactura || []}
        subtotalValuacionUSD={subtotalConIVA_USD}
        totalGastosComprasUSD={totalGastosOperativosYAdministrativos_USD}
        formatCurrency={formatCurrency}
      />

      <ValuacionPayrollModal
        showModal={showNominaGlobalModal}
        onClose={() => setShowNominaGlobalModal(false)}
        pagosPeriodo={allPagos || []}
        pagosContratistasPeriodo={allPagosContratistas || []}
        totalLaboralUSD={totalPagosNominaGlobal_USD}
        formatCurrency={formatCurrency}
      />
    </div>
  );
};

export default ResumenMain;
