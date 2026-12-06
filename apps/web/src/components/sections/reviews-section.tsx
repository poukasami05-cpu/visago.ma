'use client';

import { reviews } from '@/content/reviews';
import { useMessages } from '@/lib/use-messages';
import styles from './reviews-section.module.css';

export function ReviewsSection() {
  const { locale, messages } = useMessages();

  if (reviews.length === 0) return null;

  return (
    <section aria-labelledby="reviews-title" className={styles.section}>
      <div className={styles.inner}>
        <div className={styles.heading}>
          <p className="eyebrow">{messages.landing.reviewsEyebrow}</p>
          <h2 id="reviews-title">{messages.landing.reviewsTitle}</h2>
        </div>
        <ul className={styles.grid}>
          {reviews.map((review) => (
            <li key={review.id}>
              <figure className={styles.card}>
                <blockquote className={styles.quote}>{review.quote[locale]}</blockquote>
                <figcaption className={styles.author}>
                  <cite>{review.author[locale]}</cite>
                  <span className={styles.context}>{review.context[locale]}</span>
                </figcaption>
              </figure>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
