import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { CropMarks } from './EditorialDecor';
import { OrnateModalShell, OrnatePlaqueButton } from './GameArtUI';

export function RunEndScreen({
  run,
  onRestart,
  onHome,
}: {
  run: RunState;
  onRestart: () => void;
  onHome: () => void;
}) {
  const { ui, tCharacter } = useI18n();
  const victory = run.phase === 'victory';
  const char = tCharacter(run.characterId);
  const floorStr = String(run.floor).padStart(2, '0');
  const actNum = run.act ?? 1;
  const actDef = getActDef(actNum);

  return (
    <div className="ark-surface relative flex min-h-screen w-full items-center justify-center p-6">
      <CropMarks />

      <div className="animate-fade-in-up relative z-20 w-full max-w-2xl">
        <OrnateModalShell className="items-center p-9 text-center md:p-12">
          <div
            className="font-mono-ui px-3 py-1 text-[10px] font-bold tracking-[0.24em]"
            style={{
              backgroundColor: victory ? '#F0BE00' : '#E04832',
              color: victory ? '#181A1F' : '#FFFDF8',
            }}
          >
            {victory ? ui.runEnd.victoryBanner : ui.runEnd.defeatBanner}
          </div>
          <h2 className="mt-3 text-[36px] font-black tracking-[0.08em] text-[#181A1F] md:text-[40px]">
            {victory ? ui.runEnd.victoryTitle : ui.runEnd.defeatTitle}
          </h2>
          <div
            className="mt-3 h-[4px] w-16"
            style={{ backgroundColor: victory ? '#2563EB' : '#E04832' }}
          />

          <div className="ark-chamfer-sm mt-6 h-24 w-24 overflow-hidden border-[2px] border-[#181A1F] bg-[#EFE8D5]">
            <img
              src={char.sprite}
              alt={char.name}
              className="h-full w-full object-cover object-top"
            />
          </div>
          <p className="mt-3 text-sm font-medium text-[#4A4F5A]">
            {victory
              ? ui.runEnd.victoryBody(char.name)
              : ui.runEnd.defeatBody(char.name, floorStr)}
          </p>

          <div className="mt-7 grid w-full grid-cols-2 gap-3 border-y border-[#181A1F]/16 py-5 sm:grid-cols-4">
            <div className="bg-[#F5EFE0] py-3">
              <div className="font-mono-ui text-[10px] font-semibold text-[#5B606B]">
                {ui.runEnd.statRounds}
              </div>
              <div className="font-display mt-1 text-lg font-bold text-[#181A1F]">
                A{actNum}/{TOTAL_ACTS} · {run.floor}/{TOTAL_FLOORS}
              </div>
              <div
                className="mt-0.5 font-mono-ui text-[9px] font-bold"
                style={{ color: actDef.accentColor }}
              >
                {actDef.shortLabel}
              </div>
            </div>
            <div className="bg-[#F5EFE0] py-3">
              <div className="font-mono-ui text-[10px] font-semibold text-[#5B606B]">
                {ui.runEnd.statCardsPlayed}
              </div>
              <div className="font-display mt-1 text-xl font-bold text-[#181A1F]">
                {run.stats.cardsPlayed}
              </div>
            </div>
            <div className="bg-[#F5EFE0] py-3">
              <div className="font-mono-ui text-[10px] font-semibold text-[#5B606B]">
                {ui.runEnd.statEnemies}
              </div>
              <div className="font-display mt-1 text-xl font-bold text-[#181A1F]">
                {run.stats.enemiesDefeated}
              </div>
            </div>
            <div className="bg-[#F5EFE0] py-3">
              <div className="font-mono-ui text-[10px] font-semibold text-[#5B606B]">
                {ui.runEnd.statDamage}
              </div>
              <div className="font-display mt-1 text-xl font-bold text-[#181A1F]">
                {run.stats.damageDealt}
              </div>
            </div>
          </div>

          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <OrnatePlaqueButton
              variant={victory ? 'primary' : 'danger'}
              onClick={onRestart}
              className="px-7 py-3"
            >
              {ui.runEnd.restartBtn}
            </OrnatePlaqueButton>
            <OrnatePlaqueButton variant="secondary" onClick={onHome} className="px-7 py-3">
              {ui.common.returnHome}
            </OrnatePlaqueButton>
          </div>
        </OrnateModalShell>
      </div>
    </div>
  );
}
