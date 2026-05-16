// ============ Types ============
export type DeviceStatus = 'normal' | 'warning' | 'fault' | 'offline';
export type WorkOrderStatus = 'pending' | 'assigned' | 'in_progress' | 'completed';
export type Priority = 'low' | 'medium' | 'high';

export interface Building {
  id: string;
  name: string;
  floors: number;
  deviceCount: number;
}

export interface Device {
  id: string;
  name: string;
  type: string;
  typeName: string;
  buildingId: string;
  floor: number;
  status: DeviceStatus;
  lastUpdated: string;
}

export interface Alert {
  id: string;
  deviceId: string;
  deviceName: string;
  level: 'critical' | 'warning' | 'info';
  message: string;
  timestamp: string;
  acknowledged: boolean;
}

export interface WorkOrder {
  id: string;
  title: string;
  description: string;
  deviceId: string;
  deviceName: string;
  status: WorkOrderStatus;
  priority: Priority;
  createdAt: string;
  updatedAt: string;
}