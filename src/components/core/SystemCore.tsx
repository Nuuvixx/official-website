import Link from "next/link";
import ArcMotion from "./ArcMotion";
import { SignalHead, SignalPiece } from "@/components/motion/signal-parts";
import styles from "./system-core.module.css";

const chapters = [
  ["interface", "Build the experience.", "A sample storefront built around the customer journey.", "Order 1042 is selected. Its detail drawer shows a Field journal in draft checkout."],
  ["integrations", "Connect everything.", "Connect the services your business depends on.", "The order API links payments, messaging and webhooks. The stock service still awaits connection."],
  ["access", "Establish trust.", "The right access. The right boundaries.", "The fulfilment role can edit this store’s orders. Billing stays protected."],
  ["data", "Protect what matters.", "Reliable information, storage and recovery.", "Validated order records flow into storage and backup. The recovery risk stays documented."],
  ["delivery", "Prove it works.", "Test, verify and prepare for production.", "A sample release moves through checks and deployment, with monitoring and a rollback path."],
  ["release", "Ready to ship.", "One connected software system.", "The finished order workspace brings checkout, services, access, records and delivery together."],
] as const;

function Platform() {
  // The original floor had a warm light pool, two engraved rings and an illuminated release rim.
  return <svg aria-hidden="true" className={styles.platform} data-arc-platform viewBox="0 0 720 160">
    <defs>
      <radialGradient id="arc-floor"><stop stopColor="#da9258" stopOpacity=".17" /><stop offset=".63" stopColor="#b77848" stopOpacity=".10" /><stop offset="1" stopColor="#ad653b" stopOpacity="0" /></radialGradient>
      <linearGradient id="arc-rim" x2=".24" y2="1" gradientUnits="objectBoundingBox"><stop stopColor="#bd855b" /><stop offset=".48" stopColor="#df9b61" /><stop offset=".84" stopColor="#ffe2ad" /><stop offset="1" stopColor="#edb37d" /></linearGradient>
      <radialGradient id="arc-contact"><stop stopColor="#100e12" stopOpacity=".8" /><stop offset="1" stopColor="#100e12" stopOpacity="0" /></radialGradient>
    </defs>
    <ellipse cx="360" cy="80" rx="358" ry="77" fill="url(#arc-floor)" />
    <g fill="none" stroke="#a88363" strokeWidth=".85" opacity=".48">
      <ellipse cx="360" cy="80" rx="276" ry="54" /><ellipse cx="360" cy="80" rx="175" ry="34" />
    </g>
    <ellipse cx="360" cy="80" rx="232" ry="45" fill="url(#arc-contact)" stroke="#ffac6b" strokeWidth="7" strokeOpacity=".11" />
    <ellipse cx="360" cy="80" rx="232" ry="45" fill="none" stroke="url(#arc-rim)" strokeWidth="2.3" />
  </svg>;
}

export default function SystemCore() {
  return (
    <ArcMotion>
      <h2 className={styles.srOnly} id="arc-heading">Inside a sample software system</h2>
      <a className={styles.skip} href="#studio-labs">Skip the walkthrough</a>
      <div className={styles.stage} data-core-stage>
        <Platform />
        <svg className={styles.signal} aria-hidden="true" focusable="false" viewBox="0 0 1000 1000" preserveAspectRatio="none" data-core-signal-path>
          <SignalPiece name="core-in" />
          <path className={styles.halo} data-arc-halo />
          <path className={styles.track} d="M40 975 Q500 997 960 975" data-arc-track />
          <SignalPiece name="arc" />
          <SignalPiece name="core-out" />
          <g className={styles.milestones}>
            {chapters.map(([id]) => (
              <g key={id} className={id === "release" ? styles.finalMilestone : styles.milestone} data-arc-milestone={id}>
                {id === "release" && <circle className={styles.milestoneHalo} r="8.5" data-arc-milestone-halo />}
                <circle className={styles.milestoneDot} r={id === "release" ? 5.1 : 3} />
              </g>
            ))}
          </g>
          <SignalHead />
        </svg>
        <ol className={styles.chapters}>
          {chapters.map(([id, title, description, alt]) => (
            <li key={id} id={`core-${id}`} data-core-chapter>
              <div className={styles.copy} data-arc-copy>
                <h3 id={`core-${id}-title`}>{title}</h3>
                <p>{description}</p>
              </div>
              {id === "release" && (
                <div className={styles.releaseActions} data-arc-actions>
                  <Link className={styles.primary} href="/studio/launch-rescue" prefetch={false}>Launch &amp; Rescue</Link>
                  <Link className={styles.secondary} href="/studio/contact?service=launch-rescue" prefetch={false}>Project inquiry</Link>
                </div>
              )}
              {/* Original transparent vectors retain crisp interface labels at every pixel density. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className={styles.visual} data-arc-visual={id} width="760" height="440" alt={alt} src={`/cinema/arc/${id}.svg`} loading="lazy" decoding="async" />
            </li>
          ))}
        </ol>
      </div>
    </ArcMotion>
  );
}
