import Link from "next/link";
import { ArrowUpRight } from "@phosphor-icons/react/dist/ssr";
import styles from "./release-circuit.module.css";

const scenarios = [
  {
    id: "prototype",
    label: "Stalled build",
    description: "Trace what blocks a release. Verify sign-in, critical flows, and recovery.",
    service: "Launch & Rescue",
    href: "/studio/launch-rescue",
    path: "M67 88H127L194 155H252",
    labelPosition: 89,
    diagramLabel: "Build fails",
    check: "RELEASE READINESS",
  },
  {
    id: "catalog",
    label: "Broken feed",
    description: "Find the products failing catalog checks. Correct the mapping and rerun the feed.",
    service: "Commerce Rescue",
    href: "/studio/commerce",
    path: "M67 192H252",
    labelPosition: 193,
    diagramLabel: "Feed rejected",
    check: "CATALOG INTEGRITY",
  },
  {
    id: "access",
    label: "Access review",
    description: "Map who should see what. Verify that roles and tenant boundaries match.",
    service: "Nuuvixx Secure",
    href: "/studio/secure",
    path: "M67 297H127L195 229H252",
    labelPosition: 298,
    diagramLabel: "Access unclear",
    check: "TENANT BOUNDARIES",
  },
] as const;

function CircuitIllustration() {
  return (
    <svg className={styles.diagram} viewBox="0 0 604 375" aria-hidden="true">
      <defs>
        <pattern id="circuit-grid" width="24" height="24" patternUnits="userSpaceOnUse">
          <path d="M24 0H0V24" fill="none" stroke="#23333e" strokeWidth=".7" opacity=".64" />
        </pattern>
        <linearGradient id="circuit-plane" x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="#233643" />
          <stop offset="1" stopColor="#112029" />
        </linearGradient>
      </defs>
      <rect width="604" height="375" fill="#0c151c" />
      <rect width="604" height="375" fill="url(#circuit-grid)" />
      <path d="M14 58V14H58M546 14H590V58M590 318V361H546M58 361H14V318" fill="none" stroke="#405666" />
      <g className={styles.diagramLabels}>
        <text x="30" y="42">SIGNALS IN</text>
        <text x="278" y="42">CHECKS</text>
        <text x="491" y="42">RELEASE GATE</text>
      </g>
      <g className={styles.wiring}>
        <path d="M18 142H92L152 202H206M18 250H92L152 310H227L271 266M172 54V85L203 116H265M421 55V100L455 134H516M432 250H482L524 292H577M365 314L398 347H532L575 304" />
        <circle cx="206" cy="202" r="3" /><circle cx="577" cy="292" r="3" /><circle cx="172" cy="54" r="3" />
      </g>
      <g className={styles.sources}>
        {scenarios.map(({ id, path, diagramLabel, labelPosition }) => (
          <g data-route={id} key={id}>
            <path className={styles.trace} d={path} />
            <path className={styles.pulse} d={path} pathLength="1" />
            <circle cx="67" cy={labelPosition - 1} r="6" />
            <text x="32" y={labelPosition - 18}>{diagramLabel}</text>
          </g>
        ))}
      </g>
      <g className={styles.module}>
        <path d="M246 231L338 194L414 225V241L323 281L246 251Z" fill="#10222a" />
        <path d="M246 195L338 157L414 188V205L323 246L246 216Z" fill="#152832" />
        <path d="M246 158L338 119L414 151V170L323 209L246 178Z" fill="#1c313c" />
        <path d="M246 158L338 119L414 151L323 190Z" fill="url(#circuit-plane)" />
        <path d="M270 159L339 130L387 150L320 179Z" fill="#15242e" />
        <path d="M285 157L339 136L372 151L320 172Z" fill="#25404a" />
        <path d="M320 160L332 155L340 157L353 151" fill="none" stroke="#a8fff0" strokeWidth="2.1" />
        <g stroke="#69aca9">
          <path d="M263 180V188M276 185V193M288 190V198M301 195V203M314 200V208" />
          <path d="M342 191V199M353 187V195M364 182V190M376 178V186M387 173V181M398 168V176" />
        </g>
        <path d="M263 207L323 232L403 197M263 242L323 267L403 231" stroke="#325760" fill="none" />
      </g>
      <path className={styles.verifiedPath} d="M413 210H455L490 174H505" />
      <rect x="504" y="151" width="64" height="52" fill="#183431" stroke="#71ebde" />
      <path d="m523 177 9 8 17-19" fill="none" stroke="#a8fff0" strokeWidth="3" />
      <g className={styles.diagramLabels}>
        <text x="582" y="228" textAnchor="end">READY TO REVIEW</text>
        {scenarios.map(({ id, check }) => (
          <text x="325" y="315" textAnchor="middle" data-check={id} key={id}>{check}</text>
        ))}
      </g>
      <path d="M24 342H113M31 337V347M46 337V347M61 337V347M76 337V347M91 337V347M106 337V347" stroke="#617685" opacity=".62" />
      <path d="M540 342H572M556 326V358" stroke="#617685" opacity=".62" />
      <circle cx="556" cy="342" r="9" fill="none" stroke="#617685" opacity=".62" />
    </svg>
  );
}

export default function ReleaseCircuit() {
  return (
    <fieldset className={styles.circuit}>
      <legend>Release circuit</legend>
      <div className={styles.options}>
        {scenarios.map(({ id, label }, index) => (
          <div key={id}>
            <input type="radio" name="release-scenario" id={`circuit-${id}`} value={id} defaultChecked={index === 0} />
            <label htmlFor={`circuit-${id}`}>{label}</label>
          </div>
        ))}
      </div>
      <CircuitIllustration />
      {scenarios.map(({ id, description, service, href }) => (
        <div className={styles.result} data-result={id} key={id}>
          <p>{description}</p>
          <Link href={href}>{service} <ArrowUpRight size={15} aria-hidden /></Link>
        </div>
      ))}
    </fieldset>
  );
}
