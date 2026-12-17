/*
# Seed platforms and complaint themes

1. Purpose
   Seeds the two reference platforms (Swiggy, Zomato) and the six exact
   complaint-theme categories used across the application.

2. Data
   - platforms: swiggy, zomato
   - complaint_themes: customer_support, refunds_cancellations, delivery_issues,
     food_quality_accuracy, pricing_charges, app_technical (sort_order 1..6)

3. Notes
   - Idempotent: inserts only when the code is missing.
*/

INSERT INTO platforms (code, display_name)
SELECT v.code, v.display_name FROM (VALUES
  ('swiggy','Swiggy'),
  ('zomato','Zomato')
) AS v(code, display_name)
WHERE NOT EXISTS (SELECT 1 FROM platforms p WHERE p.code = v.code);

INSERT INTO complaint_themes (code, label, description, sort_order)
SELECT v.code, v.label, v.description, v.sort_order FROM (VALUES
  ('customer_support','Customer Support','Long waits, unhelpful or rude support agents, unresolved tickets and poor escalation of customer complaints.',1),
  ('refunds_cancellations','Refunds and Cancellations','Missing, delayed or partial refunds, cancelled orders, refund status confusion and cancellation flow problems.',2),
  ('delivery_issues','Delivery Issues','Late deliveries, wrong delivery-time estimates, missing delay notifications, riders marking orders delivered prematurely.',3),
  ('food_quality_accuracy','Food Quality and Order Accuracy','Wrong or missing items, spilled packaging, stale or poor-quality food, restaurant hygiene concerns.',4),
  ('pricing_charges','Pricing and Charges','Hidden fees, high delivery/platform charges, price differences between menu and cart, refundable amount disputes.',5),
  ('app_technical','App and Technical Issues','App crashes, payment failures, login problems, confusing navigation, ordering or tracking glitches.',6)
) AS v(code, label, description, sort_order)
WHERE NOT EXISTS (SELECT 1 FROM complaint_themes t WHERE t.code = v.code);