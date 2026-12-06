import { connection } from "next/server";
import { decemberOfferActive } from "@/data/commercialPricing";

/** Calculate prices per request so the deadline also applies to cached deployments. */
export async function getDecemberOffer() {
  await connection();
  return decemberOfferActive(Date.now());
}
