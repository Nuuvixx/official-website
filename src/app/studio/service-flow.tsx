import styles from "./studio.module.css";

export default function ServiceFlow({ label, steps }: { label: string; steps: readonly string[] }) {
  return (
    <figure className={styles.serviceFlow}>
      <figcaption>{label}</figcaption>
      <ol role="list">
        {steps.map(step => <li key={step}>{step}</li>)}
      </ol>
    </figure>
  );
}
