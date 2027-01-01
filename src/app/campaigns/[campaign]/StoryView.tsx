"use client";

import Link from "next/link";
import { findMission, findStory } from "@/campaign";
import { canPlay, chapterCompletedCount, chaptersDone, isChapterComplete, nextMission, type StoryProgress } from "@/campaign/progress";
import { effectiveImage } from "@/campaign/art";
import { chapterId, chapterTitle, type ChapterSlot, type StoryDef } from "@/campaign/stories";
import { useStoryProgress } from "../../_client/campaignStore";
import { unlockAudio } from "../../_client/cues";
import { PageHeader } from "../../_client/Modal";
import { t } from "../../_client/strings";

/**
 * A story (REGENESIS): its chapters in order. A playable chapter is a picture card that opens its missions; a chapter still to come is
 * shown in its place, locked, so the whole story can be seen from the start. CONTINUE goes straight to the next mission.
 */
function ChapterCard({ story, slot, n, progress, ready }: { story: StoryDef; slot: ChapterSlot; n: number; progress: StoryProgress; ready: boolean }) {
  const S = t().campaign;
  // A chapter whose first mission is still locked shows its name only: what it is about would tell how the chapter before it ends.
  const locked = slot.kind === "playable" && !slot.campaign.missions.some((m) => canPlay(story, progress, slot.campaign.id, m.id));
  if (slot.kind === "planned" || locked) {
    const title = chapterTitle(slot);
    return (
      <div className="campcard chaptercard" data-locked="true" aria-label={`${S.chapter(n)}: ${title}. ${S.chapterLocked}`}>
        <span className="campcard-body" aria-hidden="true">
          <span className="chaptercard-top"><span className="cine-k">{S.chapter(n)}</span><span className="campchip" data-state="locked">🔒 {S.chapterLocked}</span></span>
          <b className="campcard-title">{title}</b>
        </span>
      </div>
    );
  }
  const c = slot.campaign;
  const done = chapterCompletedCount(c, progress);
  const complete = isChapterComplete(c, progress);
  const started = ready && c.missions.some((m) => (progress.chapters[c.id]?.missions[m.id]?.attempts ?? 0) > 0 || progress.chapters[c.id]?.missions[m.id]?.completed);
  const state = complete ? S.completed : started ? S.inProgress : S.notStarted;
  return (
    <Link className="campcard chaptercard" href={`/campaigns/${c.id}`} data-complete={complete || undefined} aria-label={`${S.chapter(n)}: ${c.title}. ${S.missions(done, c.missions.length)}. ${state}`}>
      <span className="campcard-bg" aria-hidden="true" style={{ backgroundImage: `url(${effectiveImage(c.cover, c.coverArt)})`, backgroundPosition: c.coverPosition }} />
      <span className="campcard-body" aria-hidden="true">
        <span className="chaptercard-top"><span className="cine-k">{S.chapter(n)}</span><span className="campchip" data-state={state}>{state}</span></span>
        <b className="campcard-title">{c.title}</b>
        <span className="campcard-desc">{c.description}</span>
        <span className="campbar"><span className="campbar-track">{c.missions.map((m, i) => <i key={m.id} data-on={i < done || undefined} />)}</span><span className="campbar-n">{S.missions(done, c.missions.length)}</span></span>
      </span>
    </Link>
  );
}

export default function StoryView({ id }: { id: string }) {
  const story = findStory(id)!;
  const S = t().campaign;
  const { progress, ready } = useStoryProgress(story);
  const chapters = chaptersDone(story, progress);
  const next = ready ? nextMission(story, progress) : null;
  const nextDef = next ? findMission({ id: next.chapterId, mission: next.missionId }) : null;
  return (
    <main className="page camp">
      <PageHeader title={story.title} href="/campaigns" />
      <div className="camphero">
        <div className="camphero-bg" aria-hidden="true" style={{ backgroundImage: `url(${story.cover})`, backgroundPosition: story.coverPosition }} />
        <p className="camphero-desc">{story.description}</p>
        <span className="campbar-n">{S.chaptersDone(chapters.done, chapters.total)}</span>
      </div>
      {ready && progress.started && nextDef && next && (
        <Link className="btn cta camp-cta big campcontinue" href={`/campaigns/${next.chapterId}?mission=${next.missionId}`} onClick={() => unlockAudio()}>
          <b>{S.continue}</b>
          <span>{S.mission(nextDef.mission.id)} · {nextDef.mission.title}</span>
        </Link>
      )}
      <div className="camplist">
        {story.chapters.map((slot, i) => <ChapterCard key={chapterId(slot)} story={story} slot={slot} n={i + 1} progress={progress} ready={ready} />)}
      </div>
    </main>
  );
}
