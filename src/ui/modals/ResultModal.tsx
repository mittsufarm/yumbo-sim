import { ArrowRight, List, RotateCcw, Star } from 'lucide-react';
import { getMissionById, MISSIONS } from '../../config/missions';
import { useGameStore } from '../../stores/useGameStore';

export function ResultModal() {
  const lastResult = useGameStore((s) => s.lastResult);
  const retryMission = useGameStore((s) => s.retryMission);
  const startMission = useGameStore((s) => s.startMission);
  const returnToMenu = useGameStore((s) => s.returnToMenu);

  if (!lastResult) return null;

  const mission = getMissionById(lastResult.missionId);
  const currentIndex = MISSIONS.findIndex((m) => m.id === mission.id);
  const nextMission =
    currentIndex >= 0 && currentIndex + 1 < MISSIONS.length ? MISSIONS[currentIndex + 1] : null;

  return (
    <div className="fixed inset-0 z-30 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/15 bg-slate-900 p-6 shadow-2xl text-center space-y-4">
        <div>
          <span
            className={`inline-block rounded-full px-3 py-0.5 text-xs font-extrabold ${
              lastResult.cleared
                ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/40'
                : 'bg-rose-500/20 text-rose-300 border border-rose-400/40'
            }`}
          >
            {lastResult.cleared ? 'MISSION COMPLETE' : 'TIME UP'}
          </span>
          <h2 className="mt-2 text-2xl font-black text-white">
            {lastResult.cleared ? 'ミッション達成！' : '時間切れ...'}
          </h2>
          <p className="text-xs text-slate-400 mt-0.5">{mission.title}</p>
        </div>

        {/* Stars */}
        <div className="flex items-center justify-center gap-3 py-1">
          {[1, 2, 3].map((n) => (
            <Star
              key={n}
              className={`h-10 w-10 transition-transform ${
                n <= lastResult.stars
                  ? 'text-amber-400 fill-amber-400 scale-110 drop-shadow-[0_0_10px_rgba(251,191,36,0.5)]'
                  : 'text-slate-700'
              }`}
            />
          ))}
        </div>

        {/* Breakdown */}
        <div className="rounded-xl border border-white/10 bg-slate-950/60 p-3.5 text-xs space-y-2">
          <div className="flex justify-between">
            <span className="text-slate-400">クリアタイム</span>
            <span className="font-bold text-white">
              {lastResult.clearTimeSeconds.toFixed(1)} 秒
              <span className="text-slate-500 ml-1">
                (★目標 {mission.targetTimeForStar}s)
              </span>
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-slate-400">設備接触回数</span>
            <span className="font-bold text-white">
              {lastResult.collisionCount} 回
              <span className="text-slate-500 ml-1">
                (★許容 {mission.maxCollisionsForStar}回)
              </span>
            </span>
          </div>
          <div className="flex justify-between border-t border-white/10 pt-2">
            <span className="text-slate-300 font-bold">総合スコア</span>
            <span className="font-black text-amber-400 text-sm">
              {lastResult.score.toLocaleString()} pts
              {lastResult.isNewBest && (
                <span className="ml-2 rounded bg-amber-500 px-1.5 py-0.5 text-[10px] text-slate-950">
                  NEW BEST
                </span>
              )}
            </span>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-wrap gap-2.5 pt-1">
          {lastResult.cleared && nextMission && (
            <button
              type="button"
              onClick={() => startMission(nextMission.id)}
              className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-500 py-2.5 px-4 text-sm font-extrabold text-slate-950 hover:bg-amber-400 transition"
            >
              次の現場へ
              <ArrowRight className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={retryMission}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-slate-800 py-2.5 px-4 text-sm font-bold text-white hover:bg-slate-700 transition"
          >
            <RotateCcw className="h-4 w-4" />
            リトライ
          </button>
          <button
            type="button"
            onClick={() => returnToMenu('stage_select')}
            className="flex items-center justify-center gap-1.5 rounded-xl border border-white/10 bg-slate-950 py-2.5 px-4 text-xs font-bold text-slate-300 hover:bg-slate-800 transition"
          >
            <List className="h-4 w-4" />
            一覧
          </button>
        </div>
      </div>
    </div>
  );
}
