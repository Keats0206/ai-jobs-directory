import Link from 'next/link';
import type { Job } from './jobs';
import { hourlyMax, byPay, type TrainingField } from './training-jobs';
import type { FaqItem } from '@/components/faq-section';

/**
 * Editorial guides for the highest-demand field pages. Each guide sits under the role list on
 * /ai-training-jobs/[field] and computes every figure from that field's live listings, so the
 * prose stays true after each daily refresh. Sourced claims link to the reporting they rest on.
 */
export interface FieldGuide {
  heading: string;
  Body: (props: { field: TrainingField }) => React.ReactNode;
  faqs: (field: TrainingField) => FaqItem[];
}

const SOURCES = {
  BLOOMBERG: 'https://www.bloomberg.com/news/articles/2026-10-16/ai-training-jobs-are-attracting-doctors-lawyers-and-engineers',
  PYMNTS: 'https://www.pymnts.com/news/artificial-intelligence/2026/ai-labs-pay-lawyers-400-an-hour-to-train-models/',
  MERCOR_LEGAL: 'https://work.mercor.com/jobs/list_AAABmKp5u6OLRyAhur1NUaEr/legal-expert',
  MICRO1_EXPERTS: 'https://micro1.ai/experts',
  ABA_512: 'https://www.americanbar.org/news/abanews/aba-news-archives/2024/07/aba-issues-first-ethics-guidance-ai-tools/',
};

const ext = (href: string, label: React.ReactNode) =>
  <a href={href} target="_blank" rel="noreferrer" className="underline underline-offset-4">{label}</a>;
const jobLink = (job: Job) =>
  <Link href={`/jobs/${job.slug}`} className="underline decoration-border underline-offset-4 hover:decoration-foreground">{job.title}</Link>;

const pct = (values: number[], p: number) => {
  const sorted = values.filter(Boolean).sort((a, b) => a - b);
  return sorted.length ? sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * p))] : 0;
};
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

