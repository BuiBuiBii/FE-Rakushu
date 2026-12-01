-- ====================================================================
-- SEED REALISTIC QUIZ PERFORMANCE DATA FOR ALL 7 QUESTION TYPES
-- Targets: buibuigoc@gmail.com & hoathse184053@fpt.edu.vn
-- Safe wipe: DELETE FROM srs.quizzes WHERE id::text LIKE 'ffff0000-%';
-- ====================================================================
BEGIN;

-- 1. Insert 7 Canonical Question Types
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000001', 'WORD_TO_MEANING', 'Từ vựng sang Ý nghĩa', 'Chọn nghĩa tiếng Việt của từ vựng tiếng Nhật', 15, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000002', 'KANJI_TO_READING', 'Kanji sang Cách đọc (Hiragana)', 'Chọn cách đọc Hiragana đúng của chữ Hán', 15, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000003', 'READING_TO_KANJI', 'Cách đọc sang Kanji', 'Chọn chữ Hán đúng từ cách đọc Hiragana', 15, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000004', 'TYPE_READING', 'Gõ cách đọc', 'Gõ cách đọc Hiragana chính xác của từ vựng/chữ Hán', 20, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000005', 'TEXT_CLOZE', 'Điền câu', 'Điền từ vựng phù hợp vào chỗ trống trong câu văn', 30, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000006', 'VIDEO_CLOZE', 'Điền từ qua Video', 'Nghe đoạn hội thoại video thực tế và chọn từ điền vào chỗ trống', 45, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();
INSERT INTO srs.question_types (id, code, name, description, expected_duration_seconds, is_active, created_at, updated_at)
VALUES ('ffff0000-0000-0000-0001-000000000007', 'AUDIO_DICTATION', 'Nghe chép chính tả', 'Nghe phát âm chuẩn và gõ lại câu/từ hoàn chỉnh', 45, true, NOW(), NOW())
ON CONFLICT (code) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  expected_duration_seconds = EXCLUDED.expected_duration_seconds,
  is_active = true,
  updated_at = NOW();

-- 2. Insert Bank Questions for all 7 Question Types x 15 Vocabulary Items
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000001', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「予定」 (よてい) là gì?', '["Dự định, kế hoạch","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Dự định, kế hoạch', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000002', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「予定」 là gì?', '["よてい","よていい","およてい","はよてい"]'::jsonb, 'よてい', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000003', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「よてい」 (nghĩa: Dự định, kế hoạch)?', '["予定","同音異義語","誤記漢字","類義語"]'::jsonb, '予定', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000004', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「予定」', '["よてい"]'::jsonb, 'よてい', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000005', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["予定","他単語A","他単語B","他単語C"]'::jsonb, '予定', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000006', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["予定","選択肢A","選択肢B","選択肢C"]'::jsonb, '予定', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000007', 'b79bf3a9-859a-504a-9ba6-f23509786428', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「予定」', '["予定"]'::jsonb, '予定', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000008', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「修正すべき点」 (しゅうせいすべきてん) là gì?', '["Những điểm cần sửa","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Những điểm cần sửa', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000009', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「修正すべき点」 là gì?', '["しゅうせいすべきてん","しゅうせいすべきてんい","おしゅうせいすべきてん","はしゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000a', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「しゅうせいすべきてん」 (nghĩa: Những điểm cần sửa)?', '["修正すべき点","同音異義語","誤記漢字","類義語"]'::jsonb, '修正すべき点', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000b', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「修正すべき点」', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000c', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["修正すべき点","他単語A","他単語B","他単語C"]'::jsonb, '修正すべき点', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000d', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["修正すべき点","選択肢A","選択肢B","選択肢C"]'::jsonb, '修正すべき点', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000e', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「修正すべき点」', '["修正すべき点"]'::jsonb, '修正すべき点', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000000f', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「1点だけお願い」 (いってんだけおねがい) là gì?', '["Chỉ xin nhờ một việc","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Chỉ xin nhờ một việc', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000010', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「1点だけお願い」 là gì?', '["いってんだけおねがい","いってんだけおねがいい","おいってんだけおねがい","はいってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000011', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「いってんだけおねがい」 (nghĩa: Chỉ xin nhờ một việc)?', '["1点だけお願い","同音異義語","誤記漢字","類義語"]'::jsonb, '1点だけお願い', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000012', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「1点だけお願い」', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000013', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["1点だけお願い","他単語A","他単語B","他単語C"]'::jsonb, '1点だけお願い', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000014', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["1点だけお願い","選択肢A","選択肢B","選択肢C"]'::jsonb, '1点だけお願い', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000015', '9059c59f-20f5-5036-967d-48f9d1223f2c', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「1点だけお願い」', '["1点だけお願い"]'::jsonb, '1点だけお願い', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000016', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「切り分け」 (きりわけ) là gì?', '["Phân loại / tách bạch (để xác định bên nào xử lý)","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Phân loại / tách bạch (để xác định bên nào xử lý)', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000017', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「切り分け」 là gì?', '["きりわけ","きりわけい","おきりわけ","はきりわけ"]'::jsonb, 'きりわけ', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000018', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「きりわけ」 (nghĩa: Phân loại / tách bạch (để xác định bên nào xử lý))?', '["切り分け","同音異義語","誤記漢字","類義語"]'::jsonb, '切り分け', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000019', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「切り分け」', '["きりわけ"]'::jsonb, 'きりわけ', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001a', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["切り分け","他単語A","他単語B","他単語C"]'::jsonb, '切り分け', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001b', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["切り分け","選択肢A","選択肢B","選択肢C"]'::jsonb, '切り分け', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001c', '12947700-c31d-5530-9846-fb17df0ad964', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「切り分け」', '["切り分け"]'::jsonb, '切り分け', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001d', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「既存システムをベースにする」 (きそんシステムをベースにする) là gì?', '["Lấy hệ thống hiện có làm nền tảng","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Lấy hệ thống hiện có làm nền tảng', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001e', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「既存システムをベースにする」 là gì?', '["きそんシステムをベースにする","きそんシステムをベースにするい","おきそんシステムをベースにする","はきそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000001f', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「きそんシステムをベースにする」 (nghĩa: Lấy hệ thống hiện có làm nền tảng)?', '["既存システムをベースにする","同音異義語","誤記漢字","類義語"]'::jsonb, '既存システムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000020', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「既存システムをベースにする」', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000021', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["既存システムをベースにする","他単語A","他単語B","他単語C"]'::jsonb, '既存システムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000022', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["既存システムをベースにする","選択肢A","選択肢B","選択肢C"]'::jsonb, '既存システムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000023', '788411a3-4508-3b31-c013-2299dbc0b470', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「既存システムをベースにする」', '["既存システムをベースにする"]'::jsonb, '既存システムをベースにする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000024', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「ハードウェア」 (ハードウェア) là gì?', '["Phần cứng","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Phần cứng', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000025', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「ハードウェア」 là gì?', '["ハードウェア","ハードウェアい","おハードウェア","はハードウェア"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000026', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「ハードウェア」 (nghĩa: Phần cứng)?', '["ハードウェア","同音異義語","誤記漢字","類義語"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000027', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「ハードウェア」', '["ハードウェア"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000028', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["ハードウェア","他単語A","他単語B","他単語C"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000029', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["ハードウェア","選択肢A","選択肢B","選択肢C"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002a', '6587b408-ef39-1437-2cfd-6f15e6515f0a', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「ハードウェア」', '["ハードウェア"]'::jsonb, 'ハードウェア', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002b', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「開発環境」 (かいはつかんきょう) là gì?', '["Môi trường phát triển","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Môi trường phát triển', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002c', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「開発環境」 là gì?', '["かいはつかんきょう","かいはつかんきょうい","おかいはつかんきょう","はかいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002d', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「かいはつかんきょう」 (nghĩa: Môi trường phát triển)?', '["開発環境","同音異義語","誤記漢字","類義語"]'::jsonb, '開発環境', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002e', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「開発環境」', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000002f', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["開発環境","他単語A","他単語B","他単語C"]'::jsonb, '開発環境', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000030', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["開発環境","選択肢A","選択肢B","選択肢C"]'::jsonb, '開発環境', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000031', '903b496d-9bcd-500e-adbf-82fc56b35eba', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「開発環境」', '["開発環境"]'::jsonb, '開発環境', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000032', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「誠にありがとうございます」 (まことにありがとうございます) là gì?', '["Thành thật cảm ơn","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Thành thật cảm ơn', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000033', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「誠にありがとうございます」 là gì?', '["まことにありがとうございます","まことにありがとうございますい","おまことにありがとうございます","はまことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000034', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「まことにありがとうございます」 (nghĩa: Thành thật cảm ơn)?', '["誠にありがとうございます","同音異義語","誤記漢字","類義語"]'::jsonb, '誠にありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000035', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「誠にありがとうございます」', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000036', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["誠にありがとうございます","他単語A","他単語B","他単語C"]'::jsonb, '誠にありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000037', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["誠にありがとうございます","選択肢A","選択肢B","選択肢C"]'::jsonb, '誠にありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000038', 'e442e655-659f-d07f-d48c-5b05efc360f6', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「誠にありがとうございます」', '["誠にありがとうございます"]'::jsonb, '誠にありがとうございます', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000039', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「説明していただかなくても問題ありません」 (せつめいしていただかなくてももんだいありません) là gì?', '["Không cần giải thích cũng không sao","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Không cần giải thích cũng không sao', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003a', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「説明していただかなくても問題ありません」 là gì?', '["せつめいしていただかなくてももんだいありません","せつめいしていただかなくてももんだいありませんい","おせつめいしていただかなくてももんだいありません","はせつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003b', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「せつめいしていただかなくてももんだいありません」 (nghĩa: Không cần giải thích cũng không sao)?', '["説明していただかなくても問題ありません","同音異義語","誤記漢字","類義語"]'::jsonb, '説明していただかなくても問題ありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003c', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「説明していただかなくても問題ありません」', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003d', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["説明していただかなくても問題ありません","他単語A","他単語B","他単語C"]'::jsonb, '説明していただかなくても問題ありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003e', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["説明していただかなくても問題ありません","選択肢A","選択肢B","選択肢C"]'::jsonb, '説明していただかなくても問題ありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000003f', '722da845-45c8-5448-961c-34aa08bcc828', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「説明していただかなくても問題ありません」', '["説明していただかなくても問題ありません"]'::jsonb, '説明していただかなくても問題ありません', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000040', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「その場で質問してください」 (そのばでしつもんしてください) là gì?', '["Xin hãy hỏi ngay tại chỗ","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Xin hãy hỏi ngay tại chỗ', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000041', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「その場で質問してください」 là gì?', '["そのばでしつもんしてください","そのばでしつもんしてくださいい","おそのばでしつもんしてください","はそのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000042', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「そのばでしつもんしてください」 (nghĩa: Xin hãy hỏi ngay tại chỗ)?', '["その場で質問してください","同音異義語","誤記漢字","類義語"]'::jsonb, 'その場で質問してください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000043', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「その場で質問してください」', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000044', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["その場で質問してください","他単語A","他単語B","他単語C"]'::jsonb, 'その場で質問してください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000045', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["その場で質問してください","選択肢A","選択肢B","選択肢C"]'::jsonb, 'その場で質問してください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000046', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「その場で質問してください」', '["その場で質問してください"]'::jsonb, 'その場で質問してください', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000047', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「企業」 (きぎょう) là gì?', '["Doanh nghiệp, công ty","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Doanh nghiệp, công ty', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000048', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「企業」 là gì?', '["きぎょう","きぎょうい","おきぎょう","はきぎょう"]'::jsonb, 'きぎょう', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000049', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「きぎょう」 (nghĩa: Doanh nghiệp, công ty)?', '["企業","同音異義語","誤記漢字","類義語"]'::jsonb, '企業', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004a', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「企業」', '["きぎょう"]'::jsonb, 'きぎょう', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004b', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["企業","他単語A","他単語B","他単語C"]'::jsonb, '企業', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004c', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["企業","選択肢A","選択肢B","選択肢C"]'::jsonb, '企業', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004d', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「企業」', '["企業"]'::jsonb, '企業', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004e', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「紹介する」 (しょうかいする) là gì?', '["Xin giới thiệu","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Xin giới thiệu', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000004f', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「紹介する」 là gì?', '["しょうかいする","しょうかいするい","おしょうかいする","はしょうかいする"]'::jsonb, 'しょうかいする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000050', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「しょうかいする」 (nghĩa: Xin giới thiệu)?', '["紹介する","同音異義語","誤記漢字","類義語"]'::jsonb, '紹介する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000051', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「紹介する」', '["しょうかいする"]'::jsonb, 'しょうかいする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000052', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["紹介する","他単語A","他単語B","他単語C"]'::jsonb, '紹介する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000053', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["紹介する","選択肢A","選択肢B","選択肢C"]'::jsonb, '紹介する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000054', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「紹介する」', '["紹介する"]'::jsonb, '紹介する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000055', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「リリースノート」 (リリースノート) là gì?', '["Ghi chú phát hành (release note)","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Ghi chú phát hành (release note)', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000056', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「リリースノート」 là gì?', '["リリースノート","リリースノートい","おリリースノート","はリリースノート"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000057', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「リリースノート」 (nghĩa: Ghi chú phát hành (release note))?', '["リリースノート","同音異義語","誤記漢字","類義語"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000058', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「リリースノート」', '["リリースノート"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000059', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["リリースノート","他単語A","他単語B","他単語C"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005a', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["リリースノート","選択肢A","選択肢B","選択肢C"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005b', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「リリースノート」', '["リリースノート"]'::jsonb, 'リリースノート', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005c', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「原因を分析する」 (げんいんをぶんせきする) là gì?', '["Phân tích nguyên nhân","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Phân tích nguyên nhân', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005d', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「原因を分析する」 là gì?', '["げんいんをぶんせきする","げんいんをぶんせきするい","おげんいんをぶんせきする","はげんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005e', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「げんいんをぶんせきする」 (nghĩa: Phân tích nguyên nhân)?', '["原因を分析する","同音異義語","誤記漢字","類義語"]'::jsonb, '原因を分析する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-00000000005f', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「原因を分析する」', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000060', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["原因を分析する","他単語A","他単語B","他単語C"]'::jsonb, '原因を分析する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000061', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["原因を分析する","選択肢A","選択肢B","選択肢C"]'::jsonb, '原因を分析する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000062', 'a8b679b2-300e-ef3d-5611-bb247447413d', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「原因を分析する」', '["原因を分析する"]'::jsonb, '原因を分析する', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000063', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'WORD_TO_MEANING'), 'Ý nghĩa tiếng Việt của từ 「要件通り」 (ようけんどおり) là gì?', '["Đúng theo yêu cầu","Không liên quan","Từ trái nghĩa","Giải thích khác"]'::jsonb, 'Đúng theo yêu cầu', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000064', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'KANJI_TO_READING'), 'Cách đọc Hiragana của từ 「要件通り」 là gì?', '["ようけんどおり","ようけんどおりい","おようけんどおり","はようけんどおり"]'::jsonb, 'ようけんどおり', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000065', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'READING_TO_KANJI'), 'Chữ Kanji nào có cách đọc là 「ようけんどおり」 (nghĩa: Đúng theo yêu cầu)?', '["要件通り","同音異義語","誤記漢字","類義語"]'::jsonb, '要件通り', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000066', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'TYPE_READING'), 'Gõ cách đọc Hiragana của từ: 「要件通り」', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000067', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'TEXT_CLOZE'), 'Chọn từ thích hợp điền vào chỗ trống: 「プロジェクトの（　　）を確認する。」', '["要件通り","他単語A","他単語B","他単語C"]'::jsonb, '要件通り', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000068', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'VIDEO_CLOZE'), 'Nghe video và điền từ còn thiếu vào câu thoại của diễn viên:', '["要件通り","選択肢A","選択肢B","選択肢C"]'::jsonb, '要件通り', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;
INSERT INTO srs.questions (id, knowledge_meaning_id, question_type_id, question, answers, correct_answer, explanation, is_active, status, source_type, media_type, created_at, updated_at)
VALUES ('ffff0000-0003-0000-0001-000000000069', 'fd7b5d66-638a-5e57-86ce-330af31270f2', (SELECT id FROM srs.question_types WHERE code = 'AUDIO_DICTATION'), 'Nghe audio và gõ lại câu hoàn chỉnh: 「要件通り」', '["要件通り"]'::jsonb, '要件通り', 'Giải thích chi tiết cho câu hỏi', true, 'Published', 'Curator', 'NONE', NOW(), NOW())
ON CONFLICT (id) DO UPDATE SET
  question = EXCLUDED.question,
  answers = EXCLUDED.answers,
  correct_answer = EXCLUDED.correct_answer;

-- ====================================================================
-- 3. Data for User: buibuigoc@gmail.com (c0eb673f-b3e2-4219-b0a1-43d805b7c380)
-- ====================================================================
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000001', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'b79bf3a9-859a-504a-9ba6-f23509786428', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000002', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000003', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '9059c59f-20f5-5036-967d-48f9d1223f2c', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000004', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '12947700-c31d-5530-9846-fb17df0ad964', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000005', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '788411a3-4508-3b31-c013-2299dbc0b470', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000006', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '6587b408-ef39-1437-2cfd-6f15e6515f0a', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000007', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '903b496d-9bcd-500e-adbf-82fc56b35eba', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000008', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'e442e655-659f-d07f-d48c-5b05efc360f6', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000009', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '722da845-45c8-5448-961c-34aa08bcc828', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000a', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000b', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000c', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000d', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000e', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'a8b679b2-300e-ef3d-5611-bb247447413d', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000000f', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'fd7b5d66-638a-5e57-86ce-330af31270f2', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;

-- Quiz 1 for buibuigoc@gmail.com (12 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000001', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000001', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000001', 'Completed', 'SrsReview', 15, 15, 13, 86.7, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000001', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000001', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000001', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000001', 'よてい', true, 9290, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000002', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-000000000008', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000002', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000002', 'しゅうせいすべきてん', true, 7708, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000003', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-00000000000f', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000003', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000003', 'いってんだけおねがい', true, 9251, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000004', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000016', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000004', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000004', 'Sai lựa chọn', false, 13199, 'Cần ôn lại', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000005', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-00000000001d', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000005', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000005', 'Sai lựa chọn', false, 11235, 'Cần ôn lại', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000006', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000024', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000006', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000006', 'ハードウェア', true, 7664, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000007', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002b', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000007', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000007', 'かいはつかんきょう', true, 7266, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000008', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000032', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000008', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000008', 'まことにありがとうございます', true, 8407, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000009', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-000000000039', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000009', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-000000000009', 'せつめいしていただかなくてももんだいありません', true, 7933, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000a', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000040', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000a', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000a', 'そのばでしつもんしてください', true, 9149, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000b', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-000000000047', 11, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000b', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000b', 'きぎょう', true, 8630, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000c', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-00000000004e', 12, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000c', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000c', 'しょうかいする', true, 8296, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000d', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-000000000055', 13, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000d', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000d', 'リリースノート', true, 7244, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000e', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-00000000005c', 14, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000e', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000e', 'げんいんをぶんせきする', true, 7967, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000000f', 'ffff0000-0001-0000-0001-000000000001', 'ffff0000-0004-0000-0001-00000000000f', 'ffff0000-0003-0000-0001-000000000063', 15, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000000f', 'ffff0000-0006-0000-0001-000000000001', 'ffff0000-0005-0000-0001-00000000000f', 'ようけんどおり', true, 7761, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 2 for buibuigoc@gmail.com (10 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000002', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000002', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000002', 'Completed', 'PracticeAll', 15, 15, 13, 86.7, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000010', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000001', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000010', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000010', 'よてい', true, 7933, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000011', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-000000000008', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000011', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000011', 'しゅうせいすべきてん', true, 7072, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000012', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-00000000000f', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000012', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000012', 'いってんだけおねがい', true, 8260, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000013', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000016', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000013', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000013', 'きりわけ', true, 8942, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000014', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-00000000001d', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000014', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000014', 'きそんシステムをベースにする', true, 8986, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000015', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000024', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000015', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000015', 'ハードウェア', true, 9677, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000016', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002b', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000016', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000016', 'かいはつかんきょう', true, 7568, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000017', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000032', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000017', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000017', 'まことにありがとうございます', true, 7225, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000018', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-000000000039', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000018', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000018', 'せつめいしていただかなくてももんだいありません', true, 7216, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000019', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000040', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000019', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-000000000019', 'そのばでしつもんしてください', true, 7092, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001a', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000002', 11, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001a', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-00000000001a', 'Sai lựa chọn', false, 16135, 'Cần ôn lại', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001b', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-000000000009', 12, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001b', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-00000000001b', 'Sai lựa chọn', false, 14668, 'Cần ôn lại', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001c', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000010', 13, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001c', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-00000000001c', 'いってんだけおねがい', true, 10330, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001d', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000017', 14, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001d', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-00000000001d', 'きりわけ', true, 10827, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001e', 'ffff0000-0001-0000-0001-000000000002', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-00000000001e', 15, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001e', 'ffff0000-0006-0000-0001-000000000002', 'ffff0000-0005-0000-0001-00000000001e', 'きそんシステムをベースにする', true, 11886, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 3 for buibuigoc@gmail.com (8 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000003', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000003', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000003', 'Completed', 'SrsReview', 15, 15, 14, 93.3, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000001f', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000025', 1, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000001f', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-00000000001f', 'ハードウェア', true, 10946, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000020', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002c', 2, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000020', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000020', 'Sai lựa chọn', false, 15862, 'Cần ôn lại', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000021', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000033', 3, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000021', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000021', 'まことにありがとうございます', true, 12836, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000022', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003a', 4, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000022', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000022', 'せつめいしていただかなくてももんだいありません', true, 12809, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000023', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000041', 5, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000023', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000023', 'そのばでしつもんしてください', true, 10733, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000024', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-000000000048', 6, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000024', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000024', 'きぎょう', true, 10223, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000025', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-00000000004f', 7, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000025', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000025', 'しょうかいする', true, 10579, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000026', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-000000000056', 8, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000026', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000026', 'リリースノート', true, 12136, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000027', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-00000000005d', 9, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000027', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000027', 'げんいんをぶんせきする', true, 11824, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000028', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-00000000000f', 'ffff0000-0003-0000-0001-000000000064', 10, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000028', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000028', 'ようけんどおり', true, 12946, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000029', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000002', 11, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000029', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-000000000029', 'よてい', true, 12813, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002a', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-000000000009', 12, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002a', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-00000000002a', 'しゅうせいすべきてん', true, 11765, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002b', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000010', 13, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002b', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-00000000002b', 'いってんだけおねがい', true, 11198, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002c', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000017', 14, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002c', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-00000000002c', 'きりわけ', true, 10639, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002d', 'ffff0000-0001-0000-0001-000000000003', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-00000000001e', 15, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002d', 'ffff0000-0006-0000-0001-000000000003', 'ffff0000-0005-0000-0001-00000000002d', 'きそんシステムをベースにする', true, 12436, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 4 for buibuigoc@gmail.com (6 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000004', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000004', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000004', 'Completed', 'SrsReview', 15, 15, 11, 73.3, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002e', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000003', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002e', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-00000000002e', 'よてい', true, 13628, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000002f', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000a', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000002f', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-00000000002f', 'しゅうせいすべきてん', true, 14311, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000030', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000011', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000030', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000030', 'Sai lựa chọn', false, 18432, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000031', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000018', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000031', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000031', 'きりわけ', true, 14155, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000032', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-00000000001f', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000032', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000032', 'きそんシステムをベースにする', true, 14494, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000033', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000026', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000033', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000033', 'Sai lựa chọn', false, 17590, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000034', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002d', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000034', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000034', 'かいはつかんきょう', true, 12431, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000035', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000034', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000035', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000035', 'Sai lựa chọn', false, 19968, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000036', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003b', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000036', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000036', 'せつめいしていただかなくてももんだいありません', true, 13274, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000037', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000042', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000037', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000037', 'Sai lựa chọn', false, 18723, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000038', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-000000000049', 11, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000038', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000038', 'きぎょう', true, 12879, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000039', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-000000000050', 12, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000039', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-000000000039', 'しょうかいする', true, 13760, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003a', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-000000000057', 13, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003a', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-00000000003a', 'リリースノート', true, 15228, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003b', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-00000000005e', 14, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003b', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-00000000003b', 'げんいんをぶんせきする', true, 14700, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003c', 'ffff0000-0001-0000-0001-000000000004', 'ffff0000-0004-0000-0001-00000000000f', 'ffff0000-0003-0000-0001-000000000065', 15, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003c', 'ffff0000-0006-0000-0001-000000000004', 'ffff0000-0005-0000-0001-00000000003c', 'ようけんどおり', true, 15064, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 5 for buibuigoc@gmail.com (4 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000005', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000005', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000005', 'Completed', 'PracticeAll', 15, 15, 10, 66.7, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003d', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000003', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003d', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-00000000003d', 'よてい', true, 12965, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003e', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000a', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003e', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-00000000003e', 'しゅうせいすべきてん', true, 15285, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000003f', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000011', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000003f', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-00000000003f', 'いってんだけおねがい', true, 14869, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000040', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000004', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000040', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000040', 'よてい', true, 22027, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000041', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000b', 5, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000041', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000041', 'Sai lựa chọn', false, 29905, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000042', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000012', 6, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000042', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000042', 'いってんだけおねがい', true, 21407, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000043', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-000000000019', 7, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000043', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000043', 'Sai lựa chọn', false, 29403, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000044', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-000000000020', 8, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000044', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000044', 'Sai lựa chọn', false, 29355, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000045', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000027', 9, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000045', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000045', 'ハードウェア', true, 20958, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000046', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002e', 10, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000046', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000046', 'Sai lựa chọn', false, 29063, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000047', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000035', 11, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000047', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000047', 'まことにありがとうございます', true, 23889, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000048', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003c', 12, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000048', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000048', 'Sai lựa chọn', false, 30638, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000049', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000043', 13, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000049', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-000000000049', 'そのばでしつもんしてください', true, 22128, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004a', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-00000000004a', 14, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004a', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-00000000004a', 'きぎょう', true, 23081, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004b', 'ffff0000-0001-0000-0001-000000000005', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-000000000051', 15, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004b', 'ffff0000-0006-0000-0001-000000000005', 'ffff0000-0005-0000-0001-00000000004b', 'しょうかいする', true, 21434, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 6 for buibuigoc@gmail.com (3 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000006', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000006', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000006', 'Completed', 'SrsReview', 15, 15, 12, 80, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004c', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-000000000058', 1, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004c', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-00000000004c', 'リリースノート', true, 23054, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004d', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-00000000005f', 2, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004d', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-00000000004d', 'げんいんをぶんせきする', true, 22002, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004e', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000f', 'ffff0000-0003-0000-0001-000000000066', 3, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004e', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-00000000004e', 'ようけんどおり', true, 23704, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000004f', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000005', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000004f', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-00000000004f', 'Sai lựa chọn', false, 33047, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000050', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000c', 5, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000050', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000050', 'しゅうせいすべきてん', true, 25362, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000051', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000013', 6, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000051', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000051', 'Sai lựa chọn', false, 30820, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000052', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-00000000001a', 7, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000052', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000052', 'きりわけ', true, 23950, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000053', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-000000000021', 8, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000053', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000053', 'きそんシステムをベースにする', true, 23299, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000054', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000028', 9, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000054', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000054', 'Sai lựa chọn', false, 32873, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000055', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-00000000002f', 10, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000055', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000055', 'かいはつかんきょう', true, 25736, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000056', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000036', 11, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000056', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000056', 'まことにありがとうございます', true, 24348, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000057', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003d', 12, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000057', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000057', 'せつめいしていただかなくてももんだいありません', true, 24545, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000058', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000044', 13, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000058', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000058', 'そのばでしつもんしてください', true, 25498, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000059', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-00000000004b', 14, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000059', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-000000000059', 'きぎょう', true, 25797, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005a', 'ffff0000-0001-0000-0001-000000000006', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-000000000052', 15, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005a', 'ffff0000-0006-0000-0001-000000000006', 'ffff0000-0005-0000-0001-00000000005a', 'しょうかいする', true, 23140, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 7 for buibuigoc@gmail.com (2 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000007', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000007', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000007', 'Completed', 'SrsReview', 15, 15, 12, 80, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005b', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-000000000059', 1, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005b', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-00000000005b', 'リリースノート', true, 25604, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005c', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-000000000060', 2, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005c', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-00000000005c', 'げんいんをぶんせきする', true, 23688, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005d', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-00000000000f', 'ffff0000-0003-0000-0001-000000000067', 3, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005d', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-00000000005d', 'ようけんどおり', true, 23049, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005e', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000005', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005e', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-00000000005e', 'よてい', true, 25916, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000005f', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000006', 5, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000005f', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-00000000005f', 'よてい', true, 38077, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000060', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000d', 6, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000060', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000060', 'しゅうせいすべきてん', true, 38798, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000061', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000014', 7, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000061', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000061', 'いってんだけおねがい', true, 37837, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000062', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-00000000001b', 8, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000062', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000062', 'Sai lựa chọn', false, 49420, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000063', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-000000000022', 9, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000063', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000063', 'きそんシステムをベースにする', true, 39326, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000064', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-000000000029', 10, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000064', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000064', 'ハードウェア', true, 38568, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000065', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-000000000030', 11, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000065', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000065', 'かいはつかんきょう', true, 39112, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000066', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000037', 12, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000066', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000066', 'Sai lựa chọn', false, 49343, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000067', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003e', 13, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000067', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000067', 'せつめいしていただかなくてももんだいありません', true, 37716, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000068', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000045', 14, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000068', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000068', 'Sai lựa chọn', false, 48665, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000069', 'ffff0000-0001-0000-0001-000000000007', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-00000000004c', 15, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000069', 'ffff0000-0006-0000-0001-000000000007', 'ffff0000-0005-0000-0001-000000000069', 'きぎょう', true, 37258, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 8 for buibuigoc@gmail.com (1 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-000000000008', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 15, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-000000000008', 'c0eb673f-b3e2-4219-b0a1-43d805b7c380', 'ffff0000-0001-0000-0001-000000000008', 'Completed', 'PracticeAll', 15, 15, 10, 66.7, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006a', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-000000000053', 1, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006a', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006a', 'しょうかいする', true, 39307, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006b', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000001', 'ffff0000-0003-0000-0001-000000000007', 2, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006b', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006b', 'よてい', true, 49211, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006c', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000002', 'ffff0000-0003-0000-0001-00000000000e', 3, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006c', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006c', 'Sai lựa chọn', false, 61057, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006d', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000003', 'ffff0000-0003-0000-0001-000000000015', 4, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006d', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006d', 'Sai lựa chọn', false, 60839, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006e', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000004', 'ffff0000-0003-0000-0001-00000000001c', 5, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006e', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006e', 'きりわけ', true, 48484, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000000006f', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000005', 'ffff0000-0003-0000-0001-000000000023', 6, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000000006f', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-00000000006f', 'Sai lựa chọn', false, 61127, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000070', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000006', 'ffff0000-0003-0000-0001-00000000002a', 7, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000070', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000070', 'ハードウェア', true, 49138, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000071', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000007', 'ffff0000-0003-0000-0001-000000000031', 8, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000071', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000071', 'Sai lựa chọn', false, 60633, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000072', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000008', 'ffff0000-0003-0000-0001-000000000038', 9, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000072', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000072', 'まことにありがとうございます', true, 47430, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000073', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-000000000009', 'ffff0000-0003-0000-0001-00000000003f', 10, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000073', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000073', 'Sai lựa chọn', false, 61999, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000074', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000a', 'ffff0000-0003-0000-0001-000000000046', 11, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000074', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000074', 'そのばでしつもんしてください', true, 47933, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000075', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000b', 'ffff0000-0003-0000-0001-00000000004d', 12, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000075', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000075', 'きぎょう', true, 47047, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000076', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000c', 'ffff0000-0003-0000-0001-000000000054', 13, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000076', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000076', 'しょうかいする', true, 48061, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000077', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000d', 'ffff0000-0003-0000-0001-00000000005b', 14, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000077', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000077', 'リリースノート', true, 46801, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000000078', 'ffff0000-0001-0000-0001-000000000008', 'ffff0000-0004-0000-0001-00000000000e', 'ffff0000-0003-0000-0001-000000000062', 15, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000000078', 'ffff0000-0006-0000-0001-000000000008', 'ffff0000-0005-0000-0001-000000000078', 'げんいんをぶんせきする', true, 46721, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- ====================================================================
-- 3. Data for User: hoathse184053@fpt.edu.vn (34e6bc3c-a891-41fa-8ae7-714b77144a4d)
-- ====================================================================
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000065', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'b79bf3a9-859a-504a-9ba6-f23509786428', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000066', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '7fdec1cf-9e15-5358-9a9d-f9b648991de6', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000067', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '9059c59f-20f5-5036-967d-48f9d1223f2c', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000068', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '12947700-c31d-5530-9846-fb17df0ad964', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000069', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '788411a3-4508-3b31-c013-2299dbc0b470', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006a', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '6587b408-ef39-1437-2cfd-6f15e6515f0a', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006b', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '903b496d-9bcd-500e-adbf-82fc56b35eba', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006c', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'e442e655-659f-d07f-d48c-5b05efc360f6', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006d', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '722da845-45c8-5448-961c-34aa08bcc828', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006e', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '8d15cccc-d5ed-55b2-9147-9cb3b345253a', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-00000000006f', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '5c22f3dc-fdc5-b702-0b56-6203ef25a169', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000070', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ef348228-7c6a-535a-87c7-8c7137fd3adf', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000071', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', '78edbb16-92a6-8e5f-301e-0b473fc42dc7', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000072', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'a8b679b2-300e-ef3d-5611-bb247447413d', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;
INSERT INTO srs.saved_items (id, user_id, knowledge_meaning_id, is_active, saved_at)
VALUES ('ffff0000-0004-0000-0001-000000000073', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'fd7b5d66-638a-5e57-86ce-330af31270f2', true, NOW() - INTERVAL '15 days')
ON CONFLICT (user_id, knowledge_meaning_id) DO UPDATE SET is_active = true;

-- Quiz 1 for hoathse184053@fpt.edu.vn (12 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003e9', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003e9', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003e9', 'Completed', 'SrsReview', 15, 15, 13, 86.7, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a1', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000001', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a1', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a1', 'よてい', true, 6902, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a2', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-000000000008', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a2', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a2', 'しゅうせいすべきてん', true, 8726, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a3', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-00000000000f', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a3', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a3', 'いってんだけおねがい', true, 8965, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a4', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000016', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a4', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a4', 'Sai lựa chọn', false, 10696, 'Cần ôn lại', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a5', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-00000000001d', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a5', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a5', 'Sai lựa chọn', false, 11347, 'Cần ôn lại', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a6', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000024', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a6', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a6', 'ハードウェア', true, 8906, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a7', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002b', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a7', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a7', 'かいはつかんきょう', true, 7471, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a8', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000032', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a8', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a8', 'まことにありがとうございます', true, 7059, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186a9', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-000000000039', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186a9', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186a9', 'せつめいしていただかなくてももんだいありません', true, 7324, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186aa', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000040', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186aa', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186aa', 'そのばでしつもんしてください', true, 6847, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ab', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-000000000047', 11, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ab', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186ab', 'きぎょう', true, 7392, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ac', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-00000000004e', 12, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ac', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186ac', 'しょうかいする', true, 7646, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ad', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-000000000055', 13, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ad', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186ad', 'リリースノート', true, 8671, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ae', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-00000000005c', 14, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ae', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186ae', 'げんいんをぶんせきする', true, 7687, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186af', 'ffff0000-0001-0000-0001-0000000003e9', 'ffff0000-0004-0000-0001-000000000073', 'ffff0000-0003-0000-0001-000000000063', 15, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186af', 'ffff0000-0006-0000-0001-0000000003e9', 'ffff0000-0005-0000-0001-0000000186af', 'ようけんどおり', true, 8862, 'Chính xác', NOW() - INTERVAL '12 days' - INTERVAL '0 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 2 for hoathse184053@fpt.edu.vn (10 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003ea', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003ea', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003ea', 'Completed', 'PracticeAll', 15, 15, 13, 86.7, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b0', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000001', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b0', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b0', 'よてい', true, 8696, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b1', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-000000000008', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b1', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b1', 'しゅうせいすべきてん', true, 7077, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b2', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-00000000000f', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b2', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b2', 'いってんだけおねがい', true, 8787, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b3', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000016', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b3', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b3', 'きりわけ', true, 9114, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b4', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-00000000001d', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b4', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b4', 'きそんシステムをベースにする', true, 7778, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b5', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000024', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b5', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b5', 'ハードウェア', true, 8584, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b6', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002b', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b6', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b6', 'かいはつかんきょう', true, 9090, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b7', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000032', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b7', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b7', 'まことにありがとうございます', true, 8995, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b8', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-000000000039', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b8', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b8', 'せつめいしていただかなくてももんだいありません', true, 8827, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186b9', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000040', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186b9', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186b9', 'そのばでしつもんしてください', true, 9487, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ba', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000002', 11, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ba', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186ba', 'Sai lựa chọn', false, 17330, 'Cần ôn lại', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186bb', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-000000000009', 12, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186bb', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186bb', 'Sai lựa chọn', false, 16637, 'Cần ôn lại', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186bc', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000010', 13, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186bc', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186bc', 'いってんだけおねがい', true, 11342, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186bd', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000017', 14, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186bd', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186bd', 'きりわけ', true, 10831, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186be', 'ffff0000-0001-0000-0001-0000000003ea', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-00000000001e', 15, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186be', 'ffff0000-0006-0000-0001-0000000003ea', 'ffff0000-0005-0000-0001-0000000186be', 'きそんシステムをベースにする', true, 11398, 'Chính xác', NOW() - INTERVAL '10 days' - INTERVAL '45 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 3 for hoathse184053@fpt.edu.vn (8 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003eb', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003eb', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003eb', 'Completed', 'SrsReview', 15, 15, 14, 93.3, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186bf', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000025', 1, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186bf', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186bf', 'ハードウェア', true, 11685, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c0', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002c', 2, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c0', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c0', 'Sai lựa chọn', false, 15578, 'Cần ôn lại', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c1', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000033', 3, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c1', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c1', 'まことにありがとうございます', true, 12600, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c2', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003a', 4, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c2', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c2', 'せつめいしていただかなくてももんだいありません', true, 10213, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c3', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000041', 5, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c3', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c3', 'そのばでしつもんしてください', true, 10886, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c4', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-000000000048', 6, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c4', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c4', 'きぎょう', true, 12641, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c5', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-00000000004f', 7, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c5', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c5', 'しょうかいする', true, 12703, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c6', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-000000000056', 8, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c6', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c6', 'リリースノート', true, 12626, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c7', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-00000000005d', 9, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c7', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c7', 'げんいんをぶんせきする', true, 12708, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c8', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000073', 'ffff0000-0003-0000-0001-000000000064', 10, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c8', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c8', 'ようけんどおり', true, 10437, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186c9', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000002', 11, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186c9', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186c9', 'よてい', true, 10964, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ca', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-000000000009', 12, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ca', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186ca', 'しゅうせいすべきてん', true, 11707, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186cb', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000010', 13, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186cb', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186cb', 'いってんだけおねがい', true, 10381, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186cc', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000017', 14, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186cc', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186cc', 'きりわけ', true, 11619, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186cd', 'ffff0000-0001-0000-0001-0000000003eb', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-00000000001e', 15, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186cd', 'ffff0000-0006-0000-0001-0000000003eb', 'ffff0000-0005-0000-0001-0000000186cd', 'きそんシステムをベースにする', true, 10327, 'Chính xác', NOW() - INTERVAL '8 days' - INTERVAL '90 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 4 for hoathse184053@fpt.edu.vn (6 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003ec', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003ec', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003ec', 'Completed', 'SrsReview', 15, 15, 11, 73.3, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ce', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000003', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ce', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186ce', 'よてい', true, 13384, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186cf', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000a', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186cf', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186cf', 'しゅうせいすべきてん', true, 15065, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d0', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000011', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d0', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d0', 'Sai lựa chọn', false, 20147, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d1', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000018', 4, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d1', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d1', 'きりわけ', true, 14122, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d2', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-00000000001f', 5, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d2', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d2', 'きそんシステムをベースにする', true, 14867, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d3', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000026', 6, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d3', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d3', 'Sai lựa chọn', false, 19158, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d4', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002d', 7, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d4', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d4', 'かいはつかんきょう', true, 13816, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d5', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000034', 8, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d5', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d5', 'Sai lựa chọn', false, 17480, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d6', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003b', 9, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d6', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d6', 'せつめいしていただかなくてももんだいありません', true, 12675, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d7', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000042', 10, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d7', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d7', 'Sai lựa chọn', false, 20212, 'Cần ôn lại', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d8', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-000000000049', 11, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d8', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d8', 'きぎょう', true, 14631, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186d9', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-000000000050', 12, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186d9', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186d9', 'しょうかいする', true, 14954, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186da', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-000000000057', 13, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186da', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186da', 'リリースノート', true, 14607, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186db', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-00000000005e', 14, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186db', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186db', 'げんいんをぶんせきする', true, 14281, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186dc', 'ffff0000-0001-0000-0001-0000000003ec', 'ffff0000-0004-0000-0001-000000000073', 'ffff0000-0003-0000-0001-000000000065', 15, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186dc', 'ffff0000-0006-0000-0001-0000000003ec', 'ffff0000-0005-0000-0001-0000000186dc', 'ようけんどおり', true, 14362, 'Chính xác', NOW() - INTERVAL '6 days' - INTERVAL '135 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 5 for hoathse184053@fpt.edu.vn (4 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003ed', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003ed', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003ed', 'Completed', 'PracticeAll', 15, 15, 10, 66.7, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186dd', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000003', 1, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186dd', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186dd', 'よてい', true, 13934, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186de', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000a', 2, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186de', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186de', 'しゅうせいすべきてん', true, 13056, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186df', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000011', 3, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186df', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186df', 'いってんだけおねがい', true, 14543, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e0', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000004', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e0', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e0', 'よてい', true, 22168, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e1', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000b', 5, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e1', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e1', 'Sai lựa chọn', false, 30450, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e2', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000012', 6, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e2', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e2', 'いってんだけおねがい', true, 23557, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e3', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-000000000019', 7, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e3', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e3', 'Sai lựa chọn', false, 29313, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e4', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-000000000020', 8, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e4', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e4', 'Sai lựa chọn', false, 30736, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e5', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000027', 9, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e5', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e5', 'ハードウェア', true, 22234, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e6', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002e', 10, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e6', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e6', 'Sai lựa chọn', false, 30722, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e7', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000035', 11, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e7', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e7', 'まことにありがとうございます', true, 23585, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e8', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003c', 12, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e8', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e8', 'Sai lựa chọn', false, 30530, 'Cần ôn lại', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186e9', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000043', 13, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186e9', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186e9', 'そのばでしつもんしてください', true, 23657, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ea', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-00000000004a', 14, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ea', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186ea', 'きぎょう', true, 22932, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186eb', 'ffff0000-0001-0000-0001-0000000003ed', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-000000000051', 15, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186eb', 'ffff0000-0006-0000-0001-0000000003ed', 'ffff0000-0005-0000-0001-0000000186eb', 'しょうかいする', true, 21441, 'Chính xác', NOW() - INTERVAL '4 days' - INTERVAL '180 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 6 for hoathse184053@fpt.edu.vn (3 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003ee', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003ee', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003ee', 'Completed', 'SrsReview', 15, 15, 12, 80, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ec', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-000000000058', 1, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ec', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186ec', 'リリースノート', true, 22934, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ed', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-00000000005f', 2, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ed', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186ed', 'げんいんをぶんせきする', true, 23008, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ee', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000073', 'ffff0000-0003-0000-0001-000000000066', 3, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ee', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186ee', 'ようけんどおり', true, 22708, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ef', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000005', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ef', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186ef', 'Sai lựa chọn', false, 31178, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f0', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000c', 5, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f0', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f0', 'しゅうせいすべきてん', true, 25706, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f1', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000013', 6, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f1', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f1', 'Sai lựa chọn', false, 30887, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f2', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-00000000001a', 7, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f2', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f2', 'きりわけ', true, 25230, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f3', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-000000000021', 8, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f3', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f3', 'きそんシステムをベースにする', true, 24278, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f4', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000028', 9, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f4', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f4', 'Sai lựa chọn', false, 33506, 'Cần ôn lại', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f5', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-00000000002f', 10, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f5', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f5', 'かいはつかんきょう', true, 24108, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f6', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000036', 11, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f6', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f6', 'まことにありがとうございます', true, 24321, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f7', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003d', 12, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f7', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f7', 'せつめいしていただかなくてももんだいありません', true, 25120, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f8', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000044', 13, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f8', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f8', 'そのばでしつもんしてください', true, 25565, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186f9', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-00000000004b', 14, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186f9', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186f9', 'きぎょう', true, 24433, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186fa', 'ffff0000-0001-0000-0001-0000000003ee', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-000000000052', 15, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186fa', 'ffff0000-0006-0000-0001-0000000003ee', 'ffff0000-0005-0000-0001-0000000186fa', 'しょうかいする', true, 25130, 'Chính xác', NOW() - INTERVAL '3 days' - INTERVAL '225 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 7 for hoathse184053@fpt.edu.vn (2 days ago, mode SrsReview)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003ef', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003ef', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003ef', 'Completed', 'SrsReview', 15, 15, 12, 80, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186fb', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-000000000059', 1, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186fb', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-0000000186fb', 'リリースノート', true, 23971, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186fc', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-000000000060', 2, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186fc', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-0000000186fc', 'げんいんをぶんせきする', true, 23569, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186fd', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000073', 'ffff0000-0003-0000-0001-000000000067', 3, 'Câu hỏi cho 要件通り', '["ようけんどおり"]'::jsonb, 'ようけんどおり', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186fd', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-0000000186fd', 'ようけんどおり', true, 24164, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186fe', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000005', 4, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186fe', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-0000000186fe', 'よてい', true, 23442, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-0000000186ff', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000006', 5, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-0000000186ff', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-0000000186ff', 'よてい', true, 37109, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018700', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000d', 6, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018700', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018700', 'しゅうせいすべきてん', true, 37929, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018701', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000014', 7, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018701', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018701', 'いってんだけおねがい', true, 39045, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018702', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-00000000001b', 8, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018702', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018702', 'Sai lựa chọn', false, 49585, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018703', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-000000000022', 9, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018703', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018703', 'きそんシステムをベースにする', true, 37449, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018704', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-000000000029', 10, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018704', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018704', 'ハードウェア', true, 37344, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018705', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-000000000030', 11, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018705', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018705', 'かいはつかんきょう', true, 38522, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018706', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000037', 12, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018706', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018706', 'Sai lựa chọn', false, 48698, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018707', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003e', 13, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018707', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018707', 'せつめいしていただかなくてももんだいありません', true, 37764, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018708', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000045', 14, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018708', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018708', 'Sai lựa chọn', false, 50489, 'Cần ôn lại', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018709', 'ffff0000-0001-0000-0001-0000000003ef', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-00000000004c', 15, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018709', 'ffff0000-0006-0000-0001-0000000003ef', 'ffff0000-0005-0000-0001-000000018709', 'きぎょう', true, 38817, 'Chính xác', NOW() - INTERVAL '2 days' - INTERVAL '270 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

-- Quiz 8 for hoathse184053@fpt.edu.vn (1 days ago, mode PracticeAll)
INSERT INTO srs.quizzes (id, user_id, total_questions, created_at)
VALUES ('ffff0000-0001-0000-0001-0000000003f0', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 15, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes')
ON CONFLICT (id) DO UPDATE SET total_questions = EXCLUDED.total_questions;
INSERT INTO srs.quiz_attempts (id, user_id, quiz_id, status, mode, total_items, answered_items, correct_items, score, expires_at, is_evaluated, completed_at, created_at, updated_at)
VALUES ('ffff0000-0006-0000-0001-0000000003f0', '34e6bc3c-a891-41fa-8ae7-714b77144a4d', 'ffff0000-0001-0000-0001-0000000003f0', 'Completed', 'PracticeAll', 15, 15, 10, 66.7, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '30 minutes', true, NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '12 minutes', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '12 minutes')
ON CONFLICT (id) DO UPDATE SET
  status = EXCLUDED.status,
  score = EXCLUDED.score,
  completed_at = EXCLUDED.completed_at;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870a', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-000000000053', 1, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870a', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870a', 'しょうかいする', true, 37352, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '0 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870b', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000065', 'ffff0000-0003-0000-0001-000000000007', 2, 'Câu hỏi cho 予定', '["よてい"]'::jsonb, 'よてい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870b', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870b', 'よてい', true, 48487, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '40 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870c', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000066', 'ffff0000-0003-0000-0001-00000000000e', 3, 'Câu hỏi cho 修正すべき点', '["しゅうせいすべきてん"]'::jsonb, 'しゅうせいすべきてん', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870c', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870c', 'Sai lựa chọn', false, 60295, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '80 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870d', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000067', 'ffff0000-0003-0000-0001-000000000015', 4, 'Câu hỏi cho 1点だけお願い', '["いってんだけおねがい"]'::jsonb, 'いってんだけおねがい', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870d', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870d', 'Sai lựa chọn', false, 60769, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '120 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870e', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000068', 'ffff0000-0003-0000-0001-00000000001c', 5, 'Câu hỏi cho 切り分け', '["きりわけ"]'::jsonb, 'きりわけ', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870e', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870e', 'きりわけ', true, 49391, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '160 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-00000001870f', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000069', 'ffff0000-0003-0000-0001-000000000023', 6, 'Câu hỏi cho 既存システムをベースにする', '["きそんシステムをベースにする"]'::jsonb, 'きそんシステムをベースにする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-00000001870f', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-00000001870f', 'Sai lựa chọn', false, 62205, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '200 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018710', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006a', 'ffff0000-0003-0000-0001-00000000002a', 7, 'Câu hỏi cho ハードウェア', '["ハードウェア"]'::jsonb, 'ハードウェア', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018710', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018710', 'ハードウェア', true, 49525, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '240 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018711', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006b', 'ffff0000-0003-0000-0001-000000000031', 8, 'Câu hỏi cho 開発環境', '["かいはつかんきょう"]'::jsonb, 'かいはつかんきょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018711', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018711', 'Sai lựa chọn', false, 60579, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '280 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018712', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006c', 'ffff0000-0003-0000-0001-000000000038', 9, 'Câu hỏi cho 誠にありがとうございます', '["まことにありがとうございます"]'::jsonb, 'まことにありがとうございます', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018712', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018712', 'まことにありがとうございます', true, 49424, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '320 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018713', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006d', 'ffff0000-0003-0000-0001-00000000003f', 10, 'Câu hỏi cho 説明していただかなくても問題ありません', '["せつめいしていただかなくてももんだいありません"]'::jsonb, 'せつめいしていただかなくてももんだいありません', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018713', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018713', 'Sai lựa chọn', false, 60476, 'Cần ôn lại', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '360 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018714', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006e', 'ffff0000-0003-0000-0001-000000000046', 11, 'Câu hỏi cho その場で質問してください', '["そのばでしつもんしてください"]'::jsonb, 'そのばでしつもんしてください', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018714', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018714', 'そのばでしつもんしてください', true, 46726, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '400 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018715', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-00000000006f', 'ffff0000-0003-0000-0001-00000000004d', 12, 'Câu hỏi cho 企業', '["きぎょう"]'::jsonb, 'きぎょう', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018715', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018715', 'きぎょう', true, 49235, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '440 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018716', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000070', 'ffff0000-0003-0000-0001-000000000054', 13, 'Câu hỏi cho 紹介する', '["しょうかいする"]'::jsonb, 'しょうかいする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018716', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018716', 'しょうかいする', true, 47848, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '480 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018717', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000071', 'ffff0000-0003-0000-0001-00000000005b', 14, 'Câu hỏi cho リリースノート', '["リリースノート"]'::jsonb, 'リリースノート', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018717', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018717', 'リリースノート', true, 48188, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '520 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;
INSERT INTO srs.quiz_items (id, quiz_id, saved_item_id, question_id, sequence, question, answers, correct_answer, media_type)
VALUES ('ffff0000-0005-0000-0001-000000018718', 'ffff0000-0001-0000-0001-0000000003f0', 'ffff0000-0004-0000-0001-000000000072', 'ffff0000-0003-0000-0001-000000000062', 15, 'Câu hỏi cho 原因を分析する', '["げんいんをぶんせきする"]'::jsonb, 'げんいんをぶんせきする', 'NONE')
ON CONFLICT (id) DO UPDATE SET question = EXCLUDED.question;
INSERT INTO srs.quiz_attempt_items (id, quiz_attempt_id, question_id, selected_answer, is_correct, time_spent_ms, feedback, answered_at)
VALUES ('ffff0000-0007-0000-0001-000000018718', 'ffff0000-0006-0000-0001-0000000003f0', 'ffff0000-0005-0000-0001-000000018718', 'げんいんをぶんせきする', true, 46792, 'Chính xác', NOW() - INTERVAL '1 days' - INTERVAL '315 minutes' + INTERVAL '560 seconds')
ON CONFLICT (id) DO UPDATE SET is_correct = EXCLUDED.is_correct, time_spent_ms = EXCLUDED.time_spent_ms;

COMMIT;
