# JAWARA Reference Schema, ERD, API Routes and Diagrams (Source: ChatGPT share)

## 1. Business Flywheel

```mermaid
flowchart LR
    A["Supplier Joins JAWARA"]
    B["Creates Business Profile"]
    C["Google Indexes Profile"]
    D["Buyer Discovers Supplier"]
    E["Buyer Sends RFQ"]
    F["Supplier Responds"]
    G["Business Connection"]
    H["More Businesses Join"]

    A --> B --> C --> D --> E --> F --> G --> H --> A
```

## 2. Deployment Topology

```mermaid
flowchart TB
    G["GitHub Repository"]
    CI["GitHub Actions CI/CD"]

    G --> CI

    CI --> FE["Vercel - Next.js"]
    CI --> API["Docker - Laravel API"]

    FE --> CDN["CDN / Edge"]
    CDN --> USER["Web Users"]

    API --> DB[("Managed PostgreSQL")]
    API --> CACHE[("Redis")]
    API --> SEARCH["Meilisearch"]
    API --> S3["S3 Object Storage"]
    API --> WORKER["Queue Workers"]
    API --> WS["Laravel Reverb"]

    WORKER --> EMAIL["Email Provider"]
    WORKER --> AI["AI Provider"]

    API --> OBS["Logs / Error Monitoring"]
```

## 3. Reference SQL (PostgreSQL dialect — adapted to MariaDB in implementation)

```sql
CREATE EXTENSION IF NOT EXISTS pgcrypto;

CREATE TABLE organizations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(220) NOT NULL UNIQUE,
    legal_name VARCHAR(255),
    organization_type VARCHAR(30) NOT NULL,
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE organization_members (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    organization_id UUID NOT NULL
        REFERENCES organizations(id),
    user_id UUID NOT NULL REFERENCES users(id),
    role_id UUID NOT NULL REFERENCES roles(id),
    status VARCHAR(30) NOT NULL DEFAULT 'active',
    joined_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (organization_id, user_id)
);

CREATE TABLE rfqs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    buyer_organization_id UUID NOT NULL
        REFERENCES organizations(id),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    delivery_location JSONB,
    deadline_at TIMESTAMPTZ,
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX idx_rfqs_buyer_status
ON rfqs (buyer_organization_id, status);

CREATE INDEX idx_rfqs_deadline
ON rfqs (deadline_at);

CREATE TABLE quotations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    rfq_id UUID NOT NULL REFERENCES rfqs(id),
    supplier_organization_id UUID NOT NULL
        REFERENCES organizations(id),
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    total_amount NUMERIC(18,2) NOT NULL DEFAULT 0,
    currency CHAR(3) NOT NULL DEFAULT 'IDR',
    valid_until TIMESTAMPTZ,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    UNIQUE (rfq_id, supplier_organization_id)
);

CREATE INDEX idx_quotations_supplier
ON quotations (supplier_organization_id, status);
```

## 4. Reference ERD

```mermaid
erDiagram
    USERS ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
    ORGANIZATIONS ||--o| BUSINESS_PROFILES : owns
    ORGANIZATIONS ||--o{ BUSINESS_PRODUCTS : publishes
    ORGANIZATIONS ||--o{ RFQS : creates
    RFQS ||--o{ RFQ_ITEMS : contains
    RFQS ||--o{ QUOTATIONS : receives
    QUOTATIONS ||--o{ QUOTATION_ITEMS : contains
    RFQS ||--o| PURCHASE_ORDERS : converts
    ORGANIZATIONS ||--o{ CONVERSATIONS : participates
    CONVERSATIONS ||--o{ MESSAGES : contains
    ORGANIZATIONS ||--o{ SUBSCRIPTIONS : subscribes
    PLANS ||--o{ SUBSCRIPTIONS : defines

    USERS {
        uuid id PK
        string name
        string email
        string password
    }

    ORGANIZATIONS {
        uuid id PK
        string name
        string slug
        string status
    }

    ORGANIZATION_MEMBERS {
        uuid id PK
        uuid organization_id FK
        uuid user_id FK
        string role
    }

    BUSINESS_PROFILES {
        uuid id PK
        uuid organization_id FK
        uuid category_id FK
        string description
        string verification_status
    }

    BUSINESS_PRODUCTS {
        uuid id PK
        uuid organization_id FK
        uuid category_id FK
        string name
        decimal price
    }

    RFQS {
        uuid id PK
        uuid buyer_organization_id FK
        string title
        string status
    }

    RFQ_ITEMS {
        uuid id PK
        uuid rfq_id FK
        string product_name
        decimal quantity
    }

    QUOTATIONS {
        uuid id PK
        uuid rfq_id FK
        uuid supplier_organization_id FK
        string status
        decimal total_amount
    }

    QUOTATION_ITEMS {
        uuid id PK
        uuid quotation_id FK
        decimal unit_price
        decimal quantity
    }

    PURCHASE_ORDERS {
        uuid id PK
        uuid rfq_id FK
        string status
        decimal total_amount
    }

    CONVERSATIONS {
        uuid id PK
        uuid created_by FK
        string type
    }

    MESSAGES {
        uuid id PK
        uuid conversation_id FK
        uuid sender_id FK
        text body
    }

    PLANS {
        uuid id PK
        string name
        decimal monthly_price
    }

    SUBSCRIPTIONS {
        uuid id PK
        uuid organization_id FK
        uuid plan_id FK
        string status
    }
```

## 5. API Route Groups

```
/api/v1/auth/*
/api/v1/users/*
/api/v1/organizations/*
/api/v1/businesses/*
/api/v1/categories/*
/api/v1/suppliers/*
/api/v1/products/*
/api/v1/services/*
/api/v1/rfqs/*
/api/v1/quotations/*
/api/v1/purchase-orders/*
/api/v1/conversations/*
/api/v1/messages/*
/api/v1/opportunities/*
/api/v1/subscriptions/*
/api/v1/notifications/*
```

## 6. Product Strategy (NOW / NEXT / GROWTH / FUTURE)

| Stage | Product | Deskripsi |
|---|---|---|
| NOW | JAWARA Network | Tempat perusahaan ditemukan, saling terhubung, mendapatkan peluang bisnis |
| NEXT | JAWARA Procurement | Tempat mencari supplier, pengadaan, mengelola transaksi |
| GROWTH | JAWARA Business OS | Sistem pengelolaan pelanggan, penjualan, stok, pengadaan, operasional |
| FUTURE | JAWARA Intelligence | Lapisan kecerdasan bisnis dan otomatisasi |

## 7. Final Decision Matrix

| Dimensi | Keputusan |
|---|---|
| Product | All-in-One B2B Ecosystem |
| Initial wedge | Business Network |
| Core engine | Directory + Supplier Discovery + RFQ |
| Target | UMKM hingga Enterprise |
| Geography | Regional (Salatiga, Semarang, Solo) -> Nasional |
| Platform | Web-first |
| Frontend | Next.js |
| Backend | Laravel |
| Database | PostgreSQL (lokal: MariaDB portabel) |
| Architecture | Modular Monolith |
| Revenue | 6 revenue streams |
| Long-term vision | Business OS + AI |