function Table({ head, rows }: { head: string[]; rows: React.ReactNode[][] }) {
  return (
    <div className="my-6 overflow-x-auto">
      <table className="w-full min-w-[28rem] border-t border-border text-left text-sm">
        <thead className="text-muted-foreground">
          <tr className="border-b border-border">
            {head.map((cell, i) => <th key={cell} className={`py-2.5 pr-4 font-medium ${i ? 'text-right' : ''}`}>{cell}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-b border-border">
              {row.map((cell, i) => <td key={i} className={`py-2.5 pr-4 ${i ? 'text-right tabular-nums' : ''}`}>{cell}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Law                                                                 */
/* ------------------------------------------------------------------ */

/** Practice areas matched on the role title; anything unmatched counts as a general legal expert role. */
const PRACTICE_AREAS: { label: string; match: RegExp }[] = [
  { label: 'Litigation & disputes', match: /litigat|trial|dispute|arbitrat/i },
  { label: 'Corporate, M&A & finance', match: /corporate|m&a|venture|private equity|capital markets|securities|fund|structured finance|banking/i },
  { label: 'Regulatory & compliance', match: /regulat|compliance|fda|antitrust|product safety|risk/i },
  { label: 'IP & patents', match: /patent|intellectual|trademark|\bIP\b/i },
  { label: 'Tax', match: /\btax/i },
  { label: 'Employment', match: /employ|labou?r/i },
  { label: 'In-house & general counsel', match: /in-house|general counsel|senior counsel/i },
];

const NON_US = /\bUK\b|Germany|France|Spain|Japan|Korea|Australia|worldwide|global/i;
const roleText = (job: Job) => `${job.title} ${job.location}`;
const isParalegalOpen = (job: Job) => /paralegal/i.test(roleText(job));
const isInternational = (job: Job) => (job.applicant_countries || []).some((c) => c !== 'United States') || NON_US.test(roleText(job));
const isUsOnly = (job: Job) => {
  if (isInternational(job)) return false;
  const countries = job.applicant_countries || [];
  return (countries.length === 1 && countries[0] === 'United States') || /\bU\.?S\.?\b|United States/.test(roleText(job));
};

function lawStats(field: TrainingField) {
  const jobs = field.jobs;
  const tops = jobs.map(hourlyMax).filter(Boolean);
  const lows = jobs.map((job) => job.hourly_min || 0).filter(Boolean);
  const platform = (source: string) => {
    const list = jobs.filter((job) => job.source === source);
    return { count: list.length, median: pct(list.map(hourlyMax), 0.5), top: Math.max(0, ...list.map(hourlyMax)) };
  };
  const areas = PRACTICE_AREAS.map(({ label, match }) => {
    const list = jobs.filter((job) => match.test(job.title)).sort(byPay);
    return { label, count: list.length, median: pct(list.map(hourlyMax), 0.5), best: list[0] };
  }).filter((area) => area.count > 0).sort((a, b) => b.median - a.median || b.count - a.count);
  return {
    total: jobs.length,
    medianTop: pct(tops, 0.5),
    p25Top: pct(tops, 0.25),
    p75Top: pct(tops, 0.75),
    medianLow: pct(lows, 0.5),
    topRate: field.topRate,
    atTop: jobs.filter((job) => hourlyMax(job) === field.topRate),
    micro1: platform('micro1'),
    mercor: platform('mercor'),
    areas,
    paralegal: jobs.filter(isParalegalOpen),
    usOnly: jobs.filter(isUsOnly).length,
    international: jobs.filter(isInternational).length,
    intlBySource: (source: string) => jobs.filter((job) => job.source === source && isInternational(job)).length,
    contract: jobs.filter((job) => /contract|part-time/i.test(job.job_type || '')).length,
  };
}

function LawGuide({ field }: { field: TrainingField }) {
  const s = lawStats(field);
  return (
    <>
      <p>
        <strong>
          AI labs pay lawyers to write hard legal problems, grade the answers their models give, and build the rubrics those answers are scored
          against.
        </strong>{' '}
        Across the {s.total} legal roles open on micro1 and Mercor right now, the top of the advertised range has a median of ${s.medianTop}/hr, and
        the bottom of the range has a median of ${s.medianLow}/hr. The ${s.topRate}/hr headline figure is real, but it applies to{' '}
        {plural(s.atTop.length, 'listing')} for specific senior specialties. Most work pays between ${s.p25Top} and ${s.p75Top}/hr at the top of the range.
      </p>
      <p>
        This guide covers what the work involves, which practice areas pay most, how the two platforms compare, how to get through screening,
        and the professional-conduct questions to settle before you take a contract.
      </p>

      <h2>What lawyers actually do in AI training work</h2>
      <p>
        Models already know black-letter law. They fail where a junior associate would: missing the controlling exception, misreading procedural
        posture, or citing a case that does not support the proposition. Labs hire practising lawyers to find and fix those failures. The work
        usually falls into three tasks:
      </p>
      <ul>
        <li>
          <strong>Writing problems.</strong> You draft a realistic, hard question in your practice area along with a reference answer, the kind
          of issue that separates a competent answer from a merely plausible one.
        </li>
        <li>
          <strong>Grading model output.</strong> You review legal work a model has drafted, such as a memo, a contract clause or a research
          answer. You check whether each citation supports the point it is offered for, and flag where the model{' '}
          {ext(SOURCES.MERCOR_LEGAL, '“states the law correctly and would still lose”')}.
        </li>
        <li>
          <strong>Building rubrics.</strong> You turn your judgment into explicit, gradable criteria, so the lab can score thousands of model
          answers consistently.
        </li>
      </ul>
      <p>
        It is closer to writing a law school exam and its model answer than to document review, which is why it pays like expert work rather
        than review work.
      </p>

      <h2>Pay by practice area</h2>
      <p>Median top-of-range hourly rate for open roles, grouped by the practice area named in the role title:</p>
      <Table
        head={['Practice area', 'Open roles', 'Median top rate', 'Best-paying role']}
        rows={s.areas.map((area) => [area.label, area.count, `$${area.median}/hr`, area.best ? jobLink(area.best) : '—'])}
      />
      <p>
        Specialists earn the most.{s.areas.length > 1 && <> Right now {s.areas[0].label} and {s.areas[1].label} roles lead,</>}{' '}
        and named specialty listings generally pay more than general “legal expert” pools, because labs need problems a generalist could not
        write. If you have a specialty, apply to the listing that names it rather than to a general pool.
      </p>

      <h2>micro1 vs Mercor for lawyers</h2>
      <Table
        head={['', 'micro1', 'Mercor']}
        rows={[
          ['Open legal roles', s.micro1.count, s.mercor.count],
          ['Median top rate', s.micro1.median ? `$${s.micro1.median}/hr` : '—', s.mercor.median ? `$${s.mercor.median}/hr` : '—'],
          ['Highest listed rate', s.micro1.top ? `$${s.micro1.top}/hr` : '—', s.mercor.top ? `$${s.mercor.top}/hr` : '—'],
          ['Screening', 'AI interview on your background', 'Résumé, then a ~20-minute AI interview'],
          ['Engagement', 'Independent contractor', 'Independent contractor, paid weekly via Stripe or Wise'],
        ]}
      />
      <p>
        {s.micro1.count >= s.mercor.count ? 'micro1 has more legal listings' : 'Mercor has more legal listings'}, and micro1’s are split more finely by
        practice area. Mercor runs broader talent pools with a narrower pay band
        {s.intlBySource('mercor') > s.intlBySource('micro1') ? ', and more of its roles are open outside the US' : ''}. Applying to both costs nothing. Sources:{' '}
        {ext(SOURCES.MICRO1_EXPERTS, 'micro1’s expert page')}, {ext(SOURCES.MERCOR_LEGAL, 'Mercor’s legal expert listing')}.
      </p>

      <h2>Who qualifies</h2>
      <ul>
        <li>
          <strong>Most roles want a JD and practice experience.</strong> Senior and specialist listings usually ask for bar admission and years in
          the practice area they name.
        </li>
        <li>
          <strong>Not every role needs a licence.</strong> {s.paralegal.length > 0
            ? <>{plural(s.paralegal.length, 'open role')} {s.paralegal.length === 1 ? 'is' : 'are'} open to paralegals with US legal experience, and Mercor’s legal pool also takes compliance and policy professionals.</>
            : <>Mercor’s legal pool also takes paralegals and compliance and policy professionals.</>}
        </li>
        <li>
          <strong>Jurisdiction matters.</strong> About {s.usOnly} of the {s.total} roles are explicitly limited to US-qualified lawyers, and{' '}
          {s.international} {s.international === 1 ? 'is' : 'are'} open in other countries, including the UK, Germany, France, Spain, Japan, South
          Korea and Australia. Labs want local-law expertise in those markets too.
        </li>
      </ul>

      <h2>How to get hired</h2>
      <ol>
        <li>Pick the listing that matches your practice area. A specialist listing pays more and screens for exactly what you know.</li>
        <li>Lead your résumé with the matters you have handled, not your title. Reviewers look for depth in one area.</li>
        <li>
          Prepare for the AI interview as you would for a partner asking you to walk through a hard matter: the issue, the controlling
          authority, the counter-argument, and why you would advise the way you did.
        </li>
        <li>
          Expect a wait. Mercor says project invitations can arrive{' '}
          {ext(SOURCES.MERCOR_LEGAL, 'within a week or several months')}, and acceptance into a pool does not guarantee hours.
        </li>
      </ol>

      <h2>Professional conduct: settle these first</h2>
      <p>
        This work is not practising law for a client, but your professional obligations still follow you. We have not found a state bar opinion
        that addresses AI training work directly. The {ext(SOURCES.ABA_512, 'ABA’s Formal Opinion 512')} (July 2024) covers lawyers <em>using</em>{' '}
        generative AI, not training it. Until one does, the existing rules point to a few clear lines:
      </p>
      <ul>
        <li>
          <strong>Keep client information out of it, completely.</strong> Platforms ask for problems drawn from the kind of matters you have
          worked on. Build them as genuine hypotheticals. Change facts, parties and figures until nothing traces back to a client. Your
          confidentiality duties to current and former clients (Model Rules 1.6 and 1.9) do not stop at the training-data pipeline.
        </li>
        <li>
          <strong>Check your employer’s outside-work policy.</strong> Many firms and legal departments require approval for paid outside
          activity. Get it in writing before you start.
        </li>
        <li>
          <strong>Read the confidentiality agreement.</strong> Platform contracts typically restrict what you can say about the projects and the
          labs behind them. Know what you are signing.
        </li>
        <li>
          <strong>Plan for contractor taxes.</strong> You are paid as an independent contractor, so nothing is withheld. In the US, set aside for
          income and self-employment tax.
        </li>
      </ul>
      <p className="text-sm text-muted-foreground">This is general information, not legal or ethics advice. Check your jurisdiction’s rules.</p>

      <h2>The downsides</h2>
      <ul>
        <li>
          <strong>Hours are irregular.</strong> Projects can be extended, shortened or ended early. Bloomberg reported that work can dry up for
          weeks between assignments, and that Mercor told it its workers average $110/hr but it has no data on what share of tasks pay that rate
          ({ext(SOURCES.BLOOMBERG, 'Bloomberg')}, via {ext(SOURCES.PYMNTS, 'PYMNTS, October 2026')}).
        </li>
        <li>
          <strong>Data security.</strong> Mercor faced several class actions in April 2026 over a data breach, according to the same reporting.
          Share only what an application needs.
        </li>
        <li>
          <strong>Scams copy these listings.</strong> Legitimate platforms never charge you to apply or ask for bank details before a contract.
          Apply only through micro1.ai or mercor.com links.
        </li>
      </ul>

      <h2>Is it worth it?</h2>
      <p>
        For a specialist with a few free evenings a week, often yes. Typical listings run ${s.medianLow}–${s.medianTop}/hr, the work is remote,
        and you choose your hours. Treat it as variable side income, not a salary: apply to the listing that names your specialty, keep
        client information out of every task, and expect gaps between projects.
      </p>
    </>
  );
}

const lawFaqs = (field: TrainingField): FaqItem[] => {
  const s = lawStats(field);
  return [
    {
      question: 'Do you need to be a licensed attorney to do legal AI training work?',
      answer: `For most roles, yes: listings typically ask for a JD, bar admission and practice experience in a named area. ${s.paralegal.length ? `${s.paralegal.length} open ${s.paralegal.length === 1 ? 'role is' : 'roles are'} open to paralegals with US legal experience, and ` : ''}Mercor’s legal pool also takes compliance and policy professionals.`,
    },
    {
      question: 'Is it ethical for a practising lawyer to train AI models?',
      answer: 'Generally yes, provided no client information is used. Write problems as genuine hypotheticals so nothing traces back to a current or former client (Model Rules 1.6 and 1.9), get your employer’s approval for paid outside work, and read the platform’s confidentiality agreement. No state bar has yet issued an opinion specific to this work.',
    },
    {
      question: 'How do lawyers get hired for AI training jobs?',
      answer: 'Apply to the micro1 or Mercor listing that names your practice area, then complete a short AI interview about your background (about 20 minutes on Mercor). Project invitations can take from a week to several months, and joining a pool does not guarantee hours.',
    },
    {
      question: 'How many hours a week is legal AI training work?',
      answer: `It varies by project. ${s.contract} of the ${s.total} open roles are contract or part-time, usually with flexible hours. Projects can be extended or end early, and work can pause for weeks between assignments.`,
    },
  ];
};

/* ------------------------------------------------------------------ */
/* Shared helpers for the medicine and finance guides                  */
/* ------------------------------------------------------------------ */

const EXTRA_SOURCES = {
  CNN_MERCOR: 'https://ktvz.com/money/cnn-business-consumer/2026/02/17/this-doctor-is-training-ai-to-do-her-job-and-its-a-booming-business/',
  MERCOR_PHYSICIAN_NETWORK: 'https://work.mercor.com/jobs/list_AAABnJzK0z1CNefOyERAAb9m/physician-talent-network',
  MERCOR_MEDICAL_EXPERT: 'https://work.mercor.com/m/4R435457',
  MERCOR_FINANCE_EXPERT: 'https://work.mercor.com/jobs/list_AAABl_tLsrzgl--uCnJNyqfu/finance-expert',
  MERCOR_IB_STUDY: 'https://work.mercor.com/jobs/list_AAABohqRvG_8qkyx0blHU7zI/investment-banking-experts',
  MERCOR_IB_NETWORK: 'https://work.mercor.com/m/8X58R6R3',
  HHS_HIPAA: 'https://www.hhs.gov/hipaa/for-professionals/privacy/index.html',
  FINRA_3270: 'https://www.finra.org/rules-guidance/rulebooks/finra-rules/3270',
};

type AreaDef = { label: string; match: RegExp };

/** Each role lands in the first area whose pattern matches its title, so counts never double up. */
function groupByArea(jobs: Job[], defs: AreaDef[], fallbackLabel: string) {
  const buckets = new Map<string, Job[]>();
  for (const job of jobs) {
    const label = defs.find((def) => def.match.test(job.title))?.label ?? fallbackLabel;
    buckets.set(label, [...(buckets.get(label) || []), job]);
  }
  return [...buckets]
    .map(([label, list]) => ({
      label,
      count: list.length,
      median: pct(list.map(hourlyMax), 0.5),
      best: [...list].sort(byPay)[0],
    }))
    .sort((a, b) => b.median - a.median || b.count - a.count);
}

function baseStats(field: TrainingField) {
  const jobs = field.jobs;
  const tops = jobs.map(hourlyMax).filter(Boolean);
  const lows = jobs.map((job) => job.hourly_min || 0).filter(Boolean);
  const platform = (source: string) => {
    const list = jobs.filter((job) => job.source === source);
    return { count: list.length, median: pct(list.map(hourlyMax), 0.5), top: Math.max(0, ...list.map(hourlyMax)) };
  };
  return {
    total: jobs.length,
    medianTop: pct(tops, 0.5),
    p25Top: pct(tops, 0.25),
    p75Top: pct(tops, 0.75),
    medianLow: pct(lows, 0.5),
    topRate: field.topRate,
    atTop: jobs.filter((job) => hourlyMax(job) === field.topRate),
    micro1: platform('micro1'),
    mercor: platform('mercor'),
    usOnly: jobs.filter(isUsOnly).length,
    international: jobs.filter(isInternational).length,
    contract: jobs.filter((job) => /contract|part-time|task/i.test(job.job_type || '')).length,
    fullTime: jobs.filter((job) => /full-time/i.test(job.job_type || '')).length,
  };
}

const rate = (value: number) => (value ? `$${value}/hr` : '—');

/* ------------------------------------------------------------------ */
/* Medicine                                                            */
/* ------------------------------------------------------------------ */

const MEDICINE_AREAS: AreaDef[] = [
  { label: 'Surgery & procedural specialties', match: /surg|orthop|anesthes|radiolog|ophthalm|otolaryng|\bENT\b|urolog|dermatolog/i },
  { label: 'Internal medicine & subspecialties', match: /cardio|endocrin|nephro|rheumat|gastro|pulmon|oncolog|hematolog|infectious|internal|critical care|hospitalist|neurolog/i },
  { label: 'Psychiatry & behavioral health', match: /psychiatr|psycholog|therap|behavioral/i },
  { label: 'OB/GYN & pediatrics', match: /ob\/gyn|obstetric|gynecolog|pediatric/i },
  { label: 'Clinical research & prescribing', match: /trial|clinical research|prescrib|pharma|endpoint/i },
  { label: 'Nursing, pharmacy & counseling', match: /nurs|\bRN\b|pharmac|dent|counselor|medicare/i },
];

function medicineStats(field: TrainingField) {
  const base = baseStats(field);
  const areas = groupByArea(field.jobs, MEDICINE_AREAS, 'Primary care & general physician pools');
  const nonPhysician = field.jobs.filter((job) => /\bnurs|\bRN\b|pharmac|\bdental|\bdentist|counselor|medicare/i.test(job.title));
  return { ...base, areas, nonPhysician };
}

function MedicineGuide({ field }: { field: TrainingField }) {
  const s = medicineStats(field);
  return (
    <>
      <p>
        <strong>
          AI labs pay physicians to write hard clinical cases, grade the answers their models give, and turn their judgment into the rubrics
          those answers are scored against.
        </strong>{' '}
        Across the {s.total} medical roles open on micro1 and Mercor right now, the top of the advertised range has a median of ${s.medianTop}/hr,
        and the bottom of the range has a median of ${s.medianLow}/hr. The ${s.topRate}/hr headline figure applies to {plural(s.atTop.length, 'listing')},
        all in specific procedural or senior specialties. Most roles pay between ${s.p25Top} and ${s.p75Top}/hr at the top of the range.
      </p>
      <p>
        This guide covers what the work involves, which specialties pay most, how the two platforms compare, who qualifies, and the
        patient-privacy and employer questions to settle before you take a contract.
      </p>

      <h2>What physicians actually do in AI training work</h2>
      <p>
        Models can recite medical knowledge. They fail on the judgment that sits between a textbook answer and a safe one: what to rule out first,
        what a guideline leaves ambiguous, when a reasonable-sounding plan is wrong for this patient. Labs hire practising clinicians to find and
        fix those failures. As {ext(EXTRA_SOURCES.CNN_MERCOR, 'CNN reported')}, experts grade a model’s response against a rubric they have built
        with other experts in the field, and those grades are fed back to improve the model. The work usually falls into three tasks:
      </p>
      <ul>
        <li>
          <strong>Writing cases.</strong> You build a realistic clinical scenario with a reference answer, hard enough to separate a careful
          response from a merely plausible one.
        </li>
        <li>
          <strong>Grading model output.</strong> You review answers a model has produced, such as a differential, a summary or a treatment
          recommendation, and flag errors, omissions and outdated guidance.
        </li>
        <li>
          <strong>Building rubrics.</strong> You turn your judgment into explicit criteria, so the lab can score thousands of model answers the
          same way.
        </li>
      </ul>
      <p>
        This is evaluating AI output, not treating patients. It is closer to writing and marking board-style questions than to clinical
        practice, which is why it pays like expert work.
      </p>

      <h2>Pay by specialty</h2>
      <p>Median top-of-range hourly rate for open roles, grouped by the specialty named in the role title:</p>
      <Table
        head={['Specialty group', 'Open roles', 'Median top rate', 'Best-paying role']}
        rows={s.areas.map((area) => [area.label, area.count, rate(area.median), area.best ? jobLink(area.best) : '—'])}
      />
      <p>
        {s.areas.length > 1 && <>Right now {s.areas[0].label.toLowerCase()} and {s.areas[1].label.toLowerCase()} lead on pay. </>}
        Named-specialty listings generally pay more than the broad “physician” pools, because labs need cases a generalist could not write. If you
        have a specialty, apply to the listing that names it.
      </p>

      <h2>micro1 vs Mercor for physicians</h2>
      <Table
        head={['', 'micro1', 'Mercor']}
        rows={[
          ['Open medical roles', s.micro1.count, s.mercor.count],
          ['Median top rate', rate(s.micro1.median), rate(s.mercor.median)],
          ['Highest listed rate', rate(s.micro1.top), rate(s.mercor.top)],
          ['Screening', 'AI interview on your background', 'Résumé, a ~20-minute AI interview, then licence verification'],
          ['Engagement', 'Independent contractor', 'Independent contractor, paid weekly via Stripe or Wise'],
        ]}
      />
      <p>
        {s.micro1.count >= s.mercor.count ? 'micro1 lists more medical roles' : 'Mercor lists more medical roles'}. Mercor’s physician listing is a
        standing talent network: {ext(EXTRA_SOURCES.MERCOR_PHYSICIAN_NETWORK, 'once you pass the interview you become eligible for projects as they start')},
        matched on a rolling basis, so applying is not the same as having work. Applying to both costs nothing. Sources:{' '}
        {ext(EXTRA_SOURCES.MERCOR_MEDICAL_EXPERT, 'Mercor’s medical expert listing')}, {ext(SOURCES.MICRO1_EXPERTS, 'micro1’s expert page')}.
      </p>

      <h2>Who qualifies</h2>
      <ul>
        <li>
          <strong>Most physician roles want a current licence and practice experience.</strong> Mercor says it verifies your licence and background
          before adding you to the physician pool, and listings typically ask for several years of clinical experience.
        </li>
        <li>
          <strong>Not every role needs an MD.</strong> {s.nonPhysician.length > 0
            ? <>{plural(s.nonPhysician.length, 'open role')} {s.nonPhysician.length === 1 ? 'is' : 'are'} aimed at nurses, pharmacists, counselors and other health professionals, such as {jobLink(s.nonPhysician[0])}.</>
            : <>Mercor’s pool is open to clinicians in other health professions as well.</>}
        </li>
        <li>
          <strong>Location matters.</strong> About {s.usOnly} of the {s.total} roles are limited to US-based clinicians, and {s.international}{' '}
          {s.international === 1 ? 'is' : 'are'} open to applicants in other countries. Mercor’s listings also state that it cannot currently
          support H-1B or STEM OPT candidates.
        </li>
      </ul>

      <h2>How to get hired</h2>
      <ol>
        <li>Pick the listing that names your specialty. It pays more and screens for exactly what you know.</li>
        <li>Lead your résumé with clinical depth in one area, not a list of every role you have held.</li>
        <li>
          Prepare for the AI interview as you would a case presentation: the presentation, your differential, the reasoning behind your plan
          and what would change your mind.
        </li>
        <li>
          Expect a wait. Mercor says it contacts people when a project matches, and for related networks says that can be{' '}
          {ext(EXTRA_SOURCES.MERCOR_IB_NETWORK, 'within a week or several months')}.
        </li>
      </ol>

      <h2>Patient privacy and your employer: settle these first</h2>
      <ul>
        <li>
          <strong>Never use real patient information.</strong> Build every case as a genuine hypothetical with changed details. The HIPAA
          Privacy Rule restricts how identifiable health information can be used and shared
          ({ext(EXTRA_SOURCES.HHS_HIPAA, 'HHS overview')}), and a training task is not an exception. Mercor’s own listing says the work{' '}
          {ext(EXTRA_SOURCES.MERCOR_MEDICAL_EXPERT, 'will not involve confidential or proprietary information from any employer, client or institution')}.
        </li>
        <li>
          <strong>Check your employer’s outside-work policy.</strong> Hospital and group contracts often require approval or disclosure for paid
          outside activity, and some restrict work with AI companies. Get it in writing.
        </li>
        <li>
          <strong>Read the confidentiality terms.</strong> Platform contracts typically limit what you can say about projects and the labs behind
          them.
        </li>
        <li>
          <strong>Plan for contractor taxes.</strong> You are paid as an independent contractor and nothing is withheld, so set aside for income
          and self-employment tax.
        </li>
      </ul>
      <p className="text-sm text-muted-foreground">This is general information, not legal, tax or compliance advice. Check your licensing board and employer.</p>

      <h2>The downsides</h2>
      <ul>
        <li>
          <strong>Hours are irregular.</strong> Projects start on short notice, run for a while and end. Talent-network membership does not
          guarantee hours.
        </li>
        <li>
          <strong>Some roles are not hourly contracts.</strong> {s.fullTime > 0 ? `${plural(s.fullTime, 'open role')} ${s.fullTime === 1 ? 'is' : 'are'} full-time, ` : ''}and a few
          pay per task or a flat research fee, so compare the pay line before you apply.
        </li>
        <li>
          <strong>Scams copy these listings.</strong> Legitimate platforms never charge you to apply or ask for bank details before a contract.
          Apply only through micro1.ai or mercor.com links.
        </li>
      </ul>

      <h2>Is it worth it?</h2>
      <p>
        For a clinician with a few free evenings a week, often yes. Typical listings run ${s.medianLow}–${s.medianTop}/hr, the work is remote, and
        you choose your hours. Treat it as variable side income, not a salary: apply to the listing that names your specialty, keep patient
        information out of every task, and expect gaps between projects.
      </p>
    </>
  );
}

const medicineFaqs = (field: TrainingField): FaqItem[] => {
  const s = medicineStats(field);
  return [
    {
      question: 'Do you need to be a licensed physician to do medical AI training work?',
      answer: `For most roles, yes: listings typically ask for a current licence and clinical experience, and Mercor says it verifies licences before adding you to its physician pool. ${s.nonPhysician.length ? `${s.nonPhysician.length} open ${s.nonPhysician.length === 1 ? 'role is' : 'roles are'} aimed at nurses, pharmacists, counselors and other health professionals.` : 'Some roles are open to other health professionals.'}`,
    },
    {
      question: 'Is it okay for a doctor to train AI models?',
      answer: 'Generally yes, provided no patient information is used. Write every case as a hypothetical with changed details, get your employer’s approval for paid outside work, and read the platform’s confidentiality terms. This is general information, not legal or compliance advice.',
    },
    {
      question: 'How much do AI training jobs for doctors pay?',
      answer: `Across ${s.total} open micro1 and Mercor medical roles, the median top-of-range rate is $${s.medianTop}/hr and the highest is $${s.topRate}/hr. Most roles top out between $${s.p25Top} and $${s.p75Top}/hr.`,
    },
    {
      question: 'How do physicians get hired for AI training jobs?',
      answer: 'Apply to the micro1 or Mercor listing that names your specialty, then complete a short AI interview (about 20 minutes on Mercor) and licence verification. Mercor’s physician listing is a standing network, so projects arrive on a rolling basis rather than immediately.',
    },
  ];
};

/* ------------------------------------------------------------------ */
/* Finance                                                             */
/* ------------------------------------------------------------------ */

const FINANCE_AREAS: AreaDef[] = [
  { label: 'Investment banking & M&A', match: /investment bank|m&a|merger|capital markets/i },
  { label: 'Private equity, venture & credit', match: /private equity|venture|private credit|distressed/i },
  { label: 'Tax & accounting', match: /\btax|\bCPA\b|accountant|audit/i },
  { label: 'Research, quant & trading', match: /research|quant|trader|trading|rates|equity|credit/i },
  { label: 'Asset, wealth & planning', match: /asset|wealth|portfolio|planner|\bCFP\b|\bCFA\b|fund/i },
];

function financeStats(field: TrainingField) {
  const base = baseStats(field);
  const areas = groupByArea(field.jobs, FINANCE_AREAS, 'General finance & business roles');
  return { ...base, areas };
}

function FinanceGuide({ field }: { field: TrainingField }) {
  const s = financeStats(field);
  return (
    <>
      <p>
        <strong>
          AI labs pay finance professionals to build the models and documents their systems get wrong, then grade the systems’ attempts against
          what a senior reviewer would accept.
        </strong>{' '}
        Across the {s.total} finance roles open on micro1 and Mercor right now, the top of the advertised range has a median of ${s.medianTop}/hr,
        and the bottom of the range has a median of ${s.medianLow}/hr. The ${s.topRate}/hr headline figure applies to {plural(s.atTop.length, 'listing')}.
        Most roles pay between ${s.p25Top} and ${s.p75Top}/hr at the top of the range.
      </p>
      <p>
        This guide covers what the work involves, which parts of finance pay most, how the two platforms compare, who qualifies, and the
        confidentiality and compliance questions to settle before you start.
      </p>

      <h2>What finance professionals actually do in AI training work</h2>
      <p>
        Models can draft a pitch page or explain a DCF. They go wrong on the details a reviewer would catch: the wrong peer set, a multiple that
        does not follow from the filing, a calendarization error. Mercor’s finance listing describes tasks such as{' '}
        {ext(EXTRA_SOURCES.MERCOR_FINANCE_EXPERT, 'building a three-statement model and an LBO from a filing set, reviewing model-generated comps, and grading drafted pitch material')}.
        It all comes down to three jobs:
      </p>
      <ul>
        <li>
          <strong>Producing work product.</strong> You build the model, memo or analysis a task asks for, so the lab has a correct reference
          to compare against.
        </li>
        <li>
          <strong>Grading model attempts.</strong> You review what a model produced and explain where it is wrong, and by how much.
        </li>
        <li>
          <strong>Writing rubrics.</strong> You turn your standards into explicit, gradable criteria so thousands of attempts can be scored
          consistently.
        </li>
      </ul>
      <p>
        Some finance work is not an ongoing contract at all. Mercor has run{' '}
        {ext(EXTRA_SOURCES.MERCOR_IB_STUDY, 'scheduled research studies for investment bankers, with two sessions of up to five hours each')},
        for example, so check whether a listing is a standing network, a project or a one-off study.
      </p>

      <h2>Pay by area of finance</h2>
      <p>Median top-of-range hourly rate for open roles, grouped by the area named in the role title:</p>
      <Table
        head={['Area', 'Open roles', 'Median top rate', 'Best-paying role']}
        rows={s.areas.map((area) => [area.label, area.count, rate(area.median), area.best ? jobLink(area.best) : '—'])}
      />
      <p>
        {s.areas.length > 1 && <>Right now {s.areas[0].label.toLowerCase()} and {s.areas[1].label.toLowerCase()} lead on pay. </>}
        The most specific listings pay the most, and the broad “finance expert” and “financial analyst” pools pay a wider band. Mercor’s own
        finance listing says past rates have run $100 to $130 an hour, <em>set per project by scope and depth</em>, so treat any single figure as
        a range.
      </p>

      <h2>micro1 vs Mercor for finance</h2>
      <Table
        head={['', 'micro1', 'Mercor']}
        rows={[
          ['Open finance roles', s.micro1.count, s.mercor.count],
          ['Median top rate', rate(s.micro1.median), rate(s.mercor.median)],
          ['Highest listed rate', rate(s.micro1.top), rate(s.mercor.top)],
          ['Screening', 'AI interview on your background', 'Résumé, then a ~20-minute AI interview'],
          ['Engagement', 'Independent contractor', 'Independent contractor, paid weekly via Stripe or Wise'],
        ]}
      />
      <p>
        {s.mercor.count >= s.micro1.count ? 'Mercor lists more finance roles' : 'micro1 lists more finance roles'}. Mercor runs broad talent
        networks and project-specific listings side by side; micro1’s are fewer and often tied to a named desk or product, such as trading and
        research projects. Applying to both costs nothing. Sources: {ext(EXTRA_SOURCES.MERCOR_FINANCE_EXPERT, 'Mercor’s finance expert listing')},{' '}
        {ext(SOURCES.MICRO1_EXPERTS, 'micro1’s expert page')}.
      </p>

      <h2>Who qualifies</h2>
      <ul>
        <li>
          <strong>Most roles want front-office or equivalent experience.</strong> Mercor’s investment banking study asked for{' '}
          {ext(EXTRA_SOURCES.MERCOR_IB_STUDY, '3+ years of front-office experience at Associate, VP or Director level')}. Other listings set different bars, so check each one.
        </li>
        <li>
          <strong>Credentials open specific doors.</strong> Tax and planning roles ask for a CPA, EA, CFP or CFA, while research and trading
          roles ask for desk experience in a named product.
        </li>
        <li>
          <strong>Location matters.</strong> About {s.usOnly} of the {s.total} roles are explicitly limited to US-based applicants, and{' '}
          {s.international} {s.international === 1 ? 'is' : 'are'} open to applicants in other countries. Mercor’s listings also state that it cannot currently support H-1B or STEM OPT candidates.
        </li>
      </ul>

      <h2>How to get hired</h2>
      <ol>
        <li>Apply to the listing that names your area. A specific listing pays more and screens for what you know.</li>
        <li>Lead with deals, products and models you have worked on, not your title. Reviewers look for depth in one area.</li>
        <li>
          Prepare for the AI interview as you would for a case with a managing director: the question, your assumptions, the method, and where
          the answer is sensitive.
        </li>
        <li>
          Expect a wait. Mercor says it reaches out when a project matches, and that can take{' '}
          {ext(EXTRA_SOURCES.MERCOR_IB_NETWORK, 'a week or several months')}. Joining every network you qualify for improves your odds.
        </li>
      </ol>

      <h2>Confidentiality and compliance: settle these first</h2>
      <ul>
        <li>
          <strong>Keep employer and client information out, completely.</strong> Build every task from public filings or invented numbers.
          Never use non-public deal information, and never use material non-public information, which creates securities-law risk as well as a
          contract problem.
        </li>
        <li>
          <strong>Check your firm’s outside-activity policy.</strong> If you hold a FINRA registration, {ext(EXTRA_SOURCES.FINRA_3270, 'Rule 3270')}{' '}
          requires written notice to your employer before you take on an outside business activity. Many other firms ask for approval too.
          Get it in writing.
        </li>
        <li>
          <strong>Read the confidentiality terms.</strong> Platform contracts typically limit what you can say about projects and the labs
          behind them.
        </li>
        <li>
          <strong>Plan for contractor taxes.</strong> You are paid as an independent contractor and nothing is withheld, so set aside for income
          and self-employment tax.
        </li>
      </ul>
      <p className="text-sm text-muted-foreground">This is general information, not legal, tax or compliance advice. Check with your compliance team.</p>

      <h2>The downsides</h2>
      <ul>
        <li>
          <strong>Hours are irregular.</strong> Standing networks do not guarantee projects, and studies can be short and scheduled in fixed
          windows.
        </li>
        <li>
          <strong>Pay is not uniform.</strong> {s.fullTime > 0 ? `${plural(s.fullTime, 'open role')} ${s.fullTime === 1 ? 'is' : 'are'} full-time rather than hourly contracts, and ` : ''}rates are set
          per project, so compare the pay line before you apply.
        </li>
        <li>
          <strong>Scams copy these listings.</strong> Legitimate platforms never charge you to apply or ask for bank details before a contract.
          Apply only through micro1.ai or mercor.com links.
        </li>
      </ul>

      <h2>Is it worth it?</h2>
      <p>
        For someone with front-office experience and spare evenings, often yes. Typical listings run ${s.medianLow}–${s.medianTop}/hr, the work is
        remote and you choose your hours. Treat it as variable side income: apply to the listing that names your area, keep employer information
        out of every task, and expect gaps between projects.
      </p>
    </>
  );
}

const financeFaqs = (field: TrainingField): FaqItem[] => {
  const s = financeStats(field);
  return [
    {
      question: 'Do you need investment banking experience for finance AI training jobs?',
      answer: 'For the best-paying listings, usually yes: Mercor’s investment banking study asked for 3+ years of front-office experience. Other listings set different bars, and tax and planning roles ask for credentials such as a CPA, CFP or CFA.',
    },
    {
      question: 'How much do AI training jobs for finance professionals pay?',
      answer: `Across ${s.total} open micro1 and Mercor finance roles, the median top-of-range rate is $${s.medianTop}/hr and the highest is $${s.topRate}/hr. Most roles top out between $${s.p25Top} and $${s.p75Top}/hr, and Mercor says rates are set per project.`,
    },
    {
      question: 'Do you need your employer’s permission to do finance AI training work?',
      answer: 'Usually you should get it. Many firms require approval for paid outside activity, and FINRA Rule 3270 requires registered persons to give their employer written notice of outside business activities. Never use client or non-public information. This is general information, not compliance advice.',
    },
    {
      question: 'Is finance AI training work a steady job?',
      answer: `Mostly no. ${s.contract} of the ${s.total} open roles are contract, part-time or task-based, and some are scheduled studies of a few sessions. Standing networks do not guarantee projects, so treat it as variable side income.`,
    },
  ];
};

const GUIDES: Record<string, FieldGuide> = {
  law: { heading: 'How legal AI training work pays, and how to get it', Body: LawGuide, faqs: lawFaqs },
  medicine: { heading: 'How medical AI training work pays, and how to get it', Body: MedicineGuide, faqs: medicineFaqs },
  finance: { heading: 'How finance AI training work pays, and how to get it', Body: FinanceGuide, faqs: financeFaqs },
};

export const getFieldGuide = (slug: string): FieldGuide | undefined => GUIDES[slug];
