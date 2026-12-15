/**
 * Weekly "Top 5 issues to tackle" email content, ranked from the GitHub
 * issue tracker for rjb4200/QRBasedEMSChecksheet.
 *
 * Edit the `issues` array each week; text and HTML are generated from it.
 */
const REPO = "rjb4200/QRBasedEMSChecksheet";
const ISSUES_URL = `https://github.com/${REPO}/issues`;
const APP_ISSUES_URL = "https://dailycheck.winchesterfireems.com/admin/issues";
const WEEK_LABEL = "Dec 14";
const CONSIDERED = 41;
const SNAPSHOT =
  "No issues were opened, closed, or updated on GitHub since Dec 8, so last week's top 5 all remain open.";
const SUBJECT = `Top 5 issues to tackle this week — Week of ${WEEK_LABEL}`;

const issues = [
  {
    num: 82,
    title: "Prevent checkoff ownership races caused by page-load writes",
    unit: "Fleet-wide",
    status: "Open",
    tags: ["bug", "workflow", "checkoff", "reliability"],
    opened: "Jun 5, 2026",
    why: "Opening a compartment currently writes an in_progress record and refreshes activity timestamps. When two crew members open the same check at the same time, ownership becomes ambiguous and surprise takeovers happen, so the form can show the wrong owner or status without anyone touching it.",
    whyWeek:
      "This has been the top carry-over since #138 closed on Dec 4 and it has not moved in the week since. It is the last known race in the checkoff flow and Medium effort while the autosave code is still fresh.",
    step: "Move ownership acquisition out of page render into an explicit server action that conditionally updates only if the current status still matches, then add a simultaneous-open test.",
    confidence: "High",
    effort: "Medium",
  },
  {
    num: 140,
    title: "Investigate QR scanner sizing and possible clipping on narrow mobile screens",
    unit: "Fleet-wide",
    status: "Open",
    tags: [],
    opened: "Nov 22, 2026",
    why: "The scan page uses a fixed 260\u00d7260 target inside padded mobile containers. On 320\u2013360px phones the camera preview or library controls may clip, which can stop a crew from scanning the unit QR and starting a checkoff at all.",
    whyWeek:
      "It is now three weeks unverified. A short device check settles it for good this week: either fix it while it is small, or close it with screenshots and stop treating the scan-first workflow as a risk on small phones.",
    step: "Open /scan at 320, 360, and 375px on iOS Safari and Android Chrome, capture before shots, and if it clips size qrbox from the container width with a sensible upper bound.",
    confidence: "Medium",
    effort: "Small",
  },
  {
    num: 76,
    title: "Add critical item alert rules for high-priority equipment deficiencies",
    unit: "Fleet-wide",
    status: "Open",
    tags: ["enhancement", "fleet-panel", "checkoff", "alerts"],
    opened: "Jun 5, 2026",
    why: "A missing suction unit, airway bag item, monitor component, or low oxygen counts the same as a routine supply shortage today. Marking items critical and showing them distinctly on the Fleet Panel lets supervisors spot readiness-affecting deficiencies without reading every exception.",
    whyWeek:
      "Safety and equipment availability are the top ranking criteria, and this is the clearest such gap in the backlog. A first slice \u2014 critical flag plus a Fleet Panel badge \u2014 delivers most of the value without building the full readiness engine.",
    step: "Add a critical flag to item configuration, then render a text \u201cCritical\u201d badge on Fleet Panel exceptions before wiring it into records or reports.",
    confidence: "Medium",
    effort: "Large",
  },
  {
    num: 34,
    title: "Add local draft protection for unsaved checkoff forms",
    unit: "Fleet-wide",
    status: "Open",
    tags: ["enhancement", "ux", "mobile", "performance"],
    opened: "May 18, 2026",
    why: "A compartment or kit form can hold several counts, checkboxes, condition values, and comments. A refresh, accidental navigation, or the mobile browser closing loses all of it, so crews redo the whole section \u2014 most often on weak station Wi-Fi.",
    whyWeek:
      "It is a contained, well-specified fix (device-local drafts scoped to unit, target, and shift) and also stage 1 of offline mode (#104), so this week's work builds toward the bigger operational win instead of being rework later.",
    step: "Add a shared draft hook keyed by unit, target type/id, and shift; save on a short debounce, restore with a \u201cRecovered unsaved draft\u201d notice, and clear it after a confirmed submit.",
    confidence: "High",
    effort: "Medium",
  },
  {
    num: 117,
    title: "Archives graph shows 0/6 for 6/7 despite completed units",
    unit: "Fleet-wide",
    status: "Open",
    tags: [],
    opened: "Jun 8, 2026",
    why: "The Daily Readiness graph shows 0/6 for Jun 7 even though the live data is 6/6 (EC6 was 96%, which counts as complete under the >95 rule). A duplicate trend helper uses a different 85% threshold, so supervisors and leadership see a false zero day.",
    whyWeek:
      "The June comment already pinpointed the cause \u2014 a leftover getTrendGroups path with its own threshold. Removing it and adding the 6/6 regression test is a bounded fix that restores trust in readiness reporting.",
    step: "Delete or unify getTrendGroups so the graph uses the official Records grouping path, then add a regression test for six in-service units with one at 96%.",
    confidence: "High",
    effort: "Medium",
  },
];

