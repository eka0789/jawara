# JAWARA Phase Prompts (Source: ChatGPT share 6b00c83c)

---

# Phase 01 — Project Foundation

# PHASE 01 — JAWARA Project Foundation

Read the JAWARA Master Engineering Instructions first.

Act as a Senior Software Architect and DevOps Engineer.

Your first responsibility is to inspect the current repository and establish the project foundation.

Tasks:

1. Inspect all existing files and folders.
2. Determine whether the repository is empty, partially implemented, or contains an existing application.
3. Preserve valid existing implementations.
4. Define the monorepo structure:

jawara/
  frontend/
  backend/
  infrastructure/
  docs/
  scripts/

5. Initialize Next.js with TypeScript strict mode.
6. Initialize Laravel with PostgreSQL support.
7. Configure environment variables and examples.
8. Configure Docker Compose for local development.
9. Configure PostgreSQL and Redis.
10. Establish linting, formatting, static analysis, and testing.
11. Create initial GitHub Actions workflows.
12. Create README.md and AGENTS.md.
13. Create architecture and implementation documentation.
14. Establish health-check endpoints.
15. Verify that frontend and backend can run locally.

Requirements:

- Never commit secrets.
- Never hardcode production credentials.
- Keep frontend and backend independently deployable.
- Use deterministic dependency versions and lockfiles.
- Configure consistent timezone handling.
- Provide a reproducible local development environment.

Acceptance criteria:

- Frontend starts successfully.
- Backend starts successfully.
- PostgreSQL connection works.
- Redis connection works.
- Health checks return successful responses.
- Tests and linting run.
- Setup instructions are documented.

At the end, provide:
- Repository architecture.
- Installed dependencies.
- Environment variables required.
- Commands to run the project.
- Tests executed and results.
- Known issues.

Do not start implementing business modules in this phase.
---

# Phase 02 — Database Architecture and Multi-Tenancy

# PHASE 02 — Database Architecture and Multi-Tenancy

Act as a Senior Database Architect and Backend Engineer.

Implement the JAWARA database foundation.

Core entities:

Identity:
- users
- user_profiles
- roles
- permissions
- role_permissions

Organizations:
- organizations
- organization_members
- organization_invitations

Business:
- business_profiles
- business_categories
- business_locations
- business_verifications
- business_connections
- business_follows
- business_reviews

Marketplace:
- products
- product_categories
- product_variants
- product_images
- services
- product_inquiries

Procurement:
- rfqs
- rfq_items
- rfq_invitations
- quotations
- quotation_items
- purchase_orders
- purchase_order_items

Communication:
- conversations
- conversation_participants
- messages
- message_attachments
- notifications

Billing:
- plans
- plan_features
- subscriptions
- subscription_invoices
- payments

Governance:
- audit_logs
- reports
- moderation_actions

Requirements:

1. Use UUID primary keys for core entities.
2. Define all foreign-key constraints.
3. Add indexes for common search and filtering queries.
4. Define tenant ownership and organization relationships.
5. Enforce unique organization membership.
6. Implement role and permission relationships.
7. Define enum or constrained status values consistently.
8. Implement timestamps and soft deletes where appropriate.
9. Preserve financial history.
10. Use numeric decimal types for monetary values.
11. Define deletion and archival policies.
12. Document ERD and relationships.

Multi-tenancy security requirements:

- Organization-owned records must be scoped to their organization.
- Users must not access other organizations' private records.
- Implement organization context resolution.
- Enforce authorization at the backend.
- Add cross-tenant isolation tests.
- Evaluate PostgreSQL RLS as additional defense-in-depth.

Deliver:

- Laravel migrations.
- Eloquent models.
- Model relationships.
- Factories.
- Seeders.
- Database documentation.
- ERD.
- Integration tests.

Test cases must include unauthorized cross-tenant access, invalid foreign keys, duplicate membership, and organization switching.

