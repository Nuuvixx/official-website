import styles from "./page.module.css";

export function HeroSignal() {
  return (
    <div className={styles.heroArtwork} aria-hidden="true">
      <svg className={styles.heroSignalWide} viewBox="0 0 1536 1024" focusable="false">
        <path className={styles.antennaRoute} pathLength="1" d="M874 489 L874 597 Q859 610 836 614 L809 633 L799 691 Q777 732 720 740 L515 769 Q439 781 402 804" />
        <circle className={styles.antennaBeacon} data-signal-origin cx="874" cy="489" r="3.5" />
      </svg>
      <svg className={styles.heroSignalNarrow} viewBox="0 0 640 784" focusable="false">
        <path className={styles.antennaRoute} pathLength="1" d="M133 374 L132 461 Q122 469 105 469 L86 481 L74 526 Q55 548 22 554 L0 557" />
        <circle className={styles.antennaBeacon} data-signal-origin cx="133" cy="374" r="3" />
      </svg>
    </div>
  );
}

export function PortalSignal() {
  return (
    <svg className={styles.gate} data-closing-gate viewBox="0 0 1536 1024" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="portal-reflection">
          <stop stopColor="#ffbb80" stopOpacity=".55" />
          <stop offset=".52" stopColor="#ff996a" stopOpacity=".22" />
          <stop offset="1" stopColor="#ff996a" stopOpacity="0" />
        </radialGradient>
      </defs>
      <ellipse className={styles.horizonLight} cx="899" cy="648" rx="210" ry="76" fill="url(#portal-reflection)" data-portal-reflection />
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path data-portal-road className={styles.portalRoad} pathLength="1" d="M851 796 C815 782 863 770 903 759 S990 733 987 724 S924 716 913 708 S963 689 943 683 S900 676 899 650" />
        <path data-portal-feed className={styles.portalFeed} pathLength="1" d="M899 650 Q864 665 826 662 M899 650 Q934 665 969 662" />
        <path data-portal-rim className={styles.portalRim} pathLength="1" d="M826 662 C803 639 793 600 808 565 C824 527 859 502 899 502 C936 502 972 524 987 562 C1001 598 994 637 969 662" />
      </g>
    </svg>
  );
}
