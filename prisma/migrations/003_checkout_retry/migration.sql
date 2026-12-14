-- NULL keys preserve independent purchases by clients that do not send a key.
ALTER TABLE "Booking" ADD COLUMN "requestKey" UUID;
CREATE UNIQUE INDEX "booking_retry_key" ON "Booking"("userId", "eventId", "requestKey");
