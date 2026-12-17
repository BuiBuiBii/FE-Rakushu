import {
  SystemConfigurationDto,
  SystemConfigurationGroupDto,
} from "@/types/system-configuration";

export interface ConfigSectionDefinition {
  id: string;
  title: string;
  subtitle: string;
  items: SystemConfigurationDto[];
}

export interface ServiceTabDefinition {
  id: string;
  sourceGroupName: string;
  label: string;
  shortLabel: string;
  subtitle: string;
  serviceType: "bedrock" | "s3" | "ses" | "azure" | "jwt" | "vnpay" | "generic";
  configurations: SystemConfigurationDto[];
}

export interface GroupTabMeta {
  label: string;
  subtitle: string;
}

const GROUP_TAB_META: Record<string, GroupTabMeta> = {
  AwsSettings: {
    label: "AWS Services",
    subtitle: "Các dịch vụ AWS đang vận hành trên hệ thống",
  },
  AzureSettings: {
    label: "Speech Recognition & Scoring",
    subtitle: "Nhận diện & chấm điểm phát âm tiếng Nhật",
  },
  JwtSettings: {
    label: "Authentication & Sessions",
    subtitle: "Thời hạn token & mã xác thực email",
  },
  VnPaySettings: {
    label: "Payment Gateway",
    subtitle: "Cổng thanh toán & thời gian giao dịch",
  },
  Operation: {
    label: "Operation",
    subtitle: "Giới hạn vận hành tải video, Shadowing & quy tắc ôn tập SRS",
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
 * Chia dữ liệu trả về từ GET /api/system-configurations thành các Tab theo từng Service.
 * Riêng `AwsSettings` được tách thành các service tab độc lập: AWS Bedrock, AWS S3, AWS SES.
 */
export function buildServiceTabsFromGroups(
  groups: SystemConfigurationGroupDto[]
): ServiceTabDefinition[] {
  const tabs: ServiceTabDefinition[] = [];

  for (const group of groups) {
    const rawGroupName = (group.groupName || "").trim();
    const configs = Array.isArray(group.configurations)
      ? group.configurations
      : [];

    if (rawGroupName === "AwsSettings") {
      const assigned = new Set<string>();
      const pick = (predicate: (c: SystemConfigurationDto) => boolean) => {
        const matched = configs.filter(
          (c) => !assigned.has(c.id) && predicate(c)
        );
        matched.forEach((c) => assigned.add(c.id));
        return matched;
      };

      const bedrockConfigs = pick((c) =>
        /(bedrock|assistant|prompt|guardrail)/i.test(c.configKey || "")
      );
      if (bedrockConfigs.length > 0) {
        tabs.push({
          id: "aws-bedrock",
          sourceGroupName: rawGroupName,
          label: "AI Assistant & Models",
          shortLabel: "AI Assistant & Models",
          subtitle:
            "Dịch vụ AI Assistant Prompt, Bedrock Models (Converse/Embedding) & Guardrail",
          serviceType: "bedrock",
          configurations: bedrockConfigs,
        });
      }

      const s3Configs = pick((c) =>
        /(bucket|presign|s3)/i.test(c.configKey || "")
      );
      if (s3Configs.length > 0) {
        tabs.push({
          id: "aws-s3",
          sourceGroupName: rawGroupName,
          label: "Cloud File Storage",
          shortLabel: "Cloud File Storage",
          subtitle: "Dịch vụ lưu trữ tệp video, ảnh bìa & thời hạn Presigned URL",
          serviceType: "s3",
          configurations: s3Configs,
        });
      }

      const sesConfigs = pick((c) =>
        /(sender|email|ses)/i.test(c.configKey || "")
      );
      if (sesConfigs.length > 0) {
        tabs.push({
          id: "aws-ses",
          sourceGroupName: rawGroupName,
          label: "Email & Notifications",
          shortLabel: "Email & Notifications",
          subtitle: "Dịch vụ gửi email xác thực & thông báo hệ thống",
          serviceType: "ses",
          configurations: sesConfigs,
        });
      }

      const otherAws = pick(() => true);
      if (otherAws.length > 0) {
        tabs.push({
          id: "aws-other",
          sourceGroupName: rawGroupName,
          label: "AWS Khác",
          shortLabel: "AWS Khác",
          subtitle: "Các tham số dịch vụ AWS bổ sung từ máy chủ",
          serviceType: "generic",
          configurations: otherAws,
        });
      }
      continue;
    }

    const meta = getGroupTabMeta(rawGroupName);
    let serviceType: ServiceTabDefinition["serviceType"] = "generic";
    if (rawGroupName === "AzureSettings") serviceType = "azure";
    else if (rawGroupName === "JwtSettings") serviceType = "jwt";
    else if (rawGroupName === "VnPaySettings") serviceType = "vnpay";

    tabs.push({
      id: rawGroupName || `group-${tabs.length}`,
      sourceGroupName: rawGroupName,
      label: meta.label,
      shortLabel: meta.label,
      subtitle: meta.subtitle,
      serviceType,
      configurations: configs,
    });
  }

  return tabs;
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
  const stripped =
    prefix && key.startsWith(prefix) ? key.slice(prefix.length) : key;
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
 * Phân nhóm các cấu hình trong 1 service tab thành các section card trực quan.
 */
export function groupTabConfigsIntoSections(
  tab: ServiceTabDefinition | null,
  configs: SystemConfigurationDto[]
): ConfigSectionDefinition[] {
  if (!tab || configs.length === 0) return [];

  const assignedIds = new Set<string>();
  const takeWhere = (predicate: (c: SystemConfigurationDto) => boolean) => {
    const matched = configs.filter(
      (c) => !assignedIds.has(c.id) && predicate(c)
    );
    matched.forEach((c) => assignedIds.add(c.id));
    return matched;
  };

  const sections: ConfigSectionDefinition[] = [];

  if (tab.serviceType === "bedrock") {
    const promptItems = takeWhere((c) =>
      (c.configKey || "").toLowerCase().includes("prompt")
    );
    if (promptItems.length > 0) {
      sections.push({
        id: "bedrock-prompt",
        title: "AI System Prompts",
        subtitle: "Chỉnh sửa các prompt điều hướng cho Trợ lý AI và hệ thống Quiz AI.",
        items: promptItems,
      });
    }

    const modelItems = takeWhere(() => true);
    if (modelItems.length > 0) {
      sections.push({
        id: "bedrock-models",
        title: "Bedrock Model & Guardrail",
        subtitle: "Chỉnh sửa từng model ID và thiết lập Guardrail riêng lẻ.",
        items: modelItems,
      });
    }
  } else if (tab.serviceType === "vnpay") {
    const credentialItems = takeWhere((c) =>
      /(baseurl|returnurl|tmncode|hashsecret)/i.test(c.configKey || "")
    );
    if (credentialItems.length > 0) {
      sections.push({
        id: "vnpay-credentials",
        title: "Thông tin kết nối & URL VNPay",
        subtitle:
          "Chỉnh sửa riêng từng thông số kết nối Terminal, HashSecret và URL trả về.",
        items: credentialItems,
      });
    }

    const paramItems = takeWhere(() => true);
    if (paramItems.length > 0) {
      sections.push({
        id: "vnpay-params",
        title: "Tham số giao dịch & Thời hạn thanh toán",
        subtitle: "Chỉnh sửa từng thông số mã ngân hàng, tiền tệ và thời gian hết hạn.",
        items: paramItems,
      });
    }
  }

  const remaining = takeWhere(() => true);
  if (remaining.length > 0) {
    sections.push({
      id: `${tab.id}-configs`,
      title: tab.label,
      subtitle: tab.subtitle,
      items: remaining,
    });
  }

  return sections;
}
