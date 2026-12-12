export interface DepartmentSummary {
  id: string;
  name: string;
  code: string;
}

export interface ChannelSummary {
  id: string;
  name: string;
  code: string;
  description: string | null;
}

export interface AuthenticatedUser {
  id: string;
  name: string;
  employee_code: string;
  role: 'administrator' | 'employee';
  is_active: boolean;
  department: DepartmentSummary | null;
}

export interface AuthenticatedDevice {
  id: string;
  platform: 'android' | 'ios' | 'web' | string;
  name: string | null;
  is_active: boolean;
  last_seen_at: string | null;
  revoked_at: string | null;
}

export interface ActivationResponse {
  message: string;
  token: string;
  token_type: string;
  user: AuthenticatedUser;
  device: AuthenticatedDevice;
  channels: ChannelSummary[];
}

export interface MeResponse {
  data: {
    user: AuthenticatedUser;
    device: AuthenticatedDevice | null;
    channels: ChannelSummary[];
  };
}

export interface LiveKitTokenResponse {
  token: string;
  url: string;
  channel: ChannelSummary;
  identity: string;
  e2ee_key: string | null;
  expires_in: number;
}

export interface TransmissionLeaseResponse {
  message: string;
  lease: {
    holder: string;
    expires_at: string;
  };
}

export interface TransmissionConflictResponse {
  message: string;
  holder: {
    name: string | null;
    expires_at: string | null;
  };
}
