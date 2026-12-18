# KisanFrost — Architecture

## Mermaid Diagram

```mermaid
graph TB
    subgraph Farmer["👨‍🌾 Farmer (Browser)"]
        FE[React Web App<br/>Amplify Hosting]
    end

    subgraph Admin["🏛️ Admin / Officer Dashboard"]
        ADM[Admin React App]
    end

    subgraph AWS["☁️ AWS ap-south-1 (Mumbai)"]
        subgraph Edge["Edge / Security"]
            CF[CloudFront CDN]
            WAF[WAF Web ACL<br/>Rate limit · Bot control · Common rules]
        end

        subgraph API["API Layer"]
            APIGW[API Gateway HTTP API<br/>/v1/*]
        end

        subgraph Auth["Authentication"]
            COG_F[Cognito User Pool<br/>Farmers — OTP passwordless]
            COG_A[Cognito User Pool<br/>Admin / Officers — password]
        end

        subgraph Functions["Lambda Functions (Node.js 22, TypeScript)"]
            L_SUB[subscriptions<br/>POST /v1/subscriptions]
            L_CONF[confirm<br/>GET /v1/subscriptions/confirm]
            L_UNSUB[unsubscribe<br/>GET /v1/unsubscribe]
            L_RISK[risk<br/>GET /v1/risk]
            L_META[metadata<br/>GET /v1/metadata/*]
            L_HLTH[health<br/>GET /v1/health]
            L_ADMIN[admin<br/>GET|PUT /v1/admin/*]
            L_FARMER[farmer<br/>/v1/me/*]
            L_OTP1[define-challenge]
            L_OTP2[create-challenge]
            L_OTP3[verify-challenge]
        end

        subgraph Pipeline["Nightly Pipeline (16:30 IST)"]
            EB[EventBridge Scheduler]
            SF[Step Functions<br/>Standard Workflow]
            PL1[fetch-weather Lambda<br/>Map · concurrency 10]
            PL2[assess-risk Lambda]
            PL3[generate-advisory Lambda<br/>Bedrock Claude]
            SQS[SQS Alert Queue]
            PL4[send-alerts Lambda<br/>SES delivery]
            DLQ[Dead-Letter Queue]
        end

        subgraph Data["Data Layer"]
            DDB[(DynamoDB<br/>kisanfrost single table<br/>KMS · PITR · TTL)]
            KMS[KMS CMK<br/>envelope encryption]
        end

        subgraph AI["AI Layer (advisory text only)"]
            BR[Bedrock Claude<br/>Converse API]
            GR[Bedrock Guardrails]
        end

        subgraph Notify["Notifications"]
            SES[Amazon SES<br/>double opt-in · bounce handling]
            SNS_OP[SNS Operator Alarms]
        end

        subgraph Observe["Observability"]
            CW[CloudWatch<br/>Logs · Metrics · Alarms · Dashboard]
            XRAY[X-Ray Tracing]
            CT[CloudTrail]
        end

        subgraph Secrets["Config & Secrets"]
            SM[Secrets Manager]
            SSM[SSM Parameter Store]
        end
    end

    FE --> CF --> WAF --> APIGW
    ADM --> WAF
    APIGW --> COG_F
    APIGW --> COG_A
    APIGW --> L_SUB & L_CONF & L_UNSUB & L_RISK & L_META & L_HLTH & L_ADMIN & L_FARMER
    COG_F --> L_OTP1 & L_OTP2 & L_OTP3
    L_OTP2 --> SES

    L_SUB & L_RISK & L_META & L_ADMIN & L_FARMER --> DDB
    DDB --> KMS

    EB -->|cron 11:00 UTC| SF
    SF --> PL1 --> PL2 --> PL3 --> SQS --> PL4
    PL4 --> SES
    PL4 --> DLQ
    PL3 --> BR --> GR

    PL1 & PL2 & PL3 & PL4 --> DDB
    L_SUB --> SES

    SF & PL4 --> SNS_OP
    DLQ --> SNS_OP

    Functions & Pipeline --> CW & XRAY
    APIGW --> CT
    SM & SSM --> Functions & Pipeline
```

## Architecture Decision Record

### ADR-001: Risk is rule-based, AI is limited to wording

**Decision:** The risk level (LOW / MEDIUM / HIGH) is computed entirely by a deterministic TypeScript function using configurable crop-specific thresholds. Amazon Bedrock is used **only** to rewrite pre-approved guidance text into plain language in the farmer's language.

**Rationale:**
- A government department must be able to audit and explain every risk decision. A deterministic rule engine provides a clear audit trail with reason codes.
- LLM outputs for risk classification are non-deterministic and cannot be tested exhaustively.
- Bedrock failure must never prevent alerts from being sent — the fallback approved template text ensures reliability.
- Restricting Bedrock to wording keeps costs extremely low (one generation per crop/state/risk/language combination, cached indefinitely).

**Consequences:** Officers can update thresholds via the admin API (with approval workflow). Guidance templates are reviewed and approved before Bedrock can use them as source material.

---

### ADR-002: Single-table DynamoDB design

**Decision:** One DynamoDB table with PK/SK and two GSIs for all entity types.

**Rationale:** Minimises operational overhead, enables atomic transactions across entity types, and reduces cost (one table = one billing unit). The access patterns are well-defined and stable.

---

### ADR-003: Farmers use passwordless OTP, not passwords

**Decision:** Farmer authentication uses a 6-digit email OTP via Cognito Custom Auth Challenge.

**Rationale:** Farmers in rural India are less likely to manage passwords securely. OTP via email (which they already confirmed) provides strong authentication without the support burden of password resets. Admin pool remains password-based for stronger security.

---

### ADR-004: Data stays in ap-south-1 (Mumbai)

**Decision:** All data storage, processing and Lambda execution is in ap-south-1.

**Rationale:** DPDP Act 2023 requires personal data of Indian citizens to be processed in India. Mumbai is the closest AWS region.
