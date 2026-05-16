import React, { createContext, useContext, useReducer, ReactNode } from 'react';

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

// ============ State ============
interface AppState {
  selectedBuilding: string;
  selectedStatus: string;
  aiChatOpen: boolean;
  activeTab: 'devices' | 'workOrders';
  buildings: Building[];
  devices: Device[];
  workOrders: WorkOrder[];
  loading: {
    buildings: boolean;
    devices: boolean;
    workOrders: boolean;
  };
}

type AppAction =
  | { type: 'SET_SELECTED_BUILDING'; payload: string }
  | { type: 'SET_SELECTED_STATUS'; payload: string }
  | { type: 'TOGGLE_AI_CHAT' }
  | { type: 'SET_ACTIVE_TAB'; payload: 'devices' | 'workOrders' }
  | { type: 'SET_BUILDINGS'; payload: Building[] }
  | { type: 'SET_DEVICES'; payload: Device[] }
  | { type: 'SET_WORK_ORDERS'; payload: WorkOrder[] }
  | { type: 'SET_LOADING'; payload: { key: keyof AppState['loading']; value: boolean } };

// ============ Context ============
const AppContext = createContext<{
  state: AppState;
  dispatch: React.Dispatch<AppAction>;
} | undefined>(undefined);

// ============ Reducer ============
const initialState: AppState = {
  selectedBuilding: 'B1',
  selectedStatus: 'all',
  aiChatOpen: false,
  activeTab: 'devices',
  buildings: [],
  devices: [],
  workOrders: [],
  loading: {
    buildings: false,
    devices: false,
    workOrders: false,
  },
};

function appReducer(state: AppState, action: AppAction): AppState {
  switch (action.type) {
    case 'SET_SELECTED_BUILDING':
      return { ...state, selectedBuilding: action.payload };
    case 'SET_SELECTED_STATUS':
      return { ...state, selectedStatus: action.payload };
    case 'TOGGLE_AI_CHAT':
      return { ...state, aiChatOpen: !state.aiChatOpen };
    case 'SET_ACTIVE_TAB':
      return { ...state, activeTab: action.payload };
    case 'SET_BUILDINGS':
      return { ...state, buildings: action.payload };
    case 'SET_DEVICES':
      return { ...state, devices: action.payload };
    case 'SET_WORK_ORDERS':
      return { ...state, workOrders: action.payload };
    case 'SET_LOADING':
      return {
        ...state,
        loading: { ...state.loading, [action.payload.key]: action.payload.value },
      };
    default:
      return state;
  }
}

// ============ Provider ============
export const AppProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(appReducer, initialState);
  
  return (
    <AppContext.Provider value={{ state, dispatch }}>
      {children}
    </AppContext.Provider>
  );
};

// ============ Hook ============
export const useAppContext = () => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
};