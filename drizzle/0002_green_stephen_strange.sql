CREATE TABLE "mentors" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"code" text NOT NULL,
	"display_name" text NOT NULL,
	"mbti_type" text NOT NULL,
	"group_name" text NOT NULL,
	"keywords" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"intro" text NOT NULL,
	"recommended_for" text NOT NULL,
	"style_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"tone_profile" text DEFAULT 'neutral' NOT NULL,
	"contra_tags" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"opening_message" text,
	"is_active" boolean DEFAULT true NOT NULL,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "mentors_code_unique" UNIQUE("code")
);
--> statement-breakpoint
CREATE TABLE "mentor_matching_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"conversation_id" text NOT NULL,
	"user_message_count" integer NOT NULL,
	"user_features" jsonb NOT NULL,
	"candidates" jsonb,
	"top3" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "mentor_matching_logs" ADD CONSTRAINT "mentor_matching_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;