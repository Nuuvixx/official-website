import OfferExpiry from "./OfferExpiry";
import { DECEMBER_OFFER } from "@/data/commercialPricing";

export default function DecemberOffer() {
  return (
    <>
      <p><strong>Launch with confidence.</strong> Introductory engineering rates for December engagements. Inquire by {DECEMBER_OFFER.deadline}.</p>
      <OfferExpiry endsAt={DECEMBER_OFFER.endsAt} />
    </>
  );
}
