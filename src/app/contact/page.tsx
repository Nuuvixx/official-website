import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import Link from "next/link";
import CommercialInquiryForm from "@/components/studio/CommercialInquiryForm";
import { CONTACT_EMAIL, FALLBACK_EMAIL } from "@/data/contact";
import system from "../systems.module.css";

export const metadata: Metadata = pageMetadata("/contact", {
  title: "Contact & Project Intake — Nuuvixx",
  description: "Contact Nuuvixx Studio about commercial engineering work or discuss open source and collaboration with Nuuvixx Labs.",
});

export default function ContactPage() {
  return (
    <div className={system.page}>
      <section className={system.formLayout} aria-labelledby="nuuvixx-contact">
        <div>
          <span className={system.label}>Contact Nuuvixx</span>
          <h1 id="nuuvixx-contact" className={system.display}>Let’s talk <em>engineering.</em></h1>
          <p>Describe a commercial project, share an open-source idea, or ask about working together.</p>
          <ul className={system.routeList}>
            <li><a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL} <ArrowUpRight aria-hidden size={16} /></a></li>
            {CONTACT_EMAIL !== FALLBACK_EMAIL && (
              <li><a href={`mailto:${FALLBACK_EMAIL}`}>Fallback email <ArrowUpRight aria-hidden size={16} /></a></li>
            )}
            <li><a href="https://github.com/Nuuvixx">Nuuvixx on GitHub <ArrowUpRight aria-hidden size={16} /></a></li>
            <li><a href="https://x.com/nuuvixx">Nuuvixx on X <ArrowUpRight aria-hidden size={16} /></a></li>
          </ul>
          <div className={system.actions}>
            <Link href="/labs" className={system.link}>Explore Labs <ArrowUpRight aria-hidden size={16} /></Link>
          </div>
        </div>
        <CommercialInquiryForm headingLevel={2} sourceContext="Main /contact page" />
      </section>
    </div>
  );
}
