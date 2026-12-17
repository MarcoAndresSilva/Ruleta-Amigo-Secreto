-- CreateTable
CREATE TABLE "games" (
    "id" UUID NOT NULL,
    "admin_token" TEXT NOT NULL,
    "event_name" TEXT NOT NULL,
    "event_date" DATE NOT NULL,
    "budget" TEXT NOT NULL,
    "message" TEXT NOT NULL,
    "status" TEXT NOT NULL,
    "drawn_at" TIMESTAMPTZ(3),
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "games_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "participants" (
    "id" UUID NOT NULL,
    "game_id" UUID NOT NULL,
    "token" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "participants_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "wishes" (
    "id" UUID NOT NULL,
    "participant_id" UUID NOT NULL,
    "position" SMALLINT NOT NULL,
    "text" TEXT NOT NULL,

    CONSTRAINT "wishes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "couples" (
    "game_id" UUID NOT NULL,
    "member_a" UUID NOT NULL,
    "member_b" UUID NOT NULL,
    "position" INTEGER NOT NULL,

    CONSTRAINT "couples_pkey" PRIMARY KEY ("game_id","position")
);

-- CreateTable
CREATE TABLE "assignments" (
    "game_id" UUID NOT NULL,
    "giver_id" UUID NOT NULL,
    "receiver_id" UUID NOT NULL,

    CONSTRAINT "assignments_pkey" PRIMARY KEY ("giver_id")
);

-- CreateIndex
CREATE UNIQUE INDEX "games_admin_token_key" ON "games"("admin_token");

-- CreateIndex
CREATE UNIQUE INDEX "participants_token_key" ON "participants"("token");

-- CreateIndex
CREATE INDEX "participants_game_id_position_idx" ON "participants"("game_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "wishes_participant_id_position_key" ON "wishes"("participant_id", "position");

-- CreateIndex
CREATE UNIQUE INDEX "couples_member_a_key" ON "couples"("member_a");

-- CreateIndex
CREATE UNIQUE INDEX "couples_member_b_key" ON "couples"("member_b");

-- CreateIndex
CREATE UNIQUE INDEX "assignments_receiver_id_key" ON "assignments"("receiver_id");

-- AddForeignKey
ALTER TABLE "participants" ADD CONSTRAINT "participants_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "wishes" ADD CONSTRAINT "wishes_participant_id_fkey" FOREIGN KEY ("participant_id") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couples" ADD CONSTRAINT "couples_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couples" ADD CONSTRAINT "couples_member_a_fkey" FOREIGN KEY ("member_a") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "couples" ADD CONSTRAINT "couples_member_b_fkey" FOREIGN KEY ("member_b") REFERENCES "participants"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_game_id_fkey" FOREIGN KEY ("game_id") REFERENCES "games"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_giver_id_fkey" FOREIGN KEY ("giver_id") REFERENCES "participants"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "assignments" ADD CONSTRAINT "assignments_receiver_id_fkey" FOREIGN KEY ("receiver_id") REFERENCES "participants"("id") ON DELETE NO ACTION ON UPDATE CASCADE;

-- Reglas que Prisma no expresa en el esquema (agregadas a mano).
-- Son una segunda red: el dominio ya las cumple antes de llegar aquí.
ALTER TABLE "games" ADD CONSTRAINT "games_status_check"
  CHECK ("status" IN ('open', 'drawn'));

ALTER TABLE "games" ADD CONSTRAINT "games_drawn_at_check"
  CHECK (("status" = 'open' AND "drawn_at" IS NULL)
      OR ("status" = 'drawn' AND "drawn_at" IS NOT NULL));

ALTER TABLE "wishes" ADD CONSTRAINT "wishes_position_check"
  CHECK ("position" BETWEEN 0 AND 2);

ALTER TABLE "couples" ADD CONSTRAINT "couples_distinct_members_check"
  CHECK ("member_a" <> "member_b");

ALTER TABLE "assignments" ADD CONSTRAINT "assignments_not_self_check"
  CHECK ("giver_id" <> "receiver_id");