Do not proceed until migrations execute successfully on a clean database.
---

# Phase 03 — Identity, Authentication and Organization Onboarding

# PHASE 03 — Identity, Authentication and Organization Onboarding

Act as a Senior Fullstack Engineer and Application Security Engineer.

Implement the complete identity and onboarding system.

Features:

Authentication:
- User registration.
- Email verification.
- Login.
- Logout.
- Forgot password.
- Reset password.
- Session management.
- Secure authentication cookies or Sanctum token strategy.

Organization:
- Create organization.
- Update organization.
- Switch active organization.
- Invite members.
- Accept invitation.
- Remove members.
- Manage roles.
- Manage permissions.

Onboarding:
- Select individual or business account.
- Create company profile.
- Select business category.
- Add company address.
- Add contact details.
- Upload company logo.
- Submit verification documents.
- Display onboarding completion.

Roles:
- Super Admin.
- Moderator.
- Organization Owner.
- Organization Admin.
- Business Manager.
- Procurement Manager.
- Purchasing Staff.
- Sales Manager.
- Sales Staff.
- Finance Staff.
- Member.

Requirements:

- Implement backend authorization policies.
- Prevent privilege escalation.
- Protect organization switching.
- Validate invitations and token expiration.
- Protect private documents.
- Provide complete validation and error messages.
- Create frontend pages and responsive forms.
- Add tests for authentication and RBAC.

Acceptance criteria:

A new user can register, verify their email, create a business organization, configure their profile, invite a team member, and access only authorized resources.
---

# Phase 04 — Business Network and Directory

# PHASE 04 — Jawara Business Network and Directory

Act as a Senior Product Engineer.

Implement the public-facing business discovery experience.

Features:

1. Public homepage.
2. Business directory.
3. Company profile detail pages.
4. Supplier directory.
5. Business categories.
6. Location filtering.
7. Search and autocomplete.
8. Company profile management.
9. Business verification status.
10. Business connections.
11. Follow companies.
12. Public business contact and inquiry.

Initial categories:

- Manufacturing.
- Food and Beverage.
- Packaging and Printing.
- Construction.
- Wholesale and Distribution.
- Office Supplies.
- Industrial Supplies.
- Technology.
- Professional Services.
- Agriculture.

Initial geographic focus:

- Salatiga.
- Semarang.
- Solo.
- Other Central Java locations.

Requirements:

- Implement search with pagination.
- Add filters for category, location, and verification status.
- Implement SEO metadata and canonical URLs.
- Provide indexable public pages.
- Protect private organization information.
- Avoid exposing personal phone numbers without consent.
- Use real database records.
- Provide proper empty and loading states.
- Create responsive desktop and mobile experiences.

Create an elegant enterprise design with navy, white, and restrained gold accents.

Acceptance criteria:

A visitor can discover a company, inspect its public profile, search for suppliers, and submit a business inquiry.
---

# Phase 05 — Marketplace and Business Catalog

# PHASE 05 — Jawara Marketplace and Business Catalog

Act as a Senior Fullstack Marketplace Engineer.

Implement product and service catalog management.

Features:

- Create product listings.
- Edit and archive listings.
- Create service listings.
- Product categories.
- Product images.
- SKU management.
- Product variations.
- Unit of measurement.
- Minimum order quantity.
- Price visibility settings.
- Stock availability.
- Supplier storefront.
- Public product search.
- Product inquiry.

Requirements:

- Each listing must belong to an organization.
- Only authorized members may manage listings.
- Validate product images and uploads.
- Implement search indexing.
- Maintain product publication status.
- Support draft and published states.
- Implement pagination and category filters.
- Protect private pricing where configured.
- Do not introduce payment checkout in this phase.

Acceptance criteria:

A supplier can manage a catalog and a buyer can search, inspect, and inquire about products or services.
---

# Phase 06 — Procurement and RFQ Engine

# PHASE 06 — Jawara Procurement and RFQ Engine

