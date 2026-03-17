"use client";

import { useState, useRef } from "react";

export default function Home() {
  const [file, setFile] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | uploading | success | error
  const [progress, setProgress] = useState(0);
  const [dragOver, setDragOver] = useState(false);
  const inputRef = useRef(null);

  const handleFile = (selectedFile) => {
    if (!selectedFile) return;
    setFile(selectedFile);
    setStatus("idle");
    setProgress(0);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const dropped = e.dataTransfer.files[0];
    if (dropped) handleFile(dropped);
  };

  const handleUpload = async () => {
    if (!file) return;

    setStatus("uploading");
    setProgress(0);

    try {
      // Step 1: Get presigned URL
      const res = await fetch("/api/generate-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fileName: file.name, fileType: file.type }),
      });

      if (!res.ok) throw new Error("Failed to get upload URL");
      const { url } = await res.json();

      // Step 2: Upload directly to S3
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.upload.addEventListener("progress", (e) => {
          if (e.lengthComputable) {
            setProgress(Math.round((e.loaded / e.total) * 100));
          }
        });
        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) resolve();
          else reject(new Error("Upload failed"));
        });
        xhr.addEventListener("error", reject);
        xhr.open("PUT", url);
        xhr.setRequestHeader("Content-Type", file.type);
        xhr.send(file);
      });

      setStatus("success");
      setProgress(100);
    } catch (err) {
      console.error(err);
      setStatus("error");
    }
  };

  const reset = () => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    if (inputRef.current) inputRef.current.value = "";
  };

  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div style={styles.page}>
      <div style={styles.card}>
        {/* Header */}
        <div style={styles.header}>
          <div style={styles.iconWrap}>
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
              <polyline points="17 8 12 3 7 8" />
              <line x1="12" y1="3" x2="12" y2="15" />
            </svg>
          </div>
          <h1 style={styles.title}>Upload to S3</h1>
          <p style={styles.subtitle}>Secure direct upload via presigned URL</p>
        </div>

        {/* Drop Zone */}
        <div
          style={{
            ...styles.dropZone,
            ...(dragOver ? styles.dropZoneActive : {}),
            ...(file ? styles.dropZoneHasFile : {}),
          }}
          onDragOver={(e) => { e.preventDefault(); setDragOver(true); }}
          onDragLeave={() => setDragOver(false)}
          onDrop={handleDrop}
          onClick={() => !file && inputRef.current?.click()}
        >
          <input
            ref={inputRef}
            type="file"
            style={{ display: "none" }}
            onChange={(e) => handleFile(e.target.files[0])}
          />

          {!file ? (
            <div style={styles.dropContent}>
              <div style={styles.dropIcon}>
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                  <line x1="12" y1="18" x2="12" y2="12" />
                  <line x1="9" y1="15" x2="15" y2="15" />
                </svg>
              </div>
              <p style={styles.dropText}>
                <span style={styles.dropTextBold}>Click to browse</span> or drag & drop
              </p>
              <p style={styles.dropHint}>Any file type · Max 100 MB</p>
            </div>
          ) : (
            <div style={styles.fileInfo}>
              <div style={styles.fileIcon}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#6366f1" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                  <polyline points="14 2 14 8 20 8" />
                </svg>
              </div>
              <div style={styles.fileMeta}>
                <p style={styles.fileName}>{file.name}</p>
                <p style={styles.fileSize}>{formatSize(file.size)}</p>
              </div>
              {status === "idle" && (
                <button style={styles.removeBtn} onClick={(e) => { e.stopPropagation(); reset(); }}>
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </button>
              )}
            </div>
          )}
        </div>

        {/* Progress Bar */}
        {status === "uploading" && (
          <div style={styles.progressWrap}>
            <div style={styles.progressLabel}>
              <span>Uploading…</span>
              <span>{progress}%</span>
            </div>
            <div style={styles.progressTrack}>
              <div style={{ ...styles.progressFill, width: `${progress}%` }} />
            </div>
          </div>
        )}

        {/* Status Messages */}
        {status === "success" && (
          <div style={{ ...styles.statusBox, ...styles.statusSuccess }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <polyline points="20 6 9 17 4 12" />
            </svg>
            File uploaded successfully to S3
          </div>
        )}

        {status === "error" && (
          <div style={{ ...styles.statusBox, ...styles.statusError }}>
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
            Upload failed. Please try again.
          </div>
        )}

        {/* Action Buttons */}
        <div style={styles.actions}>
          {status === "success" ? (
            <button style={{ ...styles.btn, ...styles.btnSecondary }} onClick={reset}>
              Upload another
            </button>
          ) : (
            <>
              <button
                style={{
                  ...styles.btn,
                  ...styles.btnPrimary,
                  ...(!file || status === "uploading" ? styles.btnDisabled : {}),
                }}
                onClick={handleUpload}
                disabled={!file || status === "uploading"}
              >
                {status === "uploading" ? "Uploading…" : "Upload File"}
              </button>
              {file && status === "idle" && (
                <button style={{ ...styles.btn, ...styles.btnGhost }} onClick={reset}>
                  Clear
                </button>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const styles = {
  page: {
    minHeight: "100vh",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    background: "linear-gradient(135deg, #f8fafc 0%, #f1f5f9 100%)",
    padding: "24px",
    fontFamily: "var(--font-geist-sans), system-ui, -apple-system, sans-serif",
  },
  card: {
    width: "100%",
    maxWidth: "440px",
    background: "#ffffff",
    borderRadius: "20px",
    padding: "36px",
    boxShadow: "0 1px 3px rgba(0,0,0,0.05), 0 8px 32px rgba(0,0,0,0.08)",
    display: "flex",
    flexDirection: "column",
    gap: "24px",
  },
  header: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "8px",
    textAlign: "center",
  },
  iconWrap: {
    width: "48px",
    height: "48px",
    borderRadius: "14px",
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    color: "#fff",
    marginBottom: "4px",
  },
  title: {
    fontSize: "22px",
    fontWeight: "700",
    color: "#0f172a",
    margin: 0,
    letterSpacing: "-0.3px",
  },
  subtitle: {
    fontSize: "13px",
    color: "#94a3b8",
    margin: 0,
  },
  dropZone: {
    border: "1.5px dashed #e2e8f0",
    borderRadius: "14px",
    padding: "32px 20px",
    cursor: "pointer",
    transition: "all 0.2s ease",
    background: "#fafafa",
  },
  dropZoneActive: {
    borderColor: "#6366f1",
    background: "#f5f3ff",
  },
  dropZoneHasFile: {
    background: "#fafafa",
    cursor: "default",
    padding: "18px 20px",
  },
  dropContent: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "10px",
  },
  dropIcon: {
    marginBottom: "4px",
  },
  dropText: {
    fontSize: "14px",
    color: "#64748b",
    margin: 0,
  },
  dropTextBold: {
    color: "#6366f1",
    fontWeight: "600",
  },
  dropHint: {
    fontSize: "12px",
    color: "#94a3b8",
    margin: 0,
  },
  fileInfo: {
    display: "flex",
    alignItems: "center",
    gap: "12px",
  },
  fileIcon: {
    flexShrink: 0,
    width: "38px",
    height: "38px",
    borderRadius: "10px",
    background: "#ede9fe",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  fileMeta: {
    flex: 1,
    minWidth: 0,
  },
  fileName: {
    fontSize: "14px",
    fontWeight: "600",
    color: "#1e293b",
    margin: 0,
    overflow: "hidden",
    textOverflow: "ellipsis",
    whiteSpace: "nowrap",
  },
  fileSize: {
    fontSize: "12px",
    color: "#94a3b8",
    margin: "2px 0 0",
  },
  removeBtn: {
    flexShrink: 0,
    background: "none",
    border: "none",
    cursor: "pointer",
    color: "#94a3b8",
    padding: "4px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    borderRadius: "6px",
    transition: "color 0.15s",
  },
  progressWrap: {
    display: "flex",
    flexDirection: "column",
    gap: "8px",
  },
  progressLabel: {
    display: "flex",
    justifyContent: "space-between",
    fontSize: "12px",
    color: "#64748b",
    fontWeight: "500",
  },
  progressTrack: {
    height: "6px",
    borderRadius: "999px",
    background: "#e2e8f0",
    overflow: "hidden",
  },
  progressFill: {
    height: "100%",
    borderRadius: "999px",
    background: "linear-gradient(90deg, #6366f1, #8b5cf6)",
    transition: "width 0.3s ease",
  },
  statusBox: {
    display: "flex",
    alignItems: "center",
    gap: "8px",
    padding: "12px 16px",
    borderRadius: "10px",
    fontSize: "13px",
    fontWeight: "500",
  },
  statusSuccess: {
    background: "#f0fdf4",
    color: "#16a34a",
  },
  statusError: {
    background: "#fef2f2",
    color: "#dc2626",
  },
  actions: {
    display: "flex",
    gap: "10px",
  },
  btn: {
    flex: 1,
    padding: "12px 20px",
    borderRadius: "12px",
    fontSize: "14px",
    fontWeight: "600",
    cursor: "pointer",
    border: "none",
    transition: "all 0.2s ease",
    letterSpacing: "-0.1px",
  },
  btnPrimary: {
    background: "linear-gradient(135deg, #6366f1, #8b5cf6)",
    color: "#ffffff",
    boxShadow: "0 2px 8px rgba(99,102,241,0.3)",
  },
  btnSecondary: {
    background: "#f1f5f9",
    color: "#475569",
  },
  btnGhost: {
    flex: "none",
    background: "transparent",
    color: "#94a3b8",
    border: "1.5px solid #e2e8f0",
  },
  btnDisabled: {
    opacity: 0.5,
    cursor: "not-allowed",
    boxShadow: "none",
  },
};