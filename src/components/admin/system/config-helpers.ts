import { SystemConfigurationDto } from "@/types/system-configuration";

export interface ConfigSectionDefinition {
  id: string;
  title: string;
  subtitle: string;
  items: SystemConfigurationDto[];
}

export interface GroupTabMeta {
  label: string;
  subtitle: string;
}

const GROUP_TAB_META: Record<string, GroupTabMeta> = {
  AwsSettings: {
    label: "AWS & AI Bedrock",
    subtitle: "AI Assistant, Bedrock Models, S3 & SES",
  },
  AzureSettings: {
    label: "Azure Speech",
    subtitle: "Nhận diện & chấm điểm phát âm",
  },
  JwtSettings: {
    label: "JWT & Phiên đăng nhập",
    subtitle: "Thời hạn token & xác thực email",
  },
  VnPaySettings: {
    label: "VNPay Payment",
    subtitle: "Cổng thanh toán & thời gian giao dịch",
  },
};

export function getGroupTabMeta(groupName?: string | null): GroupTabMeta {
  const name = (groupName || "").trim();
  if (name && GROUP_TAB_META[name]) {
    return GROUP_TAB_META[name];
  }
  return {
    label: name || "Cấu hình chung",
    subtitle: "Tham số hệ thống",
  };
}

/**
 * Rút gọn tiền tố `GroupName_` để hiển thị nhãn dễ đọc hơn.
 */
export function formatConfigTitle(
  configKey?: string | null,
  groupName?: string | null
): string {
  const key = (configKey || "").trim();
  if (!key) return "Cấu hình chưa đặt tên";
  const prefix = groupName ? `${groupName}_` : "";
  const stripped = prefix && key.startsWith(prefix) ? key.slice(prefix.length) : key;
  return stripped.replace(/([a-z0-9])([A-Z])/g, "$1 $2");
}

/**
 * Xác định các khóa nhạy cảm cần che ký tự (Password / Secret / API Key).
 */
export function isSensitiveConfigKey(configKey?: string | null): boolean {
  const key = (configKey || "").toLowerCase();
  if (!key) return false;
  return (
    key.includes("secret") ||
    key.includes("password") ||
    key.includes("speechkey") ||
    key.endsWith("apikey") ||
    key.endsWith("_key")
  );
}

/**
 * Xác định trường nhập liệu nhiều dòng (prompt / mô tả dài).
 */
export function isMultilineConfig(config: SystemConfigurationDto): boolean {
  const key = (config.configKey || "").toLowerCase();
  const val = config.configValue || "";
  return key.includes("prompt") || val.includes("\n") || val.length > 110;
}

export function isIntegerDataType(dataType?: string | null): boolean {
  const t = (dataType || "").toLowerCase().trim();
  return t === "integer" || t === "int" || t === "int32" || t === "int64";
}

export function formatConfigDateTime(iso?: string | null): string {
  if (!iso) return "—";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Phân nhóm các cấu hình trong 1 tab thành các card trực quan (dựa theo ảnh Settings & JSON).
 * Luôn đảm bảo mọi key trả về từ API đều được hiển thị (kể cả key mới).
 */
export function groupConfigsIntoSections(
  groupName: string | null | undefined,
  configs: SystemConfigurationDto[]
): ConfigSectionDefinition[] {
  if (configs.length === 0) return [];

  const assignedIds = new Set<string>();
  const takeWhere = (predicate: (c: SystemConfigurationDto) => boolean) => {
    const matched = configs.filter((c) => !assignedIds.has(c.id) && predicate(c));
    matched.forEach((c) => assignedIds.add(c.id));
    return matched;
  };

  const sections: ConfigSectionDefinition[] = [];
  const name = (groupName || "").trim();

  if (name === "AwsSettings") {
    const promptItems = takeWhere((c) =>
      (c.configKey || "").toLowerCase().includes("prompt")
    );
    if (promptItems.length > 0) {
      sections.push({
        id: "aws-prompt",
        title: "Cấu hình AI Assistant Prompt",
        subtitle: "Thiết lập system prompt điều hướng trợ lý học tập AI.",
        items: promptItems,
      });
    }

    const modelItems = takeWhere((c) =>
      /(model|guardrail)/i.test(c.configKey || "")
    );
    if (modelItems.length > 0) {
      sections.push({
        id: "aws-models",
        title: "Lựa chọn Model & Guardrail (Bedrock)",
        subtitle: "Cấu hình model hội thoại, embedding và guardrail bảo vệ nội dung.",
        items: modelItems,
      });
    }

    const infraItems = takeWhere((c) =>
      /(bucket|presign|sender|email|s3|ses)/i.test(c.configKey || "")
    );
    if (infraItems.length > 0) {
      sections.push({
        id: "aws-infra",
        title: "Lưu trữ S3 & Gửi Email (SES)",
        subtitle: "Thiết lập bucket lưu trữ video/ảnh, thời hạn presigned URL và email gửi.",
        items: infraItems,
      });
    }
  } else if (name === "AzureSettings") {
    const speechItems = takeWhere(() => true);
    sections.push({
      id: "azure-speech",
      title: "Kết nối Azure Speech Service",
      subtitle: "Thông tin xác thực và vùng (region) cho dịch vụ nhận diện giọng nói.",
      items: speechItems,
    });
  } else if (name === "JwtSettings") {
    const jwtItems = takeWhere(() => true);
    sections.push({
      id: "jwt-lifetime",
      title: "Thời hạn Token & Phiên xác thực",
      subtitle: "Kiểm soát thời gian sống của Access Token, Refresh Token và mã xác nhận email.",
      items: jwtItems,
    });
  } else if (name === "VnPaySettings") {
    const credentialItems = takeWhere((c) =>
      /(baseurl|returnurl|tmncode|hashsecret)/i.test(c.configKey || "")
    );
    if (credentialItems.length > 0) {
      sections.push({
        id: "vnpay-credentials",
        title: "Thông tin kết nối & URL VNPay",
        subtitle: "Cấu hình mã định danh Terminal, khóa bí mật HashSecret và URL chuyển hướng.",
        items: credentialItems,
      });
    }

    const paramItems = takeWhere(() => true);
    if (paramItems.length > 0) {
      sections.push({
        id: "vnpay-params",
        title: "Tham số giao dịch & Thời hạn thanh toán",
        subtitle: "Thiết lập mã ngân hàng, tiền tệ, múi giờ và thời gian hết hạn giao dịch.",
        items: paramItems,
      });
    }
  }

  const remaining = takeWhere(() => true);
  if (remaining.length > 0) {
    sections.push({
      id: `${name || "general"}-other`,
      title: sections.length > 0 ? "Cấu hình bổ sung" : `Cấu hình ${name || "hệ thống"}`,
      subtitle: "Các tham số cấu hình từ máy chủ thuộc nhóm này.",
      items: remaining,
    });
  }

  return sections;
}
