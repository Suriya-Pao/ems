-- The supplied seed.sql creates app_user and equipment on first database startup.
CREATE TABLE "deferral_request" (
    "id" SERIAL PRIMARY KEY,
    "equipment_id" INTEGER NOT NULL REFERENCES "equipment"("id"),
    "requester_id" INTEGER NOT NULL REFERENCES "app_user"("id"),
    "original_due_date" DATE NOT NULL,
    "cycle_original_due_date" DATE NOT NULL,
    "requested_due_date" DATE NOT NULL,
    "reason" TEXT NOT NULL,
    "status" VARCHAR(20) NOT NULL DEFAULT 'PENDING'
        CHECK ("status" IN ('PENDING', 'APPROVED', 'REJECTED')),
    "required_approver_role" VARCHAR(30) NOT NULL
        CHECK ("required_approver_role" IN ('supervisor', 'department_manager')),
    "reviewed_by_id" INTEGER REFERENCES "app_user"("id"),
    "reviewed_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "deferral_request_dates_check" CHECK ("requested_due_date" > "original_due_date"),
    CONSTRAINT "deferral_request_review_check" CHECK (
        ("status" = 'PENDING' AND "reviewed_by_id" IS NULL AND "reviewed_at" IS NULL)
        OR ("status" <> 'PENDING' AND "reviewed_by_id" IS NOT NULL AND "reviewed_at" IS NOT NULL)
    )
);

CREATE INDEX "deferral_request_equipment_status_idx"
    ON "deferral_request"("equipment_id", "status");
