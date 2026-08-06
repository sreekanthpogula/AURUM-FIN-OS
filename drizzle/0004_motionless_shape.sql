CREATE TYPE "public"."insurance_type" AS ENUM('health', 'term', 'personal_accident', 'vehicle', 'home');--> statement-breakpoint
CREATE TYPE "public"."premium_frequency" AS ENUM('monthly', 'yearly');--> statement-breakpoint
CREATE TABLE "goals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"name" text NOT NULL,
	"target_amount" integer NOT NULL,
	"current_amount" integer DEFAULT 0 NOT NULL,
	"target_date" date NOT NULL,
	"monthly_contribution" integer DEFAULT 0 NOT NULL,
	"expected_annual_return_bps" integer DEFAULT 800 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "insurance_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"type" "insurance_type" NOT NULL,
	"provider" text NOT NULL,
	"cover_amount" integer NOT NULL,
	"premium_amount" integer NOT NULL,
	"premium_frequency" "premium_frequency" NOT NULL,
	"policy_number_encrypted" text,
	"expiry_date" date,
	"is_archived" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_assumptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"current_age" integer NOT NULL,
	"retirement_age" integer NOT NULL,
	"expected_annual_return_bps" integer DEFAULT 800 NOT NULL,
	"inflation_bps" integer DEFAULT 600 NOT NULL,
	"withdrawal_rate_bps" integer DEFAULT 400 NOT NULL,
	"annual_expenses_override" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "user_assumptions_user_id_unique" UNIQUE("user_id")
);
--> statement-breakpoint
ALTER TABLE "goals" ADD CONSTRAINT "goals_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "insurance_policies" ADD CONSTRAINT "insurance_policies_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_assumptions" ADD CONSTRAINT "user_assumptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;