Act as a Senior Procurement Software Architect.

Implement the core JAWARA transaction workflow.

Buyer features:
- Create RFQ.
- Add multiple requested items.
- Define quantity and unit.
- Define technical specifications.
- Set delivery location.
- Set delivery deadline.
- Set quotation deadline.
- Publish RFQ.
- Invite suppliers.
- Compare quotations.
- Accept or reject quotations.
- Create purchase orders.

Supplier features:
- Discover eligible RFQs.
- Receive invitations.
- Submit quotation.
- Add quotation items.
- Define unit price.
- Define delivery cost.
- Define lead time.
- Define quotation validity.
- Update quotation before submission.
- Withdraw quotation under permitted conditions.

Workflow statuses:

RFQ:
draft, published, closed, cancelled, awarded.

Quotation:
draft, submitted, revised, accepted, rejected, withdrawn, expired.

Purchase order:
draft, pending_approval, approved, issued, acknowledged, completed, cancelled.

Requirements:

1. Implement explicit state transition rules.
2. Validate supplier eligibility.
3. Enforce buyer and supplier permissions.
4. Prevent duplicate submissions where inappropriate.
5. Use database transactions.
6. Store immutable quotation snapshots after acceptance.
7. Record audit logs.
8. Implement notifications.
9. Use idempotency for critical actions.
10. Test concurrent quotation acceptance.
11. Ensure tenant isolation.
12. Document the procurement lifecycle.

Important:

Accepting a quotation must not silently create a completed transaction.

A purchase order is a separate business document with its own approval and fulfillment lifecycle.

Acceptance criteria:

A buyer can publish an RFQ, suppliers can respond, buyer can compare offers, accept one quotation, and generate a purchase order with consistent financial snapshots.
---

# Phase 07 — Communication System

# PHASE 07 — Jawara Communication System

Act as a Senior Realtime Application Engineer.

Implement organization-aware messaging and notifications.

Features:

- Buyer-supplier conversations.
- Conversation participants.
- Text messages.
- File attachments.
- Read status.
- Unread message count.
- Realtime delivery.
- In-app notifications.
- Email notifications.
- Notification preferences.
- Notification center.

Requirements:

- Use Laravel Reverb for realtime communication.
- Validate private channel authorization.
- Prevent unauthorized conversation access.
- Store message history.
- Validate attachments and file size.
- Use private object storage.
- Use queued email notifications.
- Prevent duplicate notifications.
- Add rate limiting.
- Implement pagination for message history.
- Test unauthorized access to private channels.

Acceptance criteria:

Buyer and supplier can communicate securely in realtime, access message history, and receive relevant notifications.
---

# Phase 08 — Platform Administration and Business Verification

# PHASE 08 — Platform Administration and Business Verification

Act as a Senior Platform Security Engineer.

Implement the JAWARA administration portal.

Modules:

1. Admin overview.
2. User management.
3. Organization management.
4. Business verification queue.
5. Document review.
6. Business category management.
7. Product moderation.
8. RFQ moderation.
9. User reports.
10. Suspension and reinstatement.
11. Audit log viewer.
12. Platform settings.

Verification workflow:

pending, under_review, verified, rejected, resubmission_required.

Requirements:

- Strict super-admin and moderator permissions.
- Private document access.
- Audit all moderation actions.
- Record rejection reasons.
- Provide an appeal or resubmission workflow.
- Prevent self-approval where inappropriate.
- Support suspension and account restoration.
- Do not expose confidential documents publicly.

Acceptance criteria:

Moderators can process verification submissions, manage reported content, and maintain an auditable moderation history.
---

# Phase 09 — Subscription and Monetization

# PHASE 09 — Jawara Subscription and Monetization

Act as a Senior SaaS Billing Engineer.

Implement the JAWARA subscription infrastructure.

Initial plans:

