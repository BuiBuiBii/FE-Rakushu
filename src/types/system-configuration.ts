export interface SystemConfigurationVersionDto {
  version: number;
  configValue?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface SystemConfigurationDto {
  id: string;
  configKey?: string | null;
  dataType?: string | null;
  configValue?: string | null;
  description?: string | null;
  versionInUsed: number;
  updatedAt: string;
  histories?: SystemConfigurationVersionDto[] | null;
}

export interface SystemConfigurationGroupDto {
  groupName?: string | null;
  configurations?: SystemConfigurationDto[] | null;
}

/**
 * Provide `configValue` to create a new active version,
 * or `version` to switch the active version (only one of them).
 */
export interface UpdateSystemConfigurationRequestDto {
  configValue?: string | null;
  version?: number | null;
}
