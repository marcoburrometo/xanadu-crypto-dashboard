import { useAppDispatch, useAppSelector } from '../../app/hooks';
import { brandSelected } from '../../features/preferences/preferences.reducer';
import styles from './BrandSwitcher.module.scss';

export function BrandSwitcher() {
  const dispatch = useAppDispatch();
  const brand = useAppSelector((state) => state.preferences.brand);

  return (
    <div className={styles.brand}>
      <div className={styles.brandSwitch}>
        <span className={brand === 'protrader' ? styles.activeBrand : ''}>
          ProTrader
        </span>
        <button
          type="button"
          role="switch"
          className={styles.switch}
          aria-label="CryptoFun light theme"
          aria-checked={brand === 'cryptofun'}
          onClick={() =>
            dispatch(
              brandSelected(brand === 'protrader' ? 'cryptofun' : 'protrader'),
            )
          }
        />
        <span className={brand === 'cryptofun' ? styles.activeBrand : ''}>
          CryptoFun
        </span>
      </div>
    </div>
  );
}
