# HealTether B2B SaaS Architecture

## Vision Statement
HealTether is a multi-tenant pharmacy management SaaS platform that provides hospitals and pharmacies with comprehensive stock management, billing, inventory control, and direct HMIS integration.

---

## System Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                            SUPERADMIN DASHBOARD                              │
│  - Manage all hospitals/pharmacies (tenants)                                │
│  - Grant/revoke access to portals                                           │
│  - View aggregate analytics across all tenants                              │
│  - Monitor system health and usage                                          │
│  - Configure HMIS integration endpoints                                      │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
          ┌───────────────────────────┼───────────────────────────┐
          ▼                           ▼                           ▼
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│    HOSPITAL A       │    │    HOSPITAL B       │    │   PHARMACY C        │
│      (Tenant)       │    │      (Tenant)       │    │     (Tenant)        │
├─────────────────────┤    ├─────────────────────┤    ├─────────────────────┤
│ Admin Dashboard     │    │ Admin Dashboard     │    │ Admin Dashboard     │
│ Staff Management    │    │ Staff Management    │    │ Staff Management    │
│ Inventory           │    │ Inventory           │    │ Inventory           │
│ Billing             │    │ Billing             │    │ Billing             │
│ Reports             │    │ Reports             │    │ Reports             │
│ HMIS Integration    │    │ HMIS Integration    │    │ Manual Entry        │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
          │                           │
          ▼                           ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                           HMIS INTEGRATION LAYER                             │
│  Webhook: Doctor writes prescription → API call to HealTether              │
│  Auto-process: OCR prescription → Match medicines → Deduct stock           │
│  Auto-generate: Bill for patient → Send to billing system                  │
└─────────────────────────────────────────────────────────────────────────────┘
```

---

## User Hierarchy

### 1. SuperAdmin (HealTether Platform Owner)
- **Access**: Full system access
- **Capabilities**:
  - Create/delete tenants (hospitals/pharmacies)
  - Assign admin users to tenants
  - View all data across tenants
  - Configure HMIS endpoints
  - Manage subscription/billing for tenants
  - View platform-wide analytics

### 2. Admin (Hospital/Pharmacy Manager)
- **Access**: Tenant-specific only
- **Capabilities**:
  - Manage staff accounts with granular permissions
  - Configure store settings
  - View all inventory and billing
  - Approve returns and refunds
  - Access reports and analytics
  - Configure HMIS settings for their tenant

### 3. Staff (Pharmacist/Billing Clerk)
- **Access**: Based on assigned permissions
- **Permission Types**:
  - `billing`: Create bills, manage patients
  - `inventory`: Manage stock, add medicines
  - `reports`: View reports (read-only)
  - `vendors`: Manage vendors and purchase orders

---

## Database Schema Updates Needed

### New Tables Required

```sql
-- Tenants (Hospitals/Pharmacies)
CREATE TABLE tenants (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  type TEXT NOT NULL CHECK (type IN ('hospital', 'pharmacy', 'clinic')),
  logo_url TEXT,
  address TEXT,
  phone TEXT,
  email TEXT,
  license_number TEXT,
  gst_number TEXT,
  subscription_plan TEXT DEFAULT 'basic',
  subscription_status TEXT DEFAULT 'active',
  hmis_enabled BOOLEAN DEFAULT false,
  hmis_endpoint TEXT,
  hmis_api_key TEXT,
  created_at TIMESTAMPTZ DEFAULT now(),
  created_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true
);

-- SuperAdmin Users
CREATE TABLE superadmin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  email TEXT NOT NULL UNIQUE,
  name TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);

-- Tenant Admin Assignments
CREATE TABLE tenant_admins (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id),
  email TEXT NOT NULL,
  role TEXT DEFAULT 'admin',
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now(),
  granted_by UUID REFERENCES auth.users(id),
  UNIQUE(tenant_id, email)
);

-- Modify existing tables to add tenant_id
ALTER TABLE inventory ADD COLUMN tenant_id UUID REFERENCES tenants(id);
ALTER TABLE bills ADD COLUMN tenant_id UUID REFERENCES tenants(id);
ALTER TABLE orders ADD COLUMN tenant_id UUID REFERENCES tenants(id);
ALTER TABLE patients ADD COLUMN tenant_id UUID REFERENCES tenants(id);
ALTER TABLE vendors ADD COLUMN tenant_id UUID REFERENCES tenants(id);
ALTER TABLE staff_users ADD COLUMN tenant_id UUID REFERENCES tenants(id);

-- HMIS Integration Log
CREATE TABLE hmis_integration_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  tenant_id UUID REFERENCES tenants(id),
  event_type TEXT NOT NULL,
  prescription_data JSONB,
  processed_status TEXT DEFAULT 'pending',
  bill_id UUID,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now()
);
```

---

## HMIS Integration Flow

```
┌──────────────────┐     ┌──────────────────┐     ┌──────────────────┐
│   Hospital HMIS  │────▶│  HealTether API  │────▶│  Process Engine  │
│  (Doctor writes  │     │  Webhook Endpoint │     │                  │
│   prescription)  │     │                  │     │                  │
└──────────────────┘     └──────────────────┘     └────────┬─────────┘
                                                           │
         ┌─────────────────────────────────────────────────┤
         ▼                                                 ▼
