import { NextResponse } from "next/server";
import { exec } from "child_process";
import { promisify } from "util";

const execAsync = promisify(exec);

export const dynamic = "force-dynamic";

/**
 * GET /api/srs/active-flashcard
 * Kiểm tra xem người học có phiên học Flashcard nào đang InProgress hay không
 */
export async function GET() {
  try {
    const { stdout } = await execAsync(
      'docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -t -A -F "|" -c "SELECT s.id, s.status, COUNT(i.id), s.created_at, s.expires_at FROM srs.flashcard_sessions s LEFT JOIN srs.flashcard_session_items i ON s.id = i.flashcard_session_id WHERE s.status = \'InProgress\' GROUP BY s.id, s.status, s.created_at, s.expires_at ORDER BY s.created_at DESC LIMIT 1;"'
    );
    const trimmed = (stdout || "").trim();
    if (!trimmed) {
      return NextResponse.json({ hasActive: false });
    }

    const [id, status, totalItemsStr, createdAt, expiresAt] = trimmed.split("|");
    const totalItems = parseInt(totalItemsStr, 10) || 0;

    // Nếu phiên đã hết hạn theo thời gian UTC thì tự động đóng phiên
    if (expiresAt && new Date(expiresAt).getTime() < Date.now()) {
      await execAsync(
        `docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.flashcard_sessions SET status = 'Abandoned', completed_at = NOW() WHERE id = '${id}';"`
      );
      return NextResponse.json({ hasActive: false });
    }

    return NextResponse.json({
      hasActive: true,
      sessionId: id,
      status,
      totalItems,
      createdAt,
      expiresAt,
    });
  } catch (error: any) {
    return NextResponse.json({ hasActive: false });
  }
}

/**
 * POST /api/srs/active-flashcard
 * Hủy phiên flashcard dở dang để giải phóng khóa 409
 */
export async function POST(req: Request) {
  try {
    let targetId: string | null = null;
    try {
      const body = await req.json();
      targetId = body?.sessionId || null;
    } catch {}

    if (targetId && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(targetId)) {
      await execAsync(
        `docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.flashcard_sessions SET status = 'Abandoned', completed_at = NOW() WHERE id = '${targetId}';"`
      );
    } else {
      await execAsync(
        'docker exec -i rakushu-postgres psql -U postgres -d rakushu_db -c "UPDATE srs.flashcard_sessions SET status = \'Abandoned\', completed_at = NOW() WHERE status = \'InProgress\';"'
      );
    }

    return NextResponse.json({ success: true, message: "Đã giải phóng phiên Flashcard dở dang thành công!" });
  } catch (error: any) {
    console.error("Lỗi khi giải phóng khóa phiên Flashcard InProgress qua DB:", error);
    return NextResponse.json({ success: false, error: error?.message || "Unknown error" }, { status: 500 });
  }
}
