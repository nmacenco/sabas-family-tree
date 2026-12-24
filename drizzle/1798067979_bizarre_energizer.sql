ALTER TABLE "partnerships" ADD COLUMN "has_ended" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "partnerships_active_pair_unique" ON "partnerships" USING btree ("person_a_id","person_b_id") WHERE deleted_at IS NULL;--> statement-breakpoint
ALTER TABLE "partnerships" ADD CONSTRAINT "partnerships_canonical_order" CHECK (person_a_id COLLATE "C" < person_b_id COLLATE "C");--> statement-breakpoint
ALTER TABLE "partnerships" ADD CONSTRAINT "partnerships_end_requires_ended" CHECK (has_ended OR (end_date IS NULL AND end_date_note IS NULL));