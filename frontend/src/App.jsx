import { useEffect, useState } from "react";
import "./App.css";
import {
  getHealth,
  getStorageStatus,
  getBuckets,
  createBucket,
  getObjects,
  uploadObject,
  downloadObject,
  deleteObject,
} from "./services/api";

const services = [
  { name: "API Backend", detail: "Node.js + Express", icon: "↔", status: "Running" },
  { name: "Database", detail: "PostgreSQL", icon: "▤", status: "Configured" },
  { name: "Object Storage", detail: "MinIO AIStor", icon: "▣", status: "Configured" },
  { name: "Container Engine", detail: "Docker", icon: "⬡", status: "Running" },
];

export default function App() {
  const [active, setActive] = useState("Overview");

  const [buckets, setBuckets] = useState([]);
  const [bucketName, setBucketName] = useState("");
  const [bucketLoading, setBucketLoading] = useState(false);
  const [bucketMessage, setBucketMessage] = useState("");

  const [selectedBucket, setSelectedBucket] = useState("");
  const [objects, setObjects] = useState([]);
  const [objectsLoading, setObjectsLoading] = useState(false);
  const [objectsError, setObjectsError] = useState("");

  const [apiResult, setApiResult] = useState({
    loading: true,
    health: null,
    storage: null,
    buckets: null,
    error: null,
  });

  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [uploadMessage, setUploadMessage] = useState("");

  const [healthStatus, setHealthStatus] = useState("Checking...");
  const [storageStatus, setStorageStatus] = useState("Checking...");
  const [lastChecked, setLastChecked] = useState(null);
  const [healthError, setHealthError] = useState("");
  const [checkingHealth, setCheckingHealth] = useState(false);


  useEffect(() => {
    let cancelled = false;

    async function loadCloudXData() {
      setApiResult((previous) => ({
        ...previous,
        loading: true,
        error: null,
      }));

      const results = await Promise.allSettled([
        getHealth(),
        getStorageStatus(),
        getBuckets(),
      ]);

      if (cancelled) return;

      const health =
        results[0].status === "fulfilled"
          ? results[0].value
          : null;

      const storage =
        results[1].status === "fulfilled"
          ? results[1].value
          : null;

      const buckets =
        results[2].status === "fulfilled"
          ? results[2].value
          : null;

      const failedRequests = results.filter(
        (result) => result.status === "rejected"
      );

      setApiResult({
        loading: false,
        health,
        storage,
        buckets,
        error: failedRequests.length
          ? `${failedRequests.length} API request(s) failed.`
          : null,
      });
    }

    loadCloudXData().catch((error) => {
      if (cancelled) return;

      setApiResult({
        loading: false,
        health: null,
        storage: null,
        buckets: null,
        error: error.message || "Failed to load CloudX data.",
      });
    });

    return () => {
      cancelled = true;
    };
  }, []);


  async function loadBuckets() {
    setBucketLoading(true);
    setBucketMessage("");

    try {
      const data = await getBuckets();

      // Supports either { buckets: [...] } or a direct array response.
      const list = Array.isArray(data) ? data : data.buckets;

      if (!Array.isArray(list)) {
        throw new Error("Unexpected bucket API response format");
      }

      setBuckets(list);
    } catch (error) {
      setBucketMessage(error.message);
    } finally {
      setBucketLoading(false);
    }
  }

  async function handleCreateBucket(event) {
    event.preventDefault();

    const name = bucketName.trim();

    if (!name) {
      setBucketMessage("Enter a bucket name.");
      return;
    }

    setBucketLoading(true);
    setBucketMessage("");

    try {
      await createBucket(name);
      setBucketName("");
      setBucketMessage(`Bucket "${name}" created successfully.`);
      await loadBuckets();
    } catch (error) {
      setBucketMessage(error.message);
    } finally {
      setBucketLoading(false);
    }
  }

  async function loadObjects(bucket) {
    if (!bucket) return;

    setObjectsLoading(true);
    setObjectsError("");
    setSelectedBucket(bucket);

    try {
      const data = await getObjects(bucket);

      if (data.status !== "success" || !Array.isArray(data.objects)) {
        throw new Error("Unexpected object-list response");
      }

      setObjects(data.objects);
    } catch (error) {
      setObjects([]);
      setObjectsError(error.message);
    } finally {
      setObjectsLoading(false);
    }
  }

  async function handleUpload(event) {
    event.preventDefault();

    if (!selectedBucket) {
      setUploadMessage("Please select a bucket first.");
      return;
    }

    if (!selectedFile) {
      setUploadMessage("Please choose a file to upload.");
      return;
    }

    setUploading(true);
    setUploadMessage("");

    try {
      const uploadedName = selectedFile.name;

      await uploadObject(selectedBucket, selectedFile);

      setSelectedFile(null);
      setUploadMessage(`Uploaded "${uploadedName}" successfully.`);

      // Refresh the object list after uploading.
      await loadObjects(selectedBucket);
    } catch (error) {
      setUploadMessage(`Upload failed: ${error.message}`);
    } finally {
      setUploading(false);
    }
  }

  async function handleDeleteObject(objectName) {
    if (!window.confirm(`Delete "${objectName}" permanently?`)) {
      return;
    }

    setObjectsError("");

    try {
      await deleteObject(selectedBucket, objectName);
      await loadObjects(selectedBucket);
    } catch (error) {
      setObjectsError(`Delete failed: ${error.message}`);
    }
  }

  async function handleDownloadObject(objectName) {
    setObjectsError("");

    try {
      await downloadObject(selectedBucket, objectName);
    } catch (error) {
      setObjectsError(`Download failed: ${error.message}`);
    }
  }

  async function refreshHealth() {
    setCheckingHealth(true);
    setHealthError("");

    try {
      const [health, storage] = await Promise.all([
        getHealth(),
        getStorageStatus(),
      ]);

      setHealthStatus(
        health.status === "UP" ? "Healthy" : "Unavailable"
      );

      setStorageStatus(
        storage.status === "connected" ? "Connected" : "Unavailable"
      );

      setLastChecked(new Date().toLocaleTimeString());
    } catch (error) {
      setHealthStatus("Unavailable");
      setStorageStatus("Unavailable");
      setHealthError(error.message);
    } finally {
      setCheckingHealth(false);
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-icon">C</div>
          <div>
            <h2>CloudX</h2>
            <span>SELF-HOSTED CLOUD</span>
          </div>
        </div>

        <p className="nav-label">WORKSPACE</p>

        {[
          ["Overview", "▦"],
          ["Object Storage", "▣"],
          ["Compute", "⬡"],
          ["Databases", "▤"],
          ["Networking", "⌘"],
        ].map(([name, icon]) => (
          <button
            key={name}
            className={`nav-item ${active === name ? "selected" : ""}`}
            onClick={() => setActive(name)}
          >
            <span>{icon}</span>
            {name}
          </button>
        ))}

        <div className="sidebar-bottom">
          <div className="avatar">CX</div>
          <div>
            <strong>CloudX Admin</strong>
            <span>Development environment</span>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div>
            <span className="breadcrumb">CloudX / Workspace</span>
            <h1>{active}</h1>
          </div>
          <div className="environment">
            <span className="green-dot" />
            Development
          </div>
        </header>

        <section className="welcome">
          <div>
            <span className="eyebrow">YOUR INFRASTRUCTURE, YOUR CONTROL</span>
            <h2>Welcome to CloudX</h2>
            <p>
              Manage your self-hosted cloud infrastructure from one place.
            </p>
          </div>
          <div className="welcome-art">☁</div>
        </section>

        <section className="panel" style={{ marginBottom: 24 }}>
          <h2>Live API Connection</h2>

          {apiResult.loading && <p>Connecting to CloudX API...</p>}

          {!apiResult.loading && (
            <>
              <p>
                Health: {apiResult.health
                  ? "Response received"
                  : "Unavailable"}
              </p>

              <p>
                Storage: {apiResult.storage
                  ? "Response received"
                  : "Unavailable"}
              </p>

              <p>
                Buckets: {apiResult.buckets
                  ? "Response received"
                  : "Unavailable"}
              </p>

              {apiResult.error && (
                <p role="alert">{apiResult.error}</p>
              )}
            </>
          )}
        </section>

        <section className="panel">
          <h2>Live Infrastructure Health</h2>

          <p>Backend API: <strong>{healthStatus}</strong></p>
          <p>Object Storage: <strong>{storageStatus}</strong></p>

          {lastChecked && <p>Last checked: {lastChecked}</p>}

          {healthError && <p role="alert">{healthError}</p>}

          <button
            type="button"
            className="primary-button"
            onClick={refreshHealth}
            disabled={checkingHealth}
          >
            {checkingHealth ? "Checking..." : "Refresh status"}
          </button>
        </section>

        <div className="section-heading">
          <div>
            <h2>Infrastructure overview</h2>
            <p>Core services in your CloudX environment</p>
          </div>
          <span className="tag">SINGLE NODE</span>
        </div>

        <section className="service-grid">
          {services.map((service) => (
            <article className="service-card" key={service.name}>
              <div className="service-top">
                <div className="service-icon">{service.icon}</div>
                <span className="status-pill">
                  <span className="green-dot" />
                  {service.status}
                </span>
              </div>
              <h3>{service.name}</h3>
              <p>{service.detail}</p>
              <div className="card-footer">
                <span>Cloud service</span>
                <span>→</span>
              </div>
            </article>
          ))}
        </section>

        <section className="bottom-grid">
          <article className="panel storage-panel">
            <div className="panel-heading">
              <div>
                <h2>Object Storage</h2>
                <p>Manage your MinIO buckets</p>
              </div>
              <span className="large-icon">▣</span>
            </div>

            <form onSubmit={handleCreateBucket} className="bucket-form">
              <input
                type="text"
                value={bucketName}
                onChange={(event) => setBucketName(event.target.value)}
                placeholder="Enter bucket name"
                aria-label="New bucket name"
                required
              />

              <button
                className="primary-button"
                type="submit"
                disabled={bucketLoading}
              >
                {bucketLoading ? "Please wait..." : "Create bucket"}
              </button>
            </form>

            <div className="bucket-heading">
              <strong>Existing buckets</strong>

              <button
                type="button"
                onClick={loadBuckets}
                disabled={bucketLoading}
              >
                Refresh
              </button>
            </div>

            {bucketMessage && <p role="status">{bucketMessage}</p>}

            {bucketLoading && <p>Loading buckets...</p>}

            {!bucketLoading && buckets.length === 0 && (
              <p>No buckets found. Create your first bucket above.</p>
            )}

            {buckets.length > 0 && (
              <ul className="bucket-list">
                {buckets.map((bucket) => {
                  const name = typeof bucket === "string" ? bucket : bucket.name;

                  return (
                    <li key={name}>
                      <span>▣</span>
                      <span>{name}</span>
                    </li>
                  );
                })}
              </ul>
            )}
          </article>

          <article className="panel architecture-panel">
            <h2>How CloudX works</h2>
            <p>Requests flow through the platform control plane.</p>
            <div className="flow-step">01 <span>Nginx Gateway</span></div>
            <div className="flow-line" />
            <div className="flow-step">02 <span>Express API</span></div>
            <div className="flow-line" />
            <div className="flow-step">03 <span>PostgreSQL + MinIO</span></div>
          </article>
        </section>

        <section className="panel">
          <h2>Objects</h2>
          <p>Browse files stored in a MinIO bucket.</p>

          <form onSubmit={handleUpload} className="bucket-form">
            <input
              type="file"
              key={selectedFile ? selectedFile.name : "empty"}
              onChange={(event) =>
                setSelectedFile(event.target.files?.[0] ?? null)
              }
              aria-label="Choose file to upload"
            />

            <button
              type="submit"
              className="primary-button"
              disabled={uploading}
            >
              {uploading ? "Uploading..." : "Upload file"}
            </button>
          </form>

          {uploadMessage && <p role="status">{uploadMessage}</p>}

          <label htmlFor="bucket-select">Select bucket</label>

          <select
            id="bucket-select"
            value={selectedBucket}
            onChange={(event) => {
              const bucketName = event.target.value;
              setSelectedBucket(bucketName);
              setObjects([]);
              setObjectsError("");

              if (bucketName) {
                loadObjects(bucketName);
              }
            }}
          >
            <option value="">Choose a bucket</option>

            {buckets.map((bucket) => {
              const name = typeof bucket === "string" ? bucket : bucket.name;

              return (
                <option key={name} value={name}>
                  {name}
                </option>
              );
            })}
          </select>

          {objectsLoading && <p>Loading objects...</p>}

          {objectsError && (
            <p role="alert">{objectsError}</p>
          )}

          {!objectsLoading &&
            selectedBucket &&
            !objectsError &&
            (objects.length > 0 ? (
              <ul className="bucket-list">
                {objects.map((object) => (
                  <li key={object.name} className="object-row">
                    <div className="object-info">
                      <span>{object.name}</span>
                      <span>{object.size} bytes</span>
                    </div>

                    <div className="object-actions">
                      <button
                        type="button"
                        onClick={() => handleDownloadObject(object.name)}
                      >
                        Download
                      </button>

                      <button
                        type="button"
                        className="delete-button"
                        onClick={() => handleDeleteObject(object.name)}
                      >
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p>No objects in this bucket.</p>
            ))}
        </section>

        <footer>
          <span>CloudX · Self-Hosted Cloud Platform</span>
          <span>Prototype · Development environment</span>
        </footer>
      </main>
    </div>
  );
}