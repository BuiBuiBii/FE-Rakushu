// Node 24: node --test scripts/dashboard-analytics.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { registerHooks } = require("node:module");
const { fileURLToPath, pathToFileURL } = require("node:url");
const ts = require("typescript");
const { createElement: h } = require("react");
const { renderToStaticMarkup } = require("react-dom/server");

// Render the real TSX with the project's @/ imports, without running Next or changing node_modules.
const src = path.resolve(__dirname, "../src");
const hooks = registerHooks({
  resolve(specifier, context, nextResolve) {
    const alias = specifier.startsWith("@/");
    if (alias || (specifier.startsWith(".") && context.parentURL?.startsWith(pathToFileURL(src).href))) {
      const base = alias ? path.join(src, specifier.slice(2)) : fileURLToPath(new URL(specifier, context.parentURL));
      for (const ext of [".ts", ".tsx"]) {
        if (fs.existsSync(base + ext)) return { url: pathToFileURL(base + ext).href, shortCircuit: true };
      }
    }
    return nextResolve(specifier, context);
  },
  load(url, context, nextLoad) {
    if (!url.endsWith(".tsx") && !url.endsWith(".ts")) return nextLoad(url, context);
    const fileName = fileURLToPath(url);
    const { outputText } = ts.transpileModule(fs.readFileSync(fileName, "utf8"), {
      fileName,
      compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true },
    });
    return { format: "commonjs", source: outputText, shortCircuit: true };
  },
});
const { TooltipProvider } = require("@/components/ui/tooltip");
const { QuizDiagnosticsCard } = require("@/components/analytics/quiz-diagnostics-card");
const { QuizQuestionTypeAnalytics } = require("@/components/analytics/quiz/QuizQuestionTypeAnalytics");
const { ShadowingProgressCard } = require("@/components/analytics/shadowing-progress-card");
const { rankWrongWords } = require("@/components/analytics/use-quiz-words");
const { summarizeWatchedVocabulary } = require("@/services/watched-vocabulary");
const { QuizAnalyticsSection } = require("@/components/curator/dashboard/sections/QuizAnalyticsSection");
const { ReportAnalyticsSection } = require("@/components/curator/dashboard/sections/ReportAnalyticsSection");
const { VideoAnalyticsSection } = require("@/components/curator/dashboard/sections/VideoAnalyticsSection");
const { LearnerSubmissionsAnalyticsSection } = require("@/components/curator/dashboard/sections/LearnerSubmissionsAnalyticsSection");
const { QuestionBankKpiCards } = require("@/components/curator/question-bank/question-bank-kpi-cards");
hooks.deregister();

