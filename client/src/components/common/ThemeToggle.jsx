import { Sun, Moon, MonitorCog } from 'lucide-react';
import { useTheme } from '../../hooks/useTheme';

const OPTIONS = [
  { value: 'light', label: 'Light', Icon: Sun },
  { value: 'dark', label: 'Dark', Icon: Moon },
  { value: 'system', label: 'System', Icon: MonitorCog },
];

export function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <div className="theme-toggle" role="group" aria-label="Theme preference">
      {OPTIONS.map(({ value, label, Icon }) => (
        <button
          key={value}
          type="button"
          className={`theme-toggle__option${theme === value ? ' theme-toggle__option--active' : ''}`}
          aria-pressed={theme === value}
          onClick={() => setTheme(value)}
          title={label}
        >
          <Icon aria-hidden="true" size={16} />
          <span className="theme-toggle__label">{label}</span>
        </button>
      ))}
    </div>
  );
}
