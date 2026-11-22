# JAWARA — Database Schema

Dokumen ini di-update setiap migrasi baru. Referensi ERD asli: [spec-source/JAWARA-Reference-Schema.md](spec-source/JAWARA-Reference-Schema.md) §4.

## Konvensi

- UUID `char(36)` PK entitas bisnis (AD-2); tabel pivot/lookup boleh bigIncrements.
- Timestamps `created_at/updated_at`; soft deletes bila relevan (products, organizations).
- Uang: `decimal(18,2)` + `currency char(3)` default `'IDR'` (AD-3).
- Status: string snake_case + konstanta class (AD-4); index untuk pola query umum.
- Tenant: kolom `organization_id` FK + trait `BelongsToOrganization` (AD-1).

## Entitas per Domain (v1)

| Domain | Tabel |
|---|---|
| Identity | users, user_profiles, roles, permissions, role_permissions |
| Organization | organizations, organization_members, organization_invitations |
| Business | business_profiles, business_categories, business_locations, business_verifications, business_connections, business_follows, business_reviews |
| Catalog | products, product_categories, product_variants, product_images, services, product_inquiries |
| Procurement | rfqs, rfq_items, rfq_invitations, quotations, quotation_items, purchase_orders, purchase_order_items |
| Messaging | conversations, conversation_participants, messages, message_attachments, notifications |
| Billing (skim) | plans, plan_features, subscriptions |
| Governance | audit_logs, reports, moderation_actions |
| AI (Tier 5) | ai_usage — ledger generasi AI sukses (org, user, feature, model, tokens); sumber kuota harian per organisasi, append-only |

## ERD inti

```mermaid
erDiagram
    USERS ||--o{ ORGANIZATION_MEMBERS : joins
    ORGANIZATIONS ||--o{ ORGANIZATION_MEMBERS : has
    ORGANIZATIONS ||--o| BUSINESS_PROFILES : owns
    ORGANIZATIONS ||--o{ PRODUCTS : publishes
    ORGANIZATIONS ||--o{ RFQS : creates
    RFQS ||--o{ RFQ_ITEMS : contains
    RFQS ||--o{ QUOTATIONS : receives
    QUOTATIONS ||--o{ QUOTATION_ITEMS : contains
    QUOTATIONS ||--o| PURCHASE_ORDERS : awarded_to
    ORGANIZATIONS ||--o{ CONVERSATIONS : participates
    CONVERSATIONS ||--o{ MESSAGES : contains
    ORGANIZATIONS ||--o{ SUBSCRIPTIONS : subscribes
```

## Status machines (AD-4)

- **RFQ**: draft → published → closed | cancelled; published → awarded
- **Quotation**: draft → submitted → revised → accepted | rejected | withdrawn | expired
- **PO**: draft → pending_approval → approved → issued → acknowledged → completed | cancelled
- **Verification**: pending → under_review → verified | rejected | resubmission_required