const render = (component, props) => renderToStaticMarkup(h(TooltipProvider, null, h(component, props)));
const visible = (html) => html.replace(/<style[^>]*>[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

const bank = {
  totalQuestions: 172, publishedCount: 110, draftCount: 62, inactiveCount: 3,
  periodReviewedCount: 8, periodCreatedCount: 72, mediaCount: 31,
  withImageCount: 0, withAudioCount: 15, withVideoCount: 16, textOnlyCount: 141,
  typeDistribution: [], recentDraftQuestions: [
    { id: "draft1", promptText: "Chọn từ", questionTypeCode: "TEXT_CLOZE" },
  ],
};

test("Curator distinguishes drafts and published questions on both pages", () => {
  const html = render(QuizAnalyticsSection, { analytics: bank, periodDays: 90 });
  assert.match(visible(html), /Đã xuất bản 110/);
  assert.match(visible(html), /Bản nháp 62/);
  assert.match(visible(html), /Chọn từ/);
  assert.match(html, /draft1\?returnTo=%2Fcurator%2Fdashboard%3Fdays%3D90/);
  assert.match(visible(render(QuestionBankKpiCards, { stats: bank })), /172 110 đã xuất bản · 62 bản nháp/);
});

test("Curator counts closed reports separately from resolved reports", () => {
  const output = visible(render(ReportAnalyticsSection, {
    periodDays: 30, analytics: {
      resolvedCount: 6, dismissedCount: 2, periodResolvedCount: 7, periodNewCount: 14,
      totalReports: 16, pendingCount: 5, inReviewCount: 3, avgResolutionHours: 12.4,
      dailyTrend: [], priorityReports: [],
    },
  }));
  assert.match(output, /Đã giải quyết 6/);
  assert.match(output, /Đã đóng \(7\)/);
  assert.doesNotMatch(output, /\+7 trong/);
});

test("Curator counts importing and moderating videos even without otherStatusCount", () => {
  const output = visible(render(VideoAnalyticsSection, { periodDays: 30, analytics: {
    totalVideos: 27, readyCount: 18, pendingCount: 1, reviewingCount: 1,
    statusBreakdown: [{ status: "Importing", count: 5 }, { status: "Moderating", count: 2 }],
  } }));
  assert.match(output, /66.7%/);
  assert.match(output, /Trạng thái khác 7 5 đang nhập • 2 đang kiểm duyệt/);
});

test("Missing learner activity must not be shown as zero attempts", () => {
  assert.match(visible(render(LearnerSubmissionsAnalyticsSection, { periodDays: 30, analytics: null })), /Chưa tải được/);
});

const unused = {
  questionTypeName: "Loại chưa làm", questionTypeCode: "TEXT_CLOZE", answeredCount: 0,
  expectedDurationSeconds: 15, avgTimeSpentSeconds: 0, accuracyRate: 0, performanceTier: "WEAK",
};
const quiz = { periodDays: 7, quizSummary: { byMode: [], totalCompletedAttempts: 0, averageScore: 0 } };

test("Unanswered Quiz cannot earn a ranking or a speed assessment", () => {
  const output = visible(render(QuizDiagnosticsCard, { ...quiz, byQuestionType: [unused] }));
  assert.match(output, /Chưa có câu trả lời Quiz trong 7 ngày/);
  assert.doesNotMatch(output, /Yếu|cao nhất|Nhanh hơn|tối ưu/);
});

test("A real zero score is distinct from no answers or missing timing", () => {
  const answered = { ...unused, questionTypeName: "Đã làm", questionTypeCode: "WORD_TO_MEANING", answeredCount: 3 };
  const html = render(QuizDiagnosticsCard, { ...quiz, quizSummary: { ...quiz.quizSummary, totalCompletedAttempts: 1 },
    bestPerformingSkill: unused.questionTypeName, byQuestionType: [unused, answered] });
  assert.match(visible(html), /0.0% Đã làm/);
  assert.match(visible(html), /Chưa có dữ liệu thời gian/);
  assert.doesNotMatch(visible(html), /Loại chưa làm|Nhanh hơn/);
  assert.match(html, /statistics\/quiz\?days=7&amp;type=WORD_TO_MEANING/);
});

test("Quiz detail does not grade unattempted types or call a high score weak", () => {
  const base = { totalAnswered: 0, accuracyRate: 0, avgTimeSpentSeconds: 0, expectedDurationSeconds: 10 };
  const output = visible(render(QuizQuestionTypeAnalytics, { wordsByType: {}, typesOverview: [
    { ...base, code: "A", name: "A" },
    { ...base, code: "B", name: "B", totalAnswered: 10, accuracyRate: 90, isWeakest: true },
  ] }));
  assert.match(output, /TỔNG HỢP 2 DẠNG CÂU HỎI/);
  assert.match(output, /Chưa luyện/);
  assert.match(output, /90.0%/);
  assert.doesNotMatch(output, / Yếu | 0.0s /);
});

test("Top 10 and 20 rank only wrong words from full diagnostics", () => {
  const words = Array.from({ length: 23 }, (_, i) => ({ wrongCount: i, avgTimeSeconds: 1 }));
  for (const n of [10, 20]) {
    const top = rankWrongWords(words, n);
    assert.equal(top.length, n);
    assert.equal(top[0].statsTag, "Sai 22 lần");
    assert.equal(top.at(-1).wrongCount, 23 - n);
  }
  assert.equal(rankWrongWords(words.slice(0, 4), 10).length, 3);
});

test("Shadowing uses submitted plus skipped lines and preserves the period", () => {
  for (const [skippedLinesCount, totalLinesSubmitted, skipRate, fraction] of [[1,5,16.7,"1/6"],[2,14,12.5,"2/16"],[0,0,0,null]]) {
    const html = render(ShadowingProgressCard, { periodDays: 90, shadowing: {
      totalAttempts: 1, assessedAttempts: 1, skippedLinesCount, totalLinesSubmitted, skipRate,
      totalRecordedSeconds: 45, scoreTrend: [{attemptId:"a", completedAt:"2026-12-10T01:00:00Z",
        materialName:"Test", overallScore:80, accuracyScore:80, pitchSimilarityScore:80}],
    } });
    assert.ok(visible(html).includes(fraction ? skipRate + "% " + fraction : "Chưa có câu thoại"));
    assert.match(html, /statistics\/shadowing\?days=90/);
  }
});

test("Rank only saved meanings encountered in watched segments, once per video", () => {
  const a = { knowledgeMeaningId: "a", isEncountered: true, isSavedToFlashcard: true, expression: "語" };
  const b = { ...a, knowledgeMeaningId: "b", isSavedToFlashcard: false };
  const c = { ...a, knowledgeMeaningId: "c", isEncountered: false };
  const history = [[a, a, b, c], [b, c], [a, {...b, isSavedToFlashcard:true}]]
    .map((learningUnits, i) => ({ videoId: String(i), title: String(i), learningUnits }));
  const result = summarizeWatchedVocabulary(history);
  assert.deepEqual(result.topVideos.map(v => [v.id, v.savedWordsCount]), [["2", 2], ["0", 1]]);
  assert.equal(result.avgWordsPerVideo, 1);
  assert.equal(summarizeWatchedVocabulary(history, new Set(["b"])).topVideos.length, 3);
  assert.deepEqual(summarizeWatchedVocabulary([]).topVideos, []);
});
