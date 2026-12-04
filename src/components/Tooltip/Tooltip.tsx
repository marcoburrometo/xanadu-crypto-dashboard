import { useId, type ReactNode } from 'react';
import styles from './Tooltip.module.scss';

interface TooltipProps {
  children: ReactNode;
  content: string;
}

export function Tooltip({ children, content }: TooltipProps) {
  const id = useId();

  return (
    <span className={styles.trigger} tabIndex={0} aria-describedby={id}>
      {children}
      <span className={styles.tooltip} id={id} role="tooltip">
        {content}
      </span>
    </span>
  );
}
