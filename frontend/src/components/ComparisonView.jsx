import { Link } from 'react-router-dom';
import { FieldCompare } from './FieldCompare.jsx';
import { KeywordChips } from './KeywordChips.jsx';
import { ComplianceNotes } from './ComplianceNotes.jsx';
import styles from './Components.module.css';

export function ComparisonView({ run, compareWithRun = null }) {
  if (!run) return null;

  const isVersionDiff = Boolean(compareWithRun);
  const leftLabel = isVersionDiff ? `Version v${compareWithRun.version}` : 'Original';
  const rightLabel = isVersionDiff ? `Version v${run.version}` : 'Optimized';

  const leftSource = isVersionDiff ? compareWithRun.optimized : run.original;

  return (
    <section className={styles.comparisonWrap}>
      <div className={styles.metaBar}>
        <div className={styles.metaLeft}>
          <span className={`${styles.badge} ${styles.badgeAsin}`}>{run.asin}</span>
          <span className={styles.badge}>{run.marketplace}</span>
          <span className={styles.badge}>v{run.version}</span>
          <span className={styles.badge}>source: {run.fetchSource}</span>
          <span className={styles.badge}>{run.modelName}</span>
          <span className={styles.badge}>prompt {run.promptVersion}</span>
        </div>
        <Link to={`/history/${run.asin}?marketplace=${encodeURIComponent(run.marketplace)}`}>
          View ASIN history
        </Link>
      </div>

      <ComplianceNotes warnings={run.warnings} />

      <FieldCompare
        title="Product Title"
        leftLabel={leftLabel}
        rightLabel={rightLabel}
        leftValue={leftSource.title}
        rightValue={run.optimized.title}
        maxChars={75}
      />

      <FieldCompare
        title="Item Highlights (post-July 2026 field)"
        leftLabel={leftLabel}
        rightLabel={rightLabel}
        leftValue={isVersionDiff ? compareWithRun.optimized.itemHighlights : undefined}
        rightValue={run.optimized.itemHighlights}
        isNew={!isVersionDiff}
        singleColumn={!isVersionDiff}
        maxChars={125}
      />

      <FieldCompare
        title="Feature Bullets"
        leftLabel={leftLabel}
        rightLabel={rightLabel}
        leftValue={leftSource.bullets}
        rightValue={run.optimized.bullets}
        isList
        maxItemChars={255}
      />

      <FieldCompare
        title="Product Description"
        leftLabel={leftLabel}
        rightLabel={rightLabel}
        leftValue={leftSource.description}
        rightValue={run.optimized.description}
        maxChars={2000}
      />

      <KeywordChips keywords={run.optimized.keywords} />
    </section>
  );
}