const tagsLabel = (tags) => (tags.length ? tags.join(", ") : "none");

const textIntro = `TOP 5 ISSUES TO TACKLE THIS WEEK \u2014 Week of ${WEEK_LABEL}

Active issues considered: ${CONSIDERED} open GitHub issues (${REPO}), as of Dec 15, 2026
${SNAPSHOT}
Summary: With the backlog unchanged this week, the same five items remain the highest-leverage work \u2014 starting with the remaining checkoff ownership race and a quick answer on the mobile scanner.

HOW I CHOSE
I ranked every open GitHub issue by the visible improvement a fix would deliver, favoring safety, patient care, and equipment availability first; then work that blocks, slows, or causes rework in daily checkoffs; then multi-unit impact and real reported pain; then in-progress work close to done; then long-standing or quick high-visibility fixes. Vague, cosmetic, single-user, and low-visibility items were pushed down.

`;

const textIssues = issues
  .map((issue, index) => {
    return [
      `${index + 1}. ${issue.title} (GitHub #${issue.num})`,
      `   Unit: ${issue.unit}  |  Status: ${issue.status}  |  Tags: ${tagsLabel(issue.tags)}`,
      `   Opened ${issue.opened}`,
      "",
      "   Why it matters:",
      `   ${issue.why}`,
      "",
      "   Why this week:",
      `   ${issue.whyWeek}`,
      "",
      "   Suggested first step:",
      `   ${issue.step}`,
      "",
      `   Confidence: ${issue.confidence}  |  Effort: ${issue.effort}`,
      `   ${ISSUES_URL}/${issue.num}`,
    ].join("\n");
  })
  .join("\n\n");

const text = `${textIntro}${textIssues}

Open issues on GitHub: ${ISSUES_URL}
App issues page: ${APP_ISSUES_URL}

Ranked from all ${CONSIDERED} open GitHub issues in ${REPO}.`;

const esc = (value) =>
  String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const badge = (text, color, border) =>
  `<span style="display:inline-block;background:${color};border:1px solid ${border};border-radius:8px;padding:1px 8px;font-size:12px;font-weight:700">${esc(text)}</span>`;

