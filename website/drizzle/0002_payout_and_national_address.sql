ALTER TABLE "drivers" ADD COLUMN "payout_method" jsonb;--> statement-breakpoint
ALTER TABLE "merchants" ADD COLUMN "payout_method" jsonb;--> statement-breakpoint
ALTER TABLE "orders" ADD COLUMN "national_address" text;--> statement-breakpoint
ALTER TABLE "orders" ADD CONSTRAINT "orders_national_address" CHECK ("orders"."national_address" ~ '^[A-Z]{4}[0-9]{4}$');--> statement-breakpoint
-- Demo parcels get a made-up code so they follow the same rule as real ones.
UPDATE "orders" SET "national_address" = 'RHMA' || lpad((abs(hashtext("id")) % 10000)::text, 4, '0') WHERE "country_code" = 'SA' AND "is_demo";
