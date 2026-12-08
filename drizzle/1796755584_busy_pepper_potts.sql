CREATE TABLE "persons" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"given_name" text,
	"family_name" text,
	"name_status" text DEFAULT 'known' NOT NULL,
	"sex" text,
	"is_living" boolean,
	"in_tree" boolean DEFAULT true NOT NULL,
	"birth_date" date,
	"birth_date_precision" text DEFAULT 'unknown' NOT NULL,
	"birth_date_note" text,
	"birth_place" text,
	"death_date" date,
	"death_date_precision" text DEFAULT 'unknown' NOT NULL,
	"death_date_note" text,
	"death_place" text,
	"review_status" text DEFAULT 'ok' NOT NULL,
	"notes" text,
	"owner_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "persons_name_status_valid" CHECK (name_status IN ('known', 'unknown', 'doubtful')),
	CONSTRAINT "persons_sex_valid" CHECK (sex IS NULL OR sex IN ('female', 'male', 'unknown')),
	CONSTRAINT "persons_review_status_valid" CHECK (review_status IN ('ok', 'needs_review')),
	CONSTRAINT "persons_birth_date_precision_valid" CHECK (birth_date_precision IN ('exact', 'year', 'approx', 'unknown')),
	CONSTRAINT "persons_death_date_precision_valid" CHECK (death_date_precision IN ('exact', 'year', 'approx', 'unknown')),
	CONSTRAINT "persons_known_name_has_part" CHECK (name_status <> 'known' OR given_name IS NOT NULL OR family_name IS NOT NULL),
	CONSTRAINT "persons_birth_date_precision_matches_date" CHECK ((birth_date_precision = 'unknown' AND birth_date IS NULL) OR (birth_date_precision <> 'unknown' AND birth_date IS NOT NULL)),
	CONSTRAINT "persons_death_date_precision_matches_date" CHECK ((death_date_precision = 'unknown' AND death_date IS NULL) OR (death_date_precision <> 'unknown' AND death_date IS NOT NULL))
);
--> statement-breakpoint
CREATE TABLE "parent_child" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"child_id" text NOT NULL,
	"parent_id" text NOT NULL,
	"kind" text NOT NULL,
	"owner_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "parent_child_no_self_link" CHECK (child_id <> parent_id),
	CONSTRAINT "parent_child_kind_valid" CHECK (kind IN ('biological', 'adoptive', 'step', 'unknown'))
);
--> statement-breakpoint
CREATE TABLE "partnerships" (
	"id" text PRIMARY KEY DEFAULT gen_random_uuid()::text NOT NULL,
	"person_a_id" text NOT NULL,
	"person_b_id" text NOT NULL,
	"start_date" date,
	"start_date_precision" text DEFAULT 'unknown' NOT NULL,
	"start_date_note" text,
	"end_date" date,
	"end_date_precision" text DEFAULT 'unknown' NOT NULL,
	"end_date_note" text,
	"owner_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "partnerships_no_self_partner" CHECK (person_a_id <> person_b_id),
	CONSTRAINT "partnerships_start_date_precision_valid" CHECK (start_date_precision IN ('exact', 'year', 'approx', 'unknown')),
	CONSTRAINT "partnerships_end_date_precision_valid" CHECK (end_date_precision IN ('exact', 'year', 'approx', 'unknown')),
	CONSTRAINT "partnerships_start_date_precision_matches_date" CHECK ((start_date_precision = 'unknown' AND start_date IS NULL) OR (start_date_precision <> 'unknown' AND start_date IS NOT NULL)),
	CONSTRAINT "partnerships_end_date_precision_matches_date" CHECK ((end_date_precision = 'unknown' AND end_date IS NULL) OR (end_date_precision <> 'unknown' AND end_date IS NOT NULL))
);
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" SET DEFAULT gen_random_uuid()::text;--> statement-breakpoint
ALTER TABLE "persons" ADD CONSTRAINT "persons_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_child" ADD CONSTRAINT "parent_child_child_id_persons_id_fk" FOREIGN KEY ("child_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_child" ADD CONSTRAINT "parent_child_parent_id_persons_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "parent_child" ADD CONSTRAINT "parent_child_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnerships" ADD CONSTRAINT "partnerships_person_a_id_persons_id_fk" FOREIGN KEY ("person_a_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnerships" ADD CONSTRAINT "partnerships_person_b_id_persons_id_fk" FOREIGN KEY ("person_b_id") REFERENCES "public"."persons"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "partnerships" ADD CONSTRAINT "partnerships_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "persons_owner_id_idx" ON "persons" USING btree ("owner_id");--> statement-breakpoint
CREATE UNIQUE INDEX "parent_child_child_parent_active_unique" ON "parent_child" USING btree ("child_id","parent_id") WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE INDEX "parent_child_parent_id_idx" ON "parent_child" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "parent_child_owner_id_idx" ON "parent_child" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "partnerships_person_a_id_idx" ON "partnerships" USING btree ("person_a_id");--> statement-breakpoint
CREATE INDEX "partnerships_person_b_id_idx" ON "partnerships" USING btree ("person_b_id");--> statement-breakpoint
CREATE INDEX "partnerships_owner_id_idx" ON "partnerships" USING btree ("owner_id");