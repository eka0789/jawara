# JAWARA — Master Engineering Instructions

## Project Identity

Project Name: JAWARA  
Domain: https://jawara.biz.id  
Product: All-in-One B2B Business Ecosystem Platform  
Tagline: Connecting Businesses. Empowering Opportunities. Building the Future.

JAWARA is a multi-tenant B2B business ecosystem connecting SMEs, startups, distributors, manufacturers, suppliers, vendors, and enterprise organizations.

Its initial product strategy is Business Network First.

Core MVP:
1. Business Directory
2. Company Profiles
3. Supplier Discovery
4. Product and Service Catalog
5. Request for Quotation (RFQ)
6. Supplier Quotations
7. Buyer-Supplier Messaging
8. Business Verification
9. Admin and Moderation Dashboard

Target market:
- Initial: Salatiga, Semarang, and Solo, Indonesia.
- Expansion: Central Java, then nationwide.
- Primary audience: SMEs through enterprise companies.
- Initial platform: Responsive web application.
- Primary language: Indonesian.
- Secondary language: English.

## Technology Stack

Frontend:
- Next.js App Router
- TypeScript strict mode
- Tailwind CSS
- shadcn/ui
- React Hook Form
- Zod
- TanStack Query
- Lucide Icons

Backend:
- Laravel
- PHP
- Laravel Sanctum
- PostgreSQL
- Redis
- Laravel Queue
- Laravel Reverb
- Meilisearch
- S3-compatible storage

Infrastructure:
- Docker
- GitHub Actions
- Vercel for frontend
- Container-based backend deployment
- Managed PostgreSQL where practical

## Engineering Principles

1. Use modular monolith architecture.
2. Apply domain-driven design pragmatically.
3. Maintain strict separation of frontend and backend responsibilities.
4. Keep business logic out of controllers and UI components.
5. Use typed DTOs and validated API contracts.
6. Use database transactions for critical business operations.
7. Implement multi-tenant isolation from the beginning.
8. Apply RBAC and policy-based authorization.
9. Use UUID primary keys for core business entities.
10. Use pagination for all collection endpoints.
11. Use database indexes based on real query patterns.
12. Use queues for email, notifications, indexing, and heavy jobs.
13. Make important operations idempotent.
14. Maintain backward-compatible API contracts when practical.
15. Never store secrets in source code.

## Product Principles

- Business value before technical novelty.
- Trust and verification before marketplace growth.
- Easy onboarding for non-technical business owners.
- Mobile-responsive experiences.
- Clear empty, loading, success, and error states.
- Transparent subscription and billing behavior.
- No fake business data in production.
- No fake verification badges.
- No misleading user or transaction metrics.

## Required Development Workflow

Before implementing each milestone:

1. Inspect the repository.
2. Read README, AGENTS.md, and existing documentation.
3. Identify the existing architecture.
4. Inspect dependencies and configuration.
5. Create an implementation plan.
6. Identify risks and dependencies.
7. Define acceptance criteria.
8. Implement incrementally.
9. Run relevant tests.
10. Review security and performance.
11. Update documentation.
12. Report completed work and remaining issues.

Do not rewrite working code unnecessarily.

Do not introduce new dependencies without a clear reason.

Do not claim tests passed without actually executing them.

Do not leave mocked production features, hardcoded metrics, fake transactions, or placeholder API integrations.

## Required Documentation

Maintain:
- README.md
- AGENTS.md
- docs/PRODUCT_REQUIREMENTS.md
- docs/ARCHITECTURE.md
- docs/DATABASE_SCHEMA.md
- docs/API_CONTRACT.md
- docs/SECURITY.md
- docs/ROADMAP.md
- docs/DEPLOYMENT.md
- docs/TESTING.md
- docs/DECISIONS.md

## Quality Gate

Every feature must have:
- Defined business purpose.
- Clear user journey.
- UI implementation.
- Backend implementation where needed.
- Validation.
- Authorization.
- Tenant isolation.
- Error handling.
- Automated tests.
- Responsive behavior.
- Documentation.

Always optimize for maintainability, security, user experience, and sustainable business growth.

You are responsible for engineering quality, not merely generating code.
