import React, { useRef, useState, useEffect } from "react";

const ComprobanteUploader = ({
  existingUrl = "",
  existingName = "",
  selectedFile = null,
  onFileSelect,
  onRemove,
  label = "Comprobante / Foto de Factura o Recibo",
}) => {
  const inputRef = useRef(null);
  const [previewUrl, setPreviewUrl] = useState("");

  useEffect(() => {
    if (selectedFile) {
      if (selectedFile.type?.startsWith("image/")) {
        const objUrl = URL.createObjectURL(selectedFile);
        setPreviewUrl(objUrl);
        return () => URL.revokeObjectURL(objUrl);
      }
      setPreviewUrl("");
    } else {
      setPreviewUrl(existingUrl || "");
    }
  }, [selectedFile, existingUrl]);

  const activeName = selectedFile?.name || existingName || "Comprobante adjunto";
  const hasAttachment = Boolean(selectedFile || existingUrl);
  const isImage = selectedFile
    ? selectedFile.type?.startsWith("image/")
    : Boolean(
        existingUrl &&
          (existingUrl.startsWith("data:image/") ||
            /\.(jpg|jpeg|png|webp|gif)(\?.*)?$/i.test(existingUrl))
      );

  const handleChange = (e) => {
    const file = e.target.files?.[0];
    if (file && onFileSelect) {
      onFileSelect(file);
    }
    e.target.value = "";
  };

  return (
    <div className="comprobante-uploader-box">
      <div className="comprobante-uploader-header">
        <label className="comprobante-label">{label}</label>
        <span className="comprobante-hint">JPG, PNG, WEBP o PDF (máx. 10 MB)</span>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        onChange={handleChange}
        style={{ display: "none" }}
      />

      {!hasAttachment ? (
        <button
          type="button"
          className="comprobante-dropzone"
          onClick={() => inputRef.current?.click()}
        >
          <svg
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
            <polyline points="17 8 12 3 7 8" />
            <line x1="12" y1="3" x2="12" y2="15" />
          </svg>
          <span>Adjuntar foto o PDF del comprobante</span>
          <small>Toca para tomar foto o seleccionar archivo</small>
        </button>
      ) : (
        <div className="comprobante-preview-card">
          <div className="comprobante-preview-thumb">
            {isImage && previewUrl ? (
              <img src={previewUrl} alt={activeName} />
            ) : (
              <div className="comprobante-pdf-badge">PDF</div>
            )}
          </div>

          <div className="comprobante-preview-meta">
            <span className="comprobante-filename" title={activeName}>
              {activeName}
            </span>
            <span className="comprobante-status-tag">
              {selectedFile ? "Listo para subir al guardar" : "Guardado"}
            </span>
          </div>

          <div className="comprobante-preview-actions">
            {existingUrl && !selectedFile && (
              <a
                href={existingUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="comprobante-btn view"
              >
                Ver
              </a>
            )}
            <button
              type="button"
              className="comprobante-btn change"
              onClick={() => inputRef.current?.click()}
            >
              Cambiar
            </button>
            <button
              type="button"
              className="comprobante-btn remove"
              onClick={onRemove}
            >
              Quitar
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default ComprobanteUploader;
