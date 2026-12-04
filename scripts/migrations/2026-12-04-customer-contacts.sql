-- Additive projection of contacts. Legacy accounts/orders are not merged or deleted.
CREATE TABLE IF NOT EXISTS app_customer_contacts (
 phone text PRIMARY KEY CHECK (phone ~ '^\+7[0-9]{10}$'),
 contact_id text NOT NULL UNIQUE,
 created_at timestamptz NOT NULL
);