const htmlCards = issues
  .map(
    (issue, index) => `
  <div style="border:1px solid #e2e8f0;border-radius:12px;padding:16px;margin-bottom:14px;background:#f8fafc">
    <p style="margin:0 0 6px 0;font-size:12px;font-weight:700;color:#b91c1c">RANK ${index + 1}</p>
    <p style="margin:0 0 8px 0;font-size:17px;font-weight:700;color:#1e293b">${esc(issue.title)}</p>
    <p style="margin:0 0 4px 0;font-size:13px;color:#64748b">
      <strong>${esc(issue.unit)}</strong> \u00b7 ${badge(issue.status, "#fef2f2", "#fecaca")} \u00b7 Tags: ${esc(tagsLabel(issue.tags))}
    </p>
    <p style="margin:0 0 14px 0;font-size:12px;color:#94a3b8">Opened ${esc(issue.opened)} \u00b7 GitHub #${issue.num}</p>
    <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#1e293b">Why it matters</p>
    <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#334155">${esc(issue.why)}</p>
    <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#1e293b">Why this week</p>
    <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#334155">${esc(issue.whyWeek)}</p>
    <p style="margin:0 0 4px 0;font-size:13px;font-weight:700;color:#1e293b">Suggested first step</p>
    <p style="margin:0 0 12px 0;font-size:13px;line-height:1.6;color:#334155">${esc(issue.step)}</p>
    <p style="margin:0 0 10px 0;font-size:12px;color:#475569"><strong>Confidence:</strong> ${esc(issue.confidence)} &nbsp;\u00b7&nbsp; <strong>Effort:</strong> ${esc(issue.effort)}</p>
    <p style="margin:0 0 0 0;font-size:12px"><a href="${ISSUES_URL}/${issue.num}" style="color:#b91c1c;font-weight:700">Open GitHub #${issue.num} \u2192</a></p>
  </div>`,
  )
  .join("");

const html = `<div style="font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;max-width:640px;margin:0 auto;padding:24px;color:#1e293b">
  <h1 style="margin:0 0 4px 0;font-size:24px">Top 5 issues to tackle this week</h1>
  <p style="margin:0 0 20px 0;font-size:14px;color:#64748b">${esc(WEEK_LABEL)} \u00b7 ranked from GitHub</p>
  <div style="background:#f1f5f9;border-radius:12px;padding:16px;margin-bottom:20px;font-size:14px;line-height:1.6">
    <p style="margin:0 0 6px 0"><strong>Active issues considered:</strong> ${CONSIDERED} open GitHub issues</p>
    <p style="margin:0 0 6px 0"><strong>Source:</strong> ${REPO} (as of Dec 15, 2026)</p>
    <p style="margin:0 0 6px 0"><strong>Since last week:</strong> no issues opened, closed, or updated.</p>
    <p style="margin:0"><strong>Summary:</strong> With the backlog unchanged this week, the same five items remain the highest-leverage work \u2014 starting with the remaining checkoff ownership race and a quick answer on the mobile scanner.</p>
  </div>
  <h2 style="margin:0 0 8px 0;font-size:15px">How I chose</h2>
  <p style="margin:0 0 20px 0;font-size:13px;line-height:1.6;color:#475569">I ranked every open GitHub issue by the visible improvement a fix would deliver, favoring safety, patient care, and equipment availability first; then work that blocks, slows, or causes rework in daily checkoffs; then multi-unit impact and real reported pain; then in-progress work close to done; then long-standing or quick high-visibility fixes. Vague, cosmetic, single-user, and low-visibility items were pushed down.</p>
  ${htmlCards}
  <p style="margin:20px 0 0 0;font-size:13px"><a href="${ISSUES_URL}" style="color:#b91c1c;font-weight:700">Open issues on GitHub \u2192</a></p>
  <p style="margin:6px 0 0 0;font-size:13px"><a href="${APP_ISSUES_URL}" style="color:#b91c1c;font-weight:700">App issues page \u2192</a></p>
  <p style="margin:12px 0 0 0;font-size:11px;color:#94a3b8">Ranked from all ${CONSIDERED} open GitHub issues in ${REPO}.</p>
</div>`;

export default {
  from: "WFD EMS Issues <noreply@winchesterfireems.com>",
  to: ["rjb4200@gmail.com"],
  subject: SUBJECT,
  text,
  html,
};
