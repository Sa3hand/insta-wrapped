import { t } from '../i18n';
import { setSound, soundOn } from './sound';

/** Sound (and vibration on Android) is off until this is turned on. */
export function SoundToggle() {
  const on = soundOn.value;
  return (
    <button type="button" class="btn icon-only small sound" aria-label={t('sound.name')} aria-pressed={on} title={t(on ? 'sound.on' : 'sound.off')}
            onClick={() => setSound(!on)}>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4z" fill="currentColor" />
        {on
          ? <path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          : <path d="M16 9.5l5 5M21 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" />}
      </svg>
    </button>
  );
}
