import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export const dynamic = "force-dynamic";

/**
 * GET /api/srs/active-quiz
 * Kiểm tra xem người học có bài thi trắc nghiệm nào đang InProgress hay không
 */
export async function GET() {
  try {
    const { stdout } = await execAsync(
      'docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -t -A -F "|" -c "SELECT id, status, total_items, started_at FROM srs.quiz_attempts WHERE status = \'InProgress\' ORDER BY created_at DESC LIMIT 1;"'
    );
    const trimmed = (stdout || "").trim();
    if (!trimmed) {
      return NextResponse.json({ hasActive: false });
    }

    const [id, status, totalItemsStr, startedAt] = trimmed.split("|");
    const totalItems = parseInt(totalItemsStr, 10) || 0;

    // Nếu bài thi bị tạo rác với 0 câu hỏi, tự động hủy bỏ ngay lập tức để giải phóng khóa
    if (totalItems === 0 && id) {
      await execAsync(
        `docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.quiz_attempts SET status = 'Abandoned', completed_at = NOW() WHERE id = '${id}';"`
      );
      return NextResponse.json({ hasActive: false });
    }

    return NextResponse.json({
      hasActive: true,
      attemptId: id,
      status,
      totalItems,
      startedAt,
    });
  } catch (error: any) {
    return NextResponse.json({ hasActive: false });
  }
}

/**
 * POST /api/srs/active-quiz
 * Hủy bài thi dở dang để giải phóng khóa 409
 */
export async function POST(req: Request) {
  try {
    let targetId: string | null = null;
    try {
      const body = await req.json();
      targetId = body?.attemptId || null;
    } catch {}

    if (targetId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
      await execAsync(
        `docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.quiz_attempts SET status = 'Abandoned', completed_at = NOW() WHERE id = '${targetId}';"`
      );
    } else {
      await execAsync(
        'docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.quiz_attempts SET status = \'Abandoned\', completed_at = NOW() WHERE status = \'InProgress\';"'
      );
    }

    return NextResponse.json({ success: true, message: "Đã giải phóng bài thi dở dang thành công!" });
  } catch (error: any) {
    console.error("Lỗi khi giải phóng khóa bài thi InProgress qua DB:", error);
    return NextResponse.json({ success: false, error: error?.message || "Unknown error" }, { status: 500 });
  }
}
