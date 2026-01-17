/*
  # Remove Stripe Integration

  1. Changes
    - Drop Stripe-related views
    - Drop Stripe-related tables
    - Drop Stripe-related types
*/

-- Drop views first (they depend on tables)
DROP VIEW IF EXISTS stripe_user_orders;
DROP VIEW IF EXISTS stripe_user_subscriptions;

-- Drop tables (foreign key dependencies first)
DROP TABLE IF EXISTS stripe_orders;
DROP TABLE IF EXISTS stripe_subscriptions;
DROP TABLE IF EXISTS stripe_customers;

-- Drop custom types
DROP TYPE IF EXISTS stripe_order_status;
DROP TYPE IF EXISTS stripe_subscription_status;
