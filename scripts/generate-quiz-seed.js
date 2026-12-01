const fs = require('fs');
const path = require('path');

// Target Users
const USERS = [
  { id: 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', email: 'buibuigoc@gmail.com' },
  { id: '34e6bc3c-a891-41fa-8ae7-714b77144a4d', email: 'hoathse184053@fpt.edu.vn' }
];

// 7 Canonical Question Types
const QUESTION_TYPES = [
  {
    id: 'ffff0000-0000-0000-0001-000000000001',
    code: 'WORD_TO_MEANING',
    name: 'Từ vựng sang Ý nghĩa',
    desc: 'Chọn nghĩa tiếng Việt của từ vựng tiếng Nhật',
    expectedSec: 15,
    targetAccuracy: 92.0, // 23/25
    targetAvgSec: 8.2,
    totalQuestions: 25,
    correctCount: 23,
    wrongIndices: [3, 4] // Indices in vocabulary list that will be marked wrong
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000002',
    code: 'KANJI_TO_READING',
    name: 'Kanji sang Cách đọc (Hiragana)',
    desc: 'Chọn cách đọc Hiragana đúng của chữ Hán',
    expectedSec: 15,
    targetAccuracy: 85.0, // 17/20
    targetAvgSec: 11.5,
    totalQuestions: 20,
    correctCount: 17,
    wrongIndices: [0, 1, 6]
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000003',
    code: 'READING_TO_KANJI',
    name: 'Cách đọc sang Kanji',
    desc: 'Chọn chữ Hán đúng từ cách đọc Hiragana',
    expectedSec: 15,
    targetAccuracy: 77.8, // 14/18
    targetAvgSec: 13.8,
    totalQuestions: 18,
    correctCount: 14,
    wrongIndices: [2, 5, 7, 9]
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000004',
    code: 'TYPE_READING',
    name: 'Gõ cách đọc',
    desc: 'Gõ cách đọc Hiragana chính xác của từ vựng/chữ Hán',
    expectedSec: 20,
    targetAccuracy: 66.7, // 10/15 -> WEAK (Cần rèn luyện)
    targetAvgSec: 22.4, // Overtime warning!
    totalQuestions: 15,
    correctCount: 10,
    wrongIndices: [1, 3, 4, 6, 8] // Top weak words!
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000005',
    code: 'TEXT_CLOZE',
    name: 'Điền câu',
    desc: 'Điền từ vựng phù hợp vào chỗ trống trong câu văn',
    expectedSec: 30,
    targetAccuracy: 81.3, // 13/16
    targetAvgSec: 24.5,
    totalQuestions: 16,
    correctCount: 13,
    wrongIndices: [0, 2, 5]
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000006',
    code: 'VIDEO_CLOZE',
    name: 'Điền từ qua Video',
    desc: 'Nghe đoạn hội thoại video thực tế và chọn từ điền vào chỗ trống',
    expectedSec: 45,
    targetAccuracy: 75.0, // 9/12
    targetAvgSec: 38.0,
    totalQuestions: 12,
    correctCount: 9,
    wrongIndices: [3, 7, 9]
  },
  {
    id: 'ffff0000-0000-0000-0001-000000000007',
    code: 'AUDIO_DICTATION',
    name: 'Nghe chép chính tả',
    desc: 'Nghe phát âm chuẩn và gõ lại câu/từ hoàn chỉnh',
    expectedSec: 45,
    targetAccuracy: 57.1, // 8/14 -> WEAK (Cần rèn luyện)
    targetAvgSec: 48.2, // Overtime warning!
    totalQuestions: 14,
    correctCount: 8,
    wrongIndices: [1, 2, 4, 6, 8, 8] // 6 wrong items
  }
];

// 15 Real Knowledge Meanings from DB
const VOCABULARY = [
  { km_id: 'b79bf3a9-859a-504a-9ba6-f23509786428', expression: '予定', reading: 'よてい', meaning: 'Dự định, kế hoạch' },
  { km_id: '7fdec1cf-9e15-5358-9a9d-f9b648991de6', expression: '修正すべき点', reading: 'しゅうせいすべきてん', meaning: 'Những điểm cần sửa' },
  { km_id: '9059c59f-20f5-5036-967d-48f9d1223f2c', expression: '1点だけお願い', reading: 'いってんだけおねがい', meaning: 'Chỉ xin nhờ một việc' },
  { km_id: '12947700-c31d-5530-9846-fb17df0ad964', expression: '切り分け', reading: 'きりわけ', meaning: 'Phân loại / tách bạch (để xác định bên nào xử lý)' },
  { km_id: '788411a3-4508-3b31-c013-2299dbc0b470', expression: '既存システムをベースにする', reading: 'きそんシステムをベースにする', meaning: 'Lấy hệ thống hiện có làm nền tảng' },
  { km_id: '6587b408-ef39-1437-2cfd-6f15e6515f0a', expression: 'ハードウェア', reading: 'ハードウェア', meaning: 'Phần cứng' },
  { km_id: '903b496d-9bcd-500e-adbf-82fc56b35eba', expression: '開発環境', reading: 'かいはつかんきょう', meaning: 'Môi trường phát triển' },
  { km_id: 'e442e655-659f-d07f-d48c-5b05efc360f6', expression: '誠にありがとうございます', reading: 'まことにありがとうございます', meaning: 'Thành thật cảm ơn' },
  { km_id: '722da845-45c8-5448-961c-34aa08bcc828', expression: '説明していただかなくても問題ありません', reading: 'せつめいしていただかなくてももんだいありません', meaning: 'Không cần giải thích cũng không sao' },
  { km_id: '8d15cccc-d5ed-55b2-9147-9cb3b345253a', expression: 'その場で質問してください', reading: 'そのばでしつもんしてください', meaning: 'Xin hãy hỏi ngay tại chỗ' },
  { km_id: '5c22f3dc-fdc5-b702-0b56-6203ef25a169', expression: '企業', reading: 'きぎょう', meaning: 'Doanh nghiệp, công ty' },
  { km_id: 'ef348228-7c6a-535a-87c7-8c7137fd3adf', expression: '紹介する', reading: 'しょうかいする', meaning: 'Xin giới thiệu' },
  { km_id: '78edbb16-92a6-8e5f-301e-0b473fc42dc7', expression: 'リリースノート', reading: 'リリースノート', meaning: 'Ghi chú phát hành (release note)' },
  { km_id: 'a8b679b2-300e-ef3d-5611-bb247447413d', expression: '原因を分析する', reading: 'げんいんをぶんせきする', meaning: 'Phân tích nguyên nhân' },
  { km_id: 'fd7b5d66-638a-5e57-86ce-330af31270f2', expression: '要件通り', reading: 'ようけんどおり', meaning: 'Đúng theo yêu cầu' }
];

let sql = `-- ====================================================================
-- SEED REALISTIC QUIZ PERFORMANCE DATA FOR ALL 7 QUESTION TYPES
-- Targets: buibuigoc@gmail.com & hoathse184053@fpt.edu.vn
-- Safe wipe: DELETE FROM srs.quizzes WHERE id::text LIKE 'ffff0000-%';
-- ====================================================================
BEGIN;

-- 1. Insert 7 Canonical Question Types
`;

QUESTION_TYPES.forEach(qt => {
  sql += `INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('${qt.id}', '${qt.code}', '${qt.name}', '${qt.desc}', ${qt.expectedSec}, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();\n`;
});

sql += `\n-- 2. Insert Bank Questions for all 7 Question Types x 15 Vocabulary Items\n`;

// Generate questions for each vocab x question type
// bq ID format: ffff0000-0003-0000-XXXX-YYYYYYYYYYYY
let bqCounter = 0;
const questionMap = {}; // key: `${vocabIdx}_${qtCode}` -> questionId

VOCABULARY.forEach((v, vIdx) => {
  QUESTION_TYPES.forEach((qt, qtIdx) => {
    bqCounter++;
    const hex = bqCounter.toString(16).padStart(12, '0');
    const qId = `ffff0000-0003-0000-0001-${hex}`;
    questionMap[`${vIdx}_${qt.code}`] = qId;

    let questionText = '';
    let correctAnswer = '';
    let answers = [];

    switch (qt.code) {
      case 'WORD_TO_MEANING':
        questionText = `Ý nghĩa tiếng Việt của từ 「${v.expression}」 (${v.reading}) là gì?`;
        correctAnswer = v.meaning;
        answers = [v.meaning, 'Không liên quan', 'Từ trái nghĩa', 'Giải thích khác'];
        break;
      case 'KANJI_TO_READING':
        questionText = `Cách đọc Hiragana của từ 「${v.expression}」 là gì?`;
        correctAnswer = v.reading;
        answers = [v.reading, v.reading + 'い', 'お' + v.reading, 'は' + v.reading];
        break;
      case 'READING_TO_KANJI':
        questionText = `Chữ Kanji nào có cách đọc là 「${v.reading}」 (nghĩa: ${v.meaning})?`;
        correctAnswer = v.expression;
        answers = [v.expression, '同音異義語', '誤記漢字', '類義語'];
        break;
      case 'TYPE_READING':
        questionText = `Gõ cách đọc Hiragana của từ: 「${v.expression}」`;
        correctAnswer = v.reading;
        answers = [v.reading];
        break;
      case 'TEXT_CLOZE':
        questionText = `Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」`;
        correctAnswer = v.expression;
        answers = [v.expression, '他単語A', '他単語B', '他単語C'];
        break;
      case 'VIDEO_CLOZE':
        questionText = `Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:`;
        correctAnswer = v.expression;
        answers = [v.expression, '選択肢A', '選択肢B', '選択肢C'];
        break;
      case 'AUDIO_DICTATION':
        questionText = `Nghe audio và gõ lại câu hoàn chỉnh: 「${v.expression}」`;
        correctAnswer = v.expression;
        answers = [v.expression];
        break;
    }

    const answersJson = JSON.stringify(answers).replace(/'/g, "''");
    const safeQText = questionText.replace(/'/g, "''");
    const safeCorrect = correctAnswer.replace(/'/g, "''");

    sql += `INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('${qId}', '${v.km_id}', (SELECT id FROM srs.question_types WHERE code = '${qt.code}'), '${safeQText}', '${answersJson}'::jsonb, '${safeCorrect}', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;\n`;
  });
});

// Now generate for each user:
USERS.forEach((u, uIdx) => {
  sql += `\n-- ====================================================================
-- 3. Data for User: ${u.email} (${u.id})
-- ====================================================================\n`;

  // 3.1 Saved Items for all 15 vocabularies
  const userSavedMap = {}; // vocabIdx -> savedItemId
  VOCABULARY.forEach((v, vIdx) => {
    const hex = (uIdx * 100 + vIdx + 1).toString(16).padStart(12, '0');
    const siId = `ffff0000-0004-0000-0001-${hex}`;
    userSavedMap[vIdx] = siId;

    sql += `INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('${siId}', '${u.id}', '${v.km_id}', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;\n`;
  });

  // 3.2 Distribute questions into 8 realistic Quiz Sessions spread across the last 14 days
  // Day offsets: 12, 10, 8, 6, 4, 3, 2, 1 days ago
  const QUIZ_SESSIONS = [
    { offsetDays: 12, mode: 'SrsReview' },
    { offsetDays: 10, mode: 'PracticeAll' },
    { offsetDays: 8, mode: 'SrsReview' },
    { offsetDays: 6, mode: 'SrsReview' },
    { offsetDays: 4, mode: 'PracticeAll' },
    { offsetDays: 3, mode: 'SrsReview' },
    { offsetDays: 2, mode: 'SrsReview' },
    { offsetDays: 1, mode: 'PracticeAll' }
  ];

  // We want to generate exact total items per question type matching our targets:
  // WORD_TO_MEANING: 25 items
  // KANJI_TO_READING: 20 items
  // READING_TO_KANJI: 18 items
  // TYPE_READING: 15 items
  // TEXT_CLOZE: 16 items
  // VIDEO_CLOZE: 12 items
  // AUDIO_DICTATION: 14 items
  // Total: 120 items across 8 sessions = 15 items per session!

  // Prepare all items to distribute:
  const allAttemptItems = [];
  QUESTION_TYPES.forEach(qt => {
    let wrongRemaining = qt.totalQuestions - qt.correctCount;
    for (let i = 0; i < qt.totalQuestions; i++) {
      // Pick a vocab index
      const vIdx = i % VOCABULARY.length;
      let isCorrect = true;
      let timeSpentMs = Math.round((qt.targetAvgSec * 1000) + ((Math.random() - 0.5) * 3000));
      if (timeSpentMs < 2000) timeSpentMs = 2000;

      // Assign wrong answers to designated weak words
      if (qt.wrongIndices.includes(vIdx) && wrongRemaining > 0) {
        isCorrect = false;
        wrongRemaining--;
        // For wrong answers, learners usually take longer
        timeSpentMs = Math.round(qt.targetAvgSec * 1250 + (Math.random() * 3000));
      }

      allAttemptItems.push({
        qtCode: qt.code,
        vIdx,
        isCorrect,
        timeSpentMs
      });
    }
  });

  // Shuffle slightly so sessions have a mix of question types
  // Partition into 8 chunks (15 items each)
  const chunkSize = Math.ceil(allAttemptItems.length / QUIZ_SESSIONS.length); // 15
  let itemGlobalCounter = 0;

  QUIZ_SESSIONS.forEach((sess, sIdx) => {
    const chunk = allAttemptItems.slice(sIdx * chunkSize, (sIdx + 1) * chunkSize);
    if (chunk.length === 0) return;

    const quizHex = (uIdx * 1000 + sIdx + 1).toString(16).padStart(12, '0');
    const quizId = `ffff0000-0001-0000-0001-${quizHex}`;
    const attemptId = `ffff0000-0006-0000-0001-${quizHex}`;

    const correctInChunk = chunk.filter(c => c.isCorrect).length;
    const score = Math.round((correctInChunk / chunk.length) * 1000) / 10; // e.g. 80.0

    const dateExpr = `NOW() - INTERVAL '${sess.offsetDays} days' - INTERVAL '${sIdx * 45} minutes'`;

    // Insert Quiz
    sql += `\n-- Quiz ${sIdx + 1} for ${u.email} (${sess.offsetDays} days ago, mode ${sess.mode})
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('${quizId}', '${u.id}', ${chunk.length}, ${dateExpr})
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;\n`;

    // Insert Quiz Attempt
    sql += `INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('${attemptId}', '${u.id}', '${quizId}', 'Completed', '${sess.mode}', ${chunk.length}, ${chunk.length}, ${correctInChunk}, ${score}, ${dateExpr} + INTERVAL '30 minutes', true, ${dateExpr} + INTERVAL '12 minutes', ${dateExpr}, ${dateExpr} + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;\n`;

    // Insert Quiz Items and Quiz Attempt Items
    chunk.forEach((item, seq) => {
      itemGlobalCounter++;
      const itemHex = (uIdx * 100000 + itemGlobalCounter).toString(16).padStart(12, '0');
      const qiId = `ffff0000-0005-0000-0001-${itemHex}`;
      const qaiId = `ffff0000-0007-0000-0001-${itemHex}`;

      const bqId = questionMap[`${item.vIdx}_${item.qtCode}`];
      const siId = userSavedMap[item.vIdx];
      const vocab = VOCABULARY[item.vIdx];

      const safeQ = `Câu hỏi cho ${vocab.expression}`.replace(/'/g, "''");
      const safeA = vocab.reading.replace(/'/g, "''");
      const safeSelected = (item.isCorrect ? vocab.reading : 'Sai lựa chọn').replace(/'/g, "''");

      sql += `INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('${qiId}', '${quizId}', '${siId}', '${bqId}', ${seq + 1}, '${safeQ}', '["${safeA}"]'::jsonb, '${safeA}', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;\n`;

      sql += `INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('${qaiId}', '${attemptId}', '${qiId}', '${safeSelected}', ${item.isCorrect}, ${item.timeSpentMs}, '${item.isCorrect ? 'Chính xác' : 'Cần ôn lại'}', ${dateExpr} + INTERVAL '${seq * 40} seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;\n`;
    });
  });
});

sql += `\nCOMMIT;\n`;

// Write out SQL file with UTF-8
const outputPath = path.join(__dirname, 'seed_quiz_diagnostics.sql');
fs.writeFileSync(outputPath, sql, { encoding: 'utf8' });
console.log(`Successfully generated SQL seed file: ${outputPath}`);
console.log(`File size: ${fs.statSync(outputPath).size} bytes`);
