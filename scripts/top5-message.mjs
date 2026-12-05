/**
 * Weekly "Top 5 issues to tackle" email content, ranked from the GitHub
 * issue tracker for rjb4200/QRBasedEMSChecksheet.
 *
 * Edit the `issues` array each week; text and HTML are generated from it.
 */
const REPO = "rjb4200/QRBasedEMSChecksheet";
const ISSUES_URL = `https://github.com/${REPO}/issues`;
const APP_ISSUES_URL = "https://dailycheck.winchesterfireems.com/admin/issues";
const WEEK_LABEL = "Week of Nov 29";
const CONSIDERED = 43;
const SUBJECT = `Top 5 issues to tackle this week — ${WEEK_LABEL} (corrected)`;

const issues = [
  {
    num: 138,
    title: "Prevent out-of-order autosave writes and lost checkoff changes",
    unit: "Fleet-wide",
    status: "Open",
    tags: [],
    opened: "Nov 22, 2026",
    why: "Crews can see the form say \u201cSaved\u201d while an older autosave lands last and overwrites newer values, or a final submission gets reverted to in_progress. That means redoing checkoffs, wrong item states, and lost section comments \u2014 the most direct daily harm on this list.",
    whyWeek:
      "The issue already carries a precise spec (serialize or coalesce autosaves, revision guard, coordinate final submit, tests), so it is ready to implement. Medium effort, and it fixes a defect every unit hits.",
    step: "Add a server-side revision/version guard to save_compartment_check_atomic so stale writes are rejected, then add the slow/out-of-order response test.",
    confidence: "High",
    effort: "Medium",
  },
  {
    num: 82,
    title: "Prevent checkoff ownership races caused by page-load writes",
    unit: "Fleet-wide",
    status: "Open",
    tags: ["bug", "workflow", "checkoff", "reliability"],
    opened: "Jun 5, 2026",
    why: "Simply opening a compartment currently writes an in_progress record and refreshes activity timestamps. When two crew members open the same compartment, ownership becomes ambiguous and surprise takeovers happen, so the form can show the wrong owner or status without anyone acting.",
    whyWeek:
      "It is six months old and compounds #138: both are checkoff-integrity fixes in the same form and RPC, so doing them together avoids touching the same code twice.",
    step: "Move ownership acquisition out of page render into an explicit server action with a conditional update on current status.",
    confidence: "High",
    effort: "Medium",
  },
  {
    num: 76,
    title: "Add critical item alert rules for high-priority equipment deficiencies",
    unit: "Fleet-wide",
    status: "Open",
    tags: ["enhancement", "fleet-panel", "checkoff", "alerts"],
    opened: "Jun 5, 2026",
    why: "A missing suction unit, airway bag item, monitor component, or low oxygen currently counts the same as a routine supply shortage. Marking items critical and surfacing them distinctly on the Fleet Panel and exception views lets supervisors see readiness-affecting deficiencies at a glance instead of reading every exception.",
    whyWeek:
      "It is the clearest safety and equipment-availability gap in the backlog. A first slice \u2014 critical flag plus a Fleet Panel badge \u2014 delivers most of the value without building the full readiness engine.",
    step: "Add a critical flag to item configuration, then render a text \u201cCritical\u201d badge on Fleet Panel exceptions before wiring it into other views.",
    confidence: "Medium",
    effort: "Large",
  },
  {
    num: 140,
    title: "Investigate QR scanner sizing and possible clipping on narrow mobile screens",
    unit: "Fleet-wide",
    status: "Open",
    tags: [],
    opened: "Nov 22, 2026",
    why: "The scan page uses a fixed 260\u00d7260 target inside padded mobile containers. On 320\u2013360px phones the preview or library controls may clip, which can stop a crew from scanning the unit QR and starting a checkoff at all.",
    whyWeek:
      "The investigation is small: open /scan at 320, 360, and 375px on real phones, capture before/after. We either confirm and fix it this week or close it with evidence \u2014 either way the scan-first workflow stops being a question mark on small devices.",
    step: "Reproduce at 320px on iOS Safari and Android Chrome; if it clips, size qrbox from the container width with a sensible upper bound.",
    confidence: "Medium",
    effort: "Small",
  },
  {
    num: 141,
    title: "Display readable Previous condition values on equipment cards instead of raw JSON",
    unit: "Fleet-wide",
    status: "Open",
    tags: [],
    opened: "Nov 22, 2026",
    why: 'Equipment cards show lines like Prev: {"status":"OK","value":""} under every condition item. Crews see broken-looking data on every checkoff, which slows reading and weakens trust in the saved values.',
    whyWeek:
      "It is a contained, high-visibility cleanup \u2014 a type-aware formatter in one component \u2014 that every crew sees on every compartment and shared kit.",
    step: "Add a formatPreviousValue helper for condition, quantity, and checkbox values, and replace JSON.stringify in renderItem.",
    confidence: "High",
    effort: "Small",
  },
];

const tagsLabel = (tags) => (tags.length ? tags.join(", ") : "none");

const textIntro = `TOP 5 ISSUES TO TACKLE THIS WEEK \u2014 ${WEEK_LABEL}

GitHub-based ranking. This replaces the earlier email, which was ranked from the app's Issues page.

Active issues considered: ${CONSIDERED} open GitHub issues (${REPO}), as of Dec 4, 2026
Summary: The highest-leverage work this week is checkoff data integrity \u2014 stop losing or overwriting crew edits \u2014 followed by safety visibility for critical equipment and two quick mobile fixes.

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
  <p style="margin:0 0 4px 0;font-size:14px;color:#64748b">${esc(WEEK_LABEL)} \u00b7 ranked from GitHub</p>
  <p style="margin:0 0 20px 0;font-size:12px;color:#94a3b8">This replaces the earlier email, which was ranked from the app's Issues page.</p>
  <div style="background:#f1f5f9;border-radius:12px;padding:16px;margin-bottom:20px;font-size:14px;line-height:1.6">
    <p style="margin:0 0 6px 0"><strong>Active issues considered:</strong> ${CONSIDERED} open GitHub issues</p>
    <p style="margin:0 0 6px 0"><strong>Source:</strong> ${REPO} (as of Dec 4, 2026)</p>
    <p style="margin:0"><strong>Summary:</strong> The highest-leverage work this week is checkoff data integrity \u2014 stop losing or overwriting crew edits \u2014 followed by safety visibility for critical equipment and two quick mobile fixes.</p>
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
