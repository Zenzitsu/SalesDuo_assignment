import styles from './Components.module.css';

export function ComplianceNotes({ warnings }) {
  if (!Array.isArray(warnings) || warnings.length === 0) {
    return null;
  }

  return (
    <div className={styles.warningsCard}>
      <h3 className={styles.warningsTitle}>Compliance &amp; Source Notes ({warnings.length})</h3>
      <ul className={styles.warningsList}>
        {warnings.map((warning, idx) => (
          <li key={idx}>{warning}</li>
        ))}
      </ul>
    </div>
  );
}
