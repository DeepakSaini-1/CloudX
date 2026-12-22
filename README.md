# CloudX – A Self-Hosted Cloud Service Platform

## 1. Project Overview

CloudX is a self-hosted cloud service platform designed to provide centralized management of infrastructure services, including compute resources, object storage, and database management.

The platform uses containerization and open-source technologies to create a centralized environment for managing cloud infrastructure without depending on public cloud providers such as AWS, Microsoft Azure, or Google Cloud.

The current implementation focuses on the platform dashboard, backend API, PostgreSQL connectivity, and MinIO-based object storage management.

## 2. Objectives

- Develop a self-hosted cloud service platform.
- Provide a centralized dashboard for infrastructure services.
- Implement backend APIs using Node.js and Express.js.
- Integrate PostgreSQL for database connectivity.
- Integrate MinIO for object storage.
- Use Docker Compose for containerized infrastructure deployment.
- Use Nginx as a reverse proxy for backend API requests.

## 3. Technology Stack

| Component | Technology |
|---|---|
| Frontend | React.js, Vite |
| Backend | Node.js, Express.js |
| Database | PostgreSQL |
| Object Storage | MinIO AIStor |
| Containerization | Docker |
| Container Orchestration | Docker Compose |
| Reverse Proxy | Nginx |
| Operating System | Ubuntu Server |

## 4. System Architecture

The platform follows a containerized architecture.

- **Frontend:** Provides the dashboard and user interface.
- **Backend:** Handles API requests and communicates with infrastructure services.
- **PostgreSQL:** Provides relational database connectivity.
- **MinIO:** Provides S3-compatible object storage.
- **Docker:** Runs the platform services in isolated containers.
- **Nginx:** Routes incoming API requests to the backend.

## 5. Project Structure

```text
cloud-platform/
│
├── backend/
│   ├── src/
│   │   ├── config/
│   │   │   ├── db.js
│   │   │   └── minio.js
│   │   └── server.js
│   ├── Dockerfile
│   ├── package.json
│   └── package-lock.json
│
├── frontend/
│   ├── public/
│   ├── src/
│   │   ├── assets/
│   │   ├── services/
│   │   │   └── api.js
│   │   ├── App.jsx
│   │   ├── App.css
│   │   ├── index.css
│   │   └── main.jsx
│   ├── package.json
│   └── index.html
│
├── infrastructure/
│   ├── nginx/
│   │   └── nginx.conf
│   └── docker-compose.yml
│
├── .env.example
├── .gitignore
└── README.md
```

## 6. Implemented Features

### Dashboard
- Centralized platform dashboard.
- Backend API health status.
- Object storage connection status.
- Bucket listing.

### Object Storage
- MinIO integration.
- Create storage buckets.
- List existing buckets.
- Upload objects.
- List objects inside buckets.
- Download objects.
- Delete objects.
- Delete buckets.

### Backend API
- REST API implementation using Express.js.
- PostgreSQL connectivity.
- MinIO object storage integration.
- API endpoints for storage operations.

### Infrastructure
- Docker-based service deployment.
- Docker Compose configuration.
- Nginx reverse proxy.
- Environment-based credential configuration.

## 7. API Endpoints

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/api/health` | Check backend health |
| GET | `/api/database` | Check database connectivity |
| GET | `/api/storage/status` | Check storage connectivity |
| GET | `/api/storage/buckets` | List buckets |
| POST | `/api/storage/buckets` | Create bucket |
| GET | `/api/storage/buckets/:bucket/objects` | List objects |
| POST | `/api/storage/buckets/:bucket/objects` | Upload object |
| GET | `/api/storage/buckets/:bucket/objects/:object` | Download object |
| DELETE | `/api/storage/buckets/:bucket/objects/:object` | Delete object |
| DELETE | `/api/storage/buckets/:bucket` | Delete bucket |

## 8. Installation and Setup

### Prerequisites

- Ubuntu Server
- Docker Engine
- Docker Compose plugin
- Node.js and npm
- MinIO AIStor license

### Step 1: Clone the Repository

```bash
git clone <your-github-repository-url>
cd cloud-platform
```

### Step 2: Configure Environment Variables

Create the local environment file:

```bash
cp .env.example .env
nano .env
```

Add your own database and MinIO credentials.

### Step 3: Configure MinIO License

Place your valid MinIO AIStor license file in the project root:

```text
cloud-platform/minio.license
```

### Step 4: Start Infrastructure

```bash
docker compose --env-file .env -f infrastructure/docker-compose.yml up -d --build
```

### Step 5: Start Frontend

```bash
cd frontend
npm install
npm run dev -- --host 0.0.0.0
```

Open the frontend using:

```text
http://localhost:5173
```

For access from another device, use the Ubuntu Server's LAN IP address.

## 9. Security and Configuration

- Credentials are stored in a local `.env` file.
- The `.env` file is excluded from Git.
- Environment variables are used for database and MinIO authentication.
- Nginx acts as a reverse proxy for backend API requests.

**Note:** Authentication and authorization for platform users are future development requirements. The current platform should not be considered a production-hardened multi-user service.

## 10. Future Development Roadmap

### V1 – Core Platform
- Dashboard.
- Docker-based compute infrastructure integration.
- Object storage management.
- Infrastructure monitoring improvements.

### V2 – Extended Platform
- Database management interface.
- Networking management.
- Resource quotas.
- API key management.
- Billing concepts.

### V3 – Advanced Infrastructure
- Multi-node architecture.
- Load balancing.
- High availability.
- Improved scalability and fault tolerance.

## 11. Conclusion

CloudX demonstrates the development of a self-hosted cloud service platform using containerized infrastructure and open-source technologies.

The current implementation establishes the core application architecture, backend API, PostgreSQL connectivity, and MinIO object storage management. Future development will extend the platform with additional infrastructure management capabilities, scalability, and high availability.