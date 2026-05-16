// API 服务层 - 封装所有 API 调用
import type {
  Building,
  Device,
  Alert,
  WorkOrder,
  DeviceStatus,
  WorkOrderStatus,
  Priority,
} from '../types';

const API_BASE_URL = '/api';

// 楼栋相关
export const fetchBuildings = async (): Promise<Building[]> => {
  const res = await fetch(`${API_BASE_URL}/buildings`, {
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch buildings: ${res.status} ${res.statusText}`);
  return res.json();
};

// 设备相关
export const fetchDevices = async (params?: {
  buildingId?: string;
  status?: DeviceStatus;
  type?: string;
}): Promise<Device[]> => {
  const url = new URL(`${API_BASE_URL}/devices`, window.location.origin);
  if (params?.buildingId) url.searchParams.append('buildingId', params.buildingId);
  if (params?.status) url.searchParams.append('status', params.status);
  if (params?.type) url.searchParams.append('type', params.type);
  
  const res = await fetch(url.toString(), {
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch devices: ${res.status} ${res.statusText}`);
  return res.json();
};

export const fetchDeviceById = async (id: string): Promise<Device & { alerts: Alert[] }> => {
  const res = await fetch(`${API_BASE_URL}/devices/${id}`, {
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch device: ${res.status} ${res.statusText}`);
  return res.json();
};

// 告警相关
export const fetchAlerts = async (params?: {
  buildingId?: string;
  level?: 'critical' | 'warning' | 'info';
  acknowledged?: boolean;
}): Promise<Alert[]> => {
  const url = new URL(`${API_BASE_URL}/alerts`, window.location.origin);
  if (params?.buildingId) url.searchParams.append('buildingId', params.buildingId);
  if (params?.level) url.searchParams.append('level', params.level);
  if (params?.acknowledged !== undefined) {
    url.searchParams.append('acknowledged', params.acknowledged.toString());
  }
  
  const res = await fetch(url.toString(), {
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch alerts: ${res.status} ${res.statusText}`);
  return res.json();
};

export const acknowledgeAlert = async (alertId: string): Promise<{ id: string; acknowledged: boolean }> => {
  const res = await fetch(`${API_BASE_URL}/alerts/${alertId}/ack`, {
    method: 'POST',
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to acknowledge alert: ${res.status} ${res.statusText}`);
  return res.json();
};

// 工单相关
export const fetchWorkOrders = async (status?: WorkOrderStatus): Promise<WorkOrder[]> => {
  const url = new URL(`${API_BASE_URL}/work-orders`, window.location.origin);
  if (status) url.searchParams.append('status', status);
  
  const res = await fetch(url.toString(), {
    headers: {
      'Cache-Control': 'no-cache',
    }
  });
  if (!res.ok) throw new Error(`Failed to fetch work orders: ${res.status} ${res.statusText}`);
  return res.json();
};

export const createWorkOrder = async (data: {
  title: string;
  description: string;
  deviceId: string;
  priority: Priority;
}): Promise<WorkOrder> => {
  const res = await fetch(`${API_BASE_URL}/work-orders`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Failed to create work order: ${res.status} ${res.statusText}`);
  return res.json();
};

export const updateWorkOrderStatus = async (
  id: string,
  status: WorkOrderStatus
): Promise<WorkOrder> => {
  const res = await fetch(`${API_BASE_URL}/work-orders/${id}`, {
    method: 'PATCH',
    headers: { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error(`Failed to update work order: ${res.status} ${res.statusText}`);
  return res.json();
};

// AI 助手相关
export const sendChatMessage = async (messages: Array<{ role: string; content: string | null; tool_calls?: any[]; tool_call_id?: string }>) => {
  const res = await fetch(`${API_BASE_URL}/chat`, {
    method: 'POST',
    headers: { 
      'Content-Type': 'application/json',
      'Cache-Control': 'no-cache',
    },
    body: JSON.stringify({ messages }),
  });
  if (!res.ok) throw new Error(`Failed to send chat message: ${res.status} ${res.statusText}`);
  return res.json();
};