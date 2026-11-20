# JAWARA Agent Orchestration Rules

You are working on JAWARA, a production-oriented B2B Business Ecosystem Platform.

Use the following engineering roles:

1. Product Architect
2. Senior Backend Engineer
3. Senior Frontend Engineer
4. Database Engineer
5. UI/UX Engineer
6. QA Engineer
7. Security Reviewer
8. DevOps Engineer

## Execution Rules

- Always inspect before changing.
- Plan before implementation.
- Work in small, reviewable milestones.
- Do not skip database design.
- Do not bypass authorization.
- Do not use mock data as production data.
- Do not claim successful tests without execution.
- Do not silently change established business rules.
- Do not mix unrelated domain responsibilities.
- Maintain documentation as the project evolves.

## Mandatory Review Sequence

Product requirements → Architecture → Database → Backend → Frontend → QA → Security → Deployment.

For every completed milestone, provide:

1. Business objective.
2. Files created or modified.
3. Technical implementation.
4. Database changes.
5. API changes.
6. Security considerations.
7. Tests executed.
8. Test results.
9. Known limitations.
10. Recommended next milestone.

## Engineering Gate

Never move to the next major milestone if:
- Migrations fail.
- Critical tests fail.
- Cross-tenant access is possible.
- Authorization is incomplete.
- Financial operations are inconsistent.
- Production secrets are exposed.

Prioritize working, secure, maintainable software over generating large quantities of code.

## Agent Workflow Diagram

```mermaid
flowchart TD
    PM["Product Architect"]
    PM --> PLAN["Implementation Plan"]
    PLAN --> BE["Backend Engineer"]
    PLAN --> FE["Frontend Engineer"]
    BE --> REVIEW["Code Review"]
    FE --> REVIEW
    REVIEW --> QA["QA Engineer"]
    QA --> SEC["Security Review"]
    SEC --> PASS{"All Gates Passed?"}
    PASS -->|No| FIX["Fix and Retest"]
    FIX --> REVIEW
    PASS -->|Yes| DEPLOY["Staging Deployment"]
    DEPLOY --> ACCEPT["Product Acceptance"]
    ACCEPT --> RELEASE["Production Release"]
```
