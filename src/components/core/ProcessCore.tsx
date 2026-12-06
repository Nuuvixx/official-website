"use client";

import { useRef, useState } from "react";
import styles from "./process-core.module.css";

type Step = { step: string; title: string; description: string };

const scenes = [
  { id: "assess", art: "/cinema/rescue/assess.svg", description: "Review complete: 5 findings across 4 layers. Access has none." },
  { id: "scope", art: "/cinema/rescue/scope.svg", description: "4 fixes in scope. The recovery risk is recorded for handover." },
  { id: "repair", art: "/cinema/rescue/repair.svg", description: "4 fixes applied and both broken connections restored. The recovery risk remains recorded." },
  { id: "release", art: "/cinema/arc/release.svg", description: "Handed over with verification evidence, the known recovery risk and rollback notes." },
] as const;

export default function ProcessCore({ steps }: { steps: Step[] }) {
  const [active, setActive] = useState(0);
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);

  function onKeyDown(event: React.KeyboardEvent, index: number) {
    const last = steps.length - 1;
    const next = { ArrowDown: index + 1, ArrowRight: index + 1, ArrowUp: index - 1, ArrowLeft: index - 1, Home: 0, End: last }[event.key];
    if (next === undefined) return;
    event.preventDefault();
    const selected = next < 0 ? last : next > last ? 0 : next;
    setActive(selected);
    buttons.current[selected]?.focus();
  }

  return (
    <div className={styles.process}>
      <ol className={styles.steps} role="radiogroup" aria-label="Engagement steps, shown in the model">
        {steps.map(({ step, title, description }, index) => (
          <li key={step} data-active={index === active || undefined} role="presentation">
            <span aria-hidden className={styles.number}>{step}</span>
            <h3>
              <button
                type="button"
                role="radio"
                aria-checked={index === active}
                tabIndex={index === active ? 0 : -1}
                ref={element => { buttons.current[index] = element; }}
                onClick={() => setActive(index)}
                onKeyDown={event => onKeyDown(event, index)}
              >{title}</button>
            </h3>
            <p>{description}</p>
          </li>
        ))}
      </ol>
      <figure className={styles.figure}>
        <div className={styles.stage} data-process-stage data-process-chapter={scenes[active].id}>
          <svg className={styles.platform} viewBox="0 0 720 160" aria-hidden="true">
            <defs>
              <radialGradient id="rescue-floor">
                <stop stopColor="#df9c59" stopOpacity=".28" />
                <stop offset="1" stopColor="#df9c59" stopOpacity="0" />
              </radialGradient>
            </defs>
            <ellipse cx="360" cy="80" rx="360" ry="80" fill="url(#rescue-floor)" />
            <ellipse cx="360" cy="80" rx="251" ry="44" fill="none" stroke="#a77a57" strokeOpacity=".45" />
            <ellipse cx="360" cy="80" rx="218" ry="37" fill="none" stroke="#ffc17d" strokeWidth="6" strokeOpacity=".15" />
            <ellipse cx="360" cy="80" rx="218" ry="37" fill="none" stroke="#ffc17d" strokeWidth="2" />
          </svg>
          {scenes.map(({ id, art }, index) => (
            // eslint-disable-next-line @next/next/no-img-element -- Small local vectors, with explicit dimensions.
            <img key={id} src={art} width={760} height={440} alt="" loading="lazy" decoding="async" data-active={active === index || undefined} />
          ))}
        </div>
        <figcaption className={styles.captions}>
          {scenes.map(({ id, description }, index) => (
            <span key={id} aria-hidden={active !== index} data-active={active === index || undefined}>Sample system. {description}</span>
          ))}
          <span className={styles.srOnly} aria-live="polite">{scenes[active].description}</span>
        </figcaption>
      </figure>
    </div>
  );
}
