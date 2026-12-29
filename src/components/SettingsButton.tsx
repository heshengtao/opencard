import { Settings } from 'lucide-react';
import { useI18n } from '../i18n';
import { useSettingsModal } from './SettingsContext';

/**
 * Shared compact chamfered-style settings gear button that opens the global SettingsModal.
 */
export function SettingsButton({
  className = '',
  iconSize = 16,
}: {
  className?: string;
  iconSize?: number;
}) {
  const { ui } = useI18n();
  const { openSettings } = useSettingsModal();

  return (
    <button
      type="button"
      data-settings-btn="true"
      title={ui.common.settings}
      aria-label={ui.common.settings}
      onClick={(e) => {
        e.stopPropagation();
        openSettings();
      }}
      className={`touch-safe-button flex shrink-0 cursor-pointer items-center justify-center border-[1.5px] border-[#181A1F] bg-[#FFFDF8] text-[#181A1F] transition-colors hover:bg-[#181A1F] hover:text-[#F0BE00] ${
        className || 'h-8 w-8'
      }`}
    >
      <Settings size={iconSize} strokeWidth={2.4} />
    </button>
  );
}
