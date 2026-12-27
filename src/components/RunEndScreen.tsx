import { getActDef, TOTAL_ACTS } from '../engine/data/acts';
import { TOTAL_FLOORS } from '../engine/map';
import type { RunState } from '../engine/types';
import { useI18n } from '../i18n';
import { useViewportSize } from '../ui/useViewportSize';
import { PORTRAIT_CROP } from './ArkShapes';
import { CropMarks } from './EditorialDecor';
import { FitStage } from './FitStage';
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
  const { isCompact, isCompactLandscape } = useViewportSize();
  const victory = run.phase === 'victory';
  const char = tCharacter(run.characterId);
  const crop = PORTRAIT_CROP[char.id];
  const floorStr = String(run.floor).padStart(2, '0');
  const actNum = run.act ?? 1;
  const actDef = getActDef(actNum);

  if (!isCompact) {
    return (
      <div
        data-screen="run-end"
        className="ark-surface relative flex h-full min-h-0 w-full flex-1 items-center justify-center p-6"
      >
        <CropMarks />

        <div className="flex h-full w-full items-center justify-center">
          <div className="animate-fade-in-up flex max-h-full w-full max-w-2xl flex-col justify-center">
            <OrnateModalShell className="shrink-0 items-center p-9 text-center md:p-12">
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
      </div>
    );
  }

  const secondaryStats = [
    { label: ui.runEnd.statCardsPlayed, value: run.stats.cardsPlayed },
    { label: ui.runEnd.statEnemies, value: run.stats.enemiesDefeated },
    { label: ui.runEnd.statDamage, value: run.stats.damageDealt },
  ];

  const renderBanner = () => (
    <div
      className="max-w-full px-2.5 py-1 font-mono-ui text-[9.5px] font-bold tracking-[0.2em]"
      style={{
        backgroundColor: victory ? '#F0BE00' : '#E04832',
        color: victory ? '#181A1F' : '#FFFDF8',
      }}
    >
      {victory ? ui.runEnd.victoryBanner : ui.runEnd.defeatBanner}
    </div>
  );

  const renderHeading = (titleClass: string) => (
    <>
      <h2
        className={`mt-2 font-black tracking-[0.08em] text-[#181A1F] ${titleClass}`}
      >
        {victory ? ui.runEnd.victoryTitle : ui.runEnd.defeatTitle}
      </h2>
      <div
        className="mx-auto mt-2 h-[3px] w-14"
        style={{ backgroundColor: victory ? '#2563EB' : '#E04832' }}
      />
    </>
  );

  const renderStats = (layout: 'four' | 'grid2') => {
    const four = layout === 'four';
    return (
      <div
        className={`grid w-full items-stretch border-y border-[#181A1F]/16 ${
          four
            ? 'mt-3 grid-cols-4 gap-1.5 py-2'
            : 'grid-cols-2 gap-1.5 py-2'
        }`}
      >
        <div className="flex min-w-0 flex-col items-center justify-center bg-[#F5EFE0] px-0.5 py-1.5 text-center">
          <div className="max-w-full font-mono-ui text-[9px] font-semibold leading-[1.15] text-[#5B606B]">
            {ui.runEnd.statRounds}
          </div>
          <div
            className={`mt-0.5 max-w-full font-mono-ui font-bold leading-tight whitespace-nowrap text-[#181A1F] ${
              four ? 'text-[9px]' : 'text-[11px]'
            }`}
          >
            A{actNum}/{TOTAL_ACTS} · {run.floor}/{TOTAL_FLOORS}
          </div>
          <div
            className="mt-0.5 max-w-full truncate font-mono-ui text-[8px] font-bold leading-tight"
            style={{ color: actDef.accentColor }}
          >
            {actDef.shortLabel}
          </div>
        </div>
        {secondaryStats.map((s) => (
          <div
            key={s.label}
            className="flex min-w-0 flex-col items-center justify-center bg-[#F5EFE0] px-0.5 py-1.5 text-center"
          >
            <div className="max-w-full font-mono-ui text-[9px] font-semibold leading-[1.15] text-[#5B606B]">
              {s.label}
            </div>
            <div className="font-display mt-0.5 text-[13px] font-bold leading-tight text-[#181A1F]">
              {s.value}
            </div>
          </div>
        ))}
      </div>
    );
  };

  const renderButtons = (buttonHeight: string) => (
    <div className="mt-3 flex w-full flex-nowrap gap-2">
      <OrnatePlaqueButton
        variant={victory ? 'primary' : 'danger'}
        onClick={onRestart}
        className={`${buttonHeight} flex-1 px-0 py-0`}
        contentClassName="flex h-full w-full items-center justify-center whitespace-nowrap px-2 text-xs font-black tracking-[0.03em]"
      >
        {ui.runEnd.restartBtn}
      </OrnatePlaqueButton>
      <OrnatePlaqueButton
        variant="secondary"
        onClick={onHome}
        className={`${buttonHeight} flex-1 px-0 py-0`}
        contentClassName="flex h-full w-full items-center justify-center whitespace-nowrap px-2 text-xs font-black tracking-[0.03em]"
      >
        {ui.common.returnHome}
      </OrnatePlaqueButton>
    </div>
  );

  return (
    <div
      data-screen="run-end"
      className="ark-surface relative flex h-full min-h-0 w-full flex-1 flex-col overflow-hidden select-none"
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img
          src="/assets/bg/arena_sky_atrium.webp"
          alt=""
          draggable={false}
          className="absolute inset-0 h-full w-full object-cover opacity-[0.12]"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              'radial-gradient(circle at 50% 46%, rgba(250,246,236,0.8) 0%, rgba(250,246,236,0.95) 74%)',
          }}
        />
        <div className="absolute -left-14 top-24 h-36 w-36 -rotate-12 border-[8px] border-[#F0BE00]/12" />
        <div className="absolute -right-12 bottom-24 h-40 w-40 rotate-45 border border-[#181A1F]/10" />
      </div>
      <CropMarks />

      <main className="relative z-20 min-h-0 w-full flex-1 overflow-hidden p-3 sm:p-3">
        <FitStage
          enabled
          maxWidth={isCompactLandscape ? 860 : 420}
          className="min-h-0 flex-1"
        >
          <OrnateModalShell className="w-full">
            {isCompactLandscape ? (
              <div className="flex w-full flex-col items-center p-3 text-center sm:p-4">
                <div className="flex w-full flex-nowrap items-center gap-3">
                  <div className="flex w-[42%] shrink-0 flex-col items-center text-center">
                    {renderBanner()}
                    {renderHeading('text-[22px] leading-tight')}
                    <div className="ark-chamfer-sm mx-auto mt-2.5 h-16 w-16 overflow-hidden border-2 border-[#181A1F] bg-[#EFE8D5]">
                      <img
                        src={char.sprite}
                        alt={char.name}
                        className="h-full w-full object-cover"
                        style={{
                          objectPosition: crop?.chipOrigin,
                          transform: `scale(${crop?.chipScale ?? 1})`,
                          transformOrigin: crop?.chipOrigin,
                        }}
                      />
                    </div>
                    <p className="mt-2 text-xs leading-snug font-medium text-[#4A4F5A]">
                      {victory
                        ? ui.runEnd.victoryBody(char.name)
                        : ui.runEnd.defeatBody(char.name, floorStr)}
                    </p>
                  </div>
                  <div className="flex min-w-0 flex-1 flex-col items-center text-center">
                    {renderStats('grid2')}
                    {renderButtons('h-10')}
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex w-full flex-col items-center p-3 text-center sm:p-4">
                {renderBanner()}
                {renderHeading('text-[26px] leading-tight')}
                <div className="ark-chamfer-sm mx-auto mt-3 h-16 w-16 overflow-hidden border-2 border-[#181A1F] bg-[#EFE8D5] sm:h-20 sm:w-20">
                  <img
                    src={char.sprite}
                    alt={char.name}
                    className="h-full w-full object-cover"
                    style={{
                      objectPosition: crop?.chipOrigin,
                      transform: `scale(${crop?.chipScale ?? 1})`,
                      transformOrigin: crop?.chipOrigin,
                    }}
                  />
                </div>
                <p className="mt-2 text-xs leading-snug font-medium text-[#4A4F5A]">
                  {victory
                    ? ui.runEnd.victoryBody(char.name)
                    : ui.runEnd.defeatBody(char.name, floorStr)}
                </p>
                {renderStats('four')}
                {renderButtons('h-11')}
              </div>
            )}
          </OrnateModalShell>
        </FitStage>
      </main>
    </div>
  );
}