┌──────────────────┐                            ┌──────────────────┐
│  OCR Prescription│                            │  Medicine Match  │
│  (Extract meds)  │                            │  (Find in stock) │
└────────┬─────────┘                            └────────┬─────────┘
         │                                               │
         └─────────────────────┬─────────────────────────┘
                               ▼
                    ┌──────────────────┐
                    │  Stock Deduction │
                    │  (Auto-update    │
                    │   inventory)     │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Bill Generation │
                    │  (Auto-create    │
                    │   patient bill)  │
                    └────────┬─────────┘
                             │
                             ▼
                    ┌──────────────────┐
                    │  Notification    │
                    │  (Alert staff,   │
                    │   update HMIS)   │
                    └──────────────────┘
```

---

## Feature Roadmap

### Phase 1: Multi-Tenancy Foundation (Priority: HIGH)
- [ ] Create SuperAdmin dashboard
- [ ] Implement tenant management (CRUD)
- [ ] Add tenant_id to all existing tables
- [ ] Row Level Security (RLS) policies for tenant isolation
- [ ] SuperAdmin can create admin accounts for tenants

### Phase 2: Enhanced HMIS Integration (Priority: HIGH)
- [ ] Webhook endpoint for prescription events
- [ ] Real-time prescription processing
- [ ] Medicine name fuzzy matching algorithm
- [ ] Auto stock deduction on prescription
- [ ] Auto bill generation
- [ ] Error handling and retry mechanism

### Phase 3: Advanced Analytics (Priority: MEDIUM)
- [ ] SuperAdmin aggregate dashboard
- [ ] Revenue trends per tenant
- [ ] Stock turnover analysis
- [ ] Expiry prediction alerts
- [ ] Most prescribed medicines heatmap
- [ ] Custom report builder

### Phase 4: Smart Features (Priority: MEDIUM)
- [ ] Low stock auto-reorder suggestions
- [ ] Drug interaction alerts
- [ ] Controlled substance tracking (Schedule H, H1, X)
- [ ] Batch/lot tracking
- [ ] Temperature-sensitive medicine alerts

### Phase 5: Compliance & Audit (Priority: MEDIUM)
- [ ] Complete action audit trail
- [ ] Drug license compliance tracking
- [ ] GST report auto-generation
- [ ] FDA/CDSCO compliance reports
- [ ] Data export for regulatory submission

### Phase 6: White-Label & Customization (Priority: LOW)
- [ ] Custom branding per tenant
- [ ] Custom domain support
- [ ] Configurable receipt templates
- [ ] Custom fields for medicines

---

## Commented Out Features (For Future Use)

The following B2C medicine delivery features have been commented out and can be re-enabled as optional add-on modules:

### Customer Delivery Module
**Location**: `src/App.tsx` (routes), `src/pages/` (components)

**Features Disabled**:
- Customer Dashboard (`/dashboard`)
- Medicine Ordering (`/place-order`)
- Order Tracking (`/orders`, `/order/:id`)
- Delivery Addresses (`/addresses`)
- Customer Returns (`/my-returns`)
- Payment Processing (`/payment-success`)

**Reactivation Steps**:
1. Uncomment imports in `src/App.tsx`
2. Uncomment route definitions
3. Update `AppHeader.tsx` navigation
4. Enable customer role in `AuthContext.tsx`

**Use Cases for Re-enabling**:
- Hospital wants patient self-service ordering
- Pharmacy wants home delivery option
- E-commerce add-on for retail chains

---

## API Endpoints to Implement

### SuperAdmin Endpoints
```
POST   /api/superadmin/tenants           - Create new tenant
GET    /api/superadmin/tenants           - List all tenants
PUT    /api/superadmin/tenants/:id       - Update tenant
DELETE /api/superadmin/tenants/:id       - Deactivate tenant
POST   /api/superadmin/tenants/:id/admin - Assign admin to tenant
```

### HMIS Integration Endpoints
```
POST   /api/hmis/webhook                 - Receive prescription events
GET    /api/hmis/status/:tenant_id       - Check integration status
POST   /api/hmis/test                    - Test connection
GET    /api/hmis/logs/:tenant_id         - View integration logs
```

### Tenant-Scoped Endpoints
```
GET    /api/inventory                    - Get tenant inventory (auto-scoped)
POST   /api/bills                        - Create bill (auto-scoped)
GET    /api/reports/summary              - Get tenant reports (auto-scoped)
```

---

## Security Considerations

1. **Tenant Isolation**: All queries must be filtered by `tenant_id`
2. **RLS Policies**: Supabase Row Level Security for automatic filtering
3. **API Key Management**: Secure HMIS API keys with encryption
4. **Audit Logging**: Log all sensitive operations
5. **Role-Based Access**: Strict permission enforcement
6. **Data Encryption**: Encrypt sensitive patient data

---

## Getting Started (Development)

1. Run database migrations for new tables
2. Create SuperAdmin account manually in database
3. Access SuperAdmin dashboard to create first tenant
4. Configure HMIS endpoint for the tenant
5. Test with sample prescription webhook

---

*Last Updated: December 26, 2025*
*Version: 2.0.0-b2b*