Free: Rp0  
Starter: Rp99,000/month  
Professional: Rp249,000/month  
Business: Rp599,000/month  
Enterprise: Custom.

Build:

- Plan management.
- Plan features.
- Usage limits.
- Organization subscriptions.
- Subscription invoices.
- Payment records.
- Payment provider integration.
- Payment webhook handling.
- Subscription activation.
- Renewal handling.
- Cancellation.
- Grace period.
- Subscription expiration.
- Usage tracking.
- Feature entitlements.

Monetization modules:

- Subscription.
- Featured listings.
- Qualified lead products.
- Advertising campaigns.
- Future transaction commissions.

Requirements:

- Never trust frontend payment status.
- Verify provider signatures.
- Implement idempotent webhook processing.
- Store payment references.
- Keep financial audit logs.
- Handle pending, paid, failed, refunded, and expired payments.
- Implement secure billing permissions.
- Use a payment provider's supported integration.
- Do not store card details.
- Do not charge for lead distribution without clear buyer consent and supplier terms.

Keep payment providers behind an abstraction layer.

Acceptance criteria:

An organization can select a plan, complete a payment through an integrated provider, receive its entitlement, and view billing history.
---

# Phase 10 — Growth, SEO and Analytics

# PHASE 10 — Jawara Growth, SEO and Analytics

Act as a Senior Growth Engineer.

Implement acquisition and business analytics features.

SEO:

- Dynamic metadata.
- Sitemap generation.
- Robots configuration.
- Canonical URLs.
- Structured data.
- Public company profile indexing.
- Product and service indexing.
- Blog and educational content.
- Internal linking.

Analytics:

- Registered organizations.
- Verified organizations.
- Active suppliers.
- Active buyers.
- RFQ volume.
- Quotation response rate.
- Supplier response time.
- Qualified business connections.
- Subscription conversion.
- Revenue reporting.

Growth features:

- Referral links.
- Founding Partner program.
- Featured listings.
- Business profile completion.
- Email onboarding.
- Re-engagement notifications.

Requirements:

- Do not expose private organization information.
- Use aggregated analytics where appropriate.
- Avoid fake metrics.
- Separate operational events from business KPIs.
- Respect user privacy and consent.
- Implement SEO index controls for private pages.

Acceptance criteria:

JAWARA can measure its network growth, procurement engagement, business conversions, and organic acquisition.
---

# Phase 11 — Production Readiness

# PHASE 11 — JAWARA Production Readiness

Act as a Senior QA Engineer, Security Engineer, and DevOps Engineer.

Perform a full production readiness review.

Testing:

- Unit tests.
- API integration tests.
- Database tests.
- Frontend component tests.
- End-to-end Playwright tests.
- RBAC tests.
- Cross-tenant access tests.
- Procurement workflow tests.
- Payment webhook tests.
- File upload tests.
- Realtime authorization tests.

Security:

- Authentication review.
- Authorization review.
- SQL injection review.
- XSS review.
- CSRF review.
- SSRF review.
- File upload security.
- Rate limiting.
- Secret management.
- Dependency vulnerability scanning.
- Audit logging.
- Backup and recovery.

Performance:

- Database query analysis.
- Index review.
- N+1 query detection.
- Search performance.
- Cache strategy.
- Queue throughput.
- Frontend performance.
- Lighthouse assessment.

Deployment:

- Docker production configuration.
- Staging and production separation.
- GitHub Actions CI/CD.
- Environment validation.
- Database migration safety.
- Health checks.
- Error monitoring.
- Backup automation.
- Rollback procedures.

Acceptance criteria:

- Critical tests pass.
- No known critical authorization vulnerability.
- Cross-tenant isolation is verified.
- No secrets are committed.
- Production configuration is documented.
- Backup restoration has been tested.
- Deployment and rollback procedures are documented.

Produce a detailed QA report, security report, performance findings, and deployment checklist.

Never claim production readiness if critical issues remain unresolved.
