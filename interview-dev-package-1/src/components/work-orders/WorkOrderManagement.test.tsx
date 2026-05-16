/** @vitest-environment jsdom */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, it, describe, vi, beforeEach, afterEach } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
expect.extend(matchers);
import { WorkOrderManagement } from './WorkOrderManagement';
import * as api from '../../services/api';
import { useAppContext } from '../../context/AppContext';

// --- Mocks Setup ---

// 1. Mock the API functions
vi.mock('../../services/api', () => ({
  fetchWorkOrders: vi.fn(),
  fetchDevices: vi.fn(),
  updateWorkOrderStatus: vi.fn(),
  createWorkOrder: vi.fn(),
}));

// 2. Mock the Context Hook
let mockDispatch = vi.fn();
let mockState = {
  workOrders: [],
  // Add other state properties if needed
};

vi.mock('../../context/AppContext', () => ({
  useAppContext: vi.fn(),
}));

beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  
  // Reset default mock state
  mockState = {
    workOrders: [],
  };
  mockDispatch = vi.fn();
  
  // Setup default implementation for useAppContext
  (useAppContext as any).mockReturnValue({
    state: mockState,
    dispatch: mockDispatch,
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

// --- Helper Data ---
const mockDevices = [
  { id: 'dev1', name: 'Elevator 1', buildingId: 'B1', floor: 1 },
  { id: 'dev2', name: 'HVAC 1', buildingId: 'B1', floor: -1 },
];

const mockWorkOrders = [
  { 
    id: 'WO-001', 
    title: 'Test Order 1', 
    description: 'Desc 1', 
    deviceId: 'dev1', 
    deviceName: 'Elevator 1', 
    status: 'pending', 
    priority: 'high', 
    createdAt: '2026-04-15T08:00:00Z', 
    updatedAt: '2026-04-15T08:00:00Z' 
  },
  { 
    id: 'WO-002', 
    title: 'Test Order 2', 
    description: 'Desc 2', 
    deviceId: 'dev2', 
    deviceName: 'HVAC 1', 
    status: 'in_progress', 
    priority: 'medium', 
    createdAt: '2026-04-15T09:00:00Z', 
    updatedAt: '2026-04-15T09:00:00Z' 
  },
];

// --- Test Cases ---

describe('WorkOrderManagement Component', () => {
  
  it('should render initial UI elements correctly', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<WorkOrderManagement />);
    
    expect(screen.getByText('工单列表')).toBeInTheDocument();
    expect(screen.getByLabelText(/状态：/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /\+ 新建工单/i })).toBeInTheDocument();
    
    // Wait for data to load
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    expect(screen.getByText('Test Order 1')).toBeInTheDocument();
    expect(screen.getByText('待派单')).toBeInTheDocument();
    expect(screen.getByText('高')).toBeInTheDocument();
  });

  it('should call fetchWorkOrders and fetchDevices on mount', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(api.fetchWorkOrders).toHaveBeenCalledWith(undefined);
      expect(api.fetchDevices).toHaveBeenCalled();
    });
  });

  it('should filter work orders when status filter changes', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'pending' } });
    
    await waitFor(() => {
      expect(api.fetchWorkOrders).toHaveBeenCalledWith('pending');
    });
  });

  it('should open and close create work order modal', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    const createBtn = screen.getByRole('button', { name: /\+ 新建工单/i });
    fireEvent.click(createBtn);
    
    expect(screen.getByText('创建工单')).toBeInTheDocument();
    expect(screen.getByLabelText(/标题：/i)).toBeInTheDocument();
    
    // Close modal by clicking overlay
    const overlay = screen.getByText('创建工单').closest('.modal-overlay');
    fireEvent.click(overlay!);
    
    expect(screen.queryByText('创建工单')).not.toBeInTheDocument();
  });

  it('should validate form and show alert when submitting empty form', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    // Mock alert
    const alertMock = vi.spyOn(window, 'alert').mockImplementation(() => {});
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByRole('button', { name: /\+ 新建工单/i }));
    
    const submitBtn = screen.getByRole('button', { name: /提交/i });
    fireEvent.click(submitBtn);
    
    expect(alertMock).toHaveBeenCalledWith('请填写标题并选择关联设备');
    
    alertMock.mockRestore();
  });

  it('should create a new work order successfully', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    const newWorkOrder = {
      id: 'WO-NEW',
      title: 'New Order',
      description: 'New Desc',
      deviceId: 'dev1',
      deviceName: 'Elevator 1',
      status: 'pending',
      priority: 'medium',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString()
    };
    
    (api.createWorkOrder as any).mockResolvedValue(newWorkOrder);
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    // Open Modal
    fireEvent.click(screen.getByRole('button', { name: /\+ 新建工单/i }));
    
    // Fill Form
    fireEvent.change(screen.getByLabelText(/标题：/i), { target: { value: 'New Order' } });
    fireEvent.change(screen.getByLabelText(/描述：/i), { target: { value: 'New Desc' } });
    
    const deviceSelect = screen.getByLabelText(/关联设备：/i);
    fireEvent.change(deviceSelect, { target: { value: 'dev1' } });
    
    // Submit
    fireEvent.click(screen.getByRole('button', { name: /提交/i }));
    
    await waitFor(() => {
      expect(api.createWorkOrder).toHaveBeenCalledWith({
        title: 'New Order',
        description: 'New Desc',
        deviceId: 'dev1',
        priority: 'medium'
      });
    });
    
    // Check if new order is in the list
    await waitFor(() => {
      expect(screen.getByText('WO-NEW')).toBeInTheDocument();
    });
    
    // Check if global state was updated
    expect(mockDispatch).toHaveBeenCalledWith({ 
      type: 'SET_WORK_ORDERS', 
      payload: [...mockWorkOrders, newWorkOrder] 
    });
  });

  it('should open work order detail modal when row is clicked', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    const row = screen.getByText('WO-001').closest('.work-order-table-row');
    fireEvent.click(row!);
    
    expect(screen.getByText('WO-001 · Test Order 1')).toBeInTheDocument();
    expect(screen.getByText('待派单')).toBeInTheDocument();
    expect(screen.getByText('高')).toBeInTheDocument();
    expect(screen.getByText('Elevator 1')).toBeInTheDocument();
  });

  it('should advance work order status when button is clicked', async () => {
    (api.fetchWorkOrders as any).mockResolvedValue(mockWorkOrders);
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    const updatedWorkOrder = { ...mockWorkOrders[0], status: 'assigned' };
    (api.updateWorkOrderStatus as any).mockResolvedValue(updatedWorkOrder);
    
    // Mock fetchWorkOrders again for the refresh call inside handleAdvanceStatus
    (api.fetchWorkOrders as any).mockResolvedValueOnce(mockWorkOrders).mockResolvedValueOnce([updatedWorkOrder, mockWorkOrders[1]]);

    render(<WorkOrderManagement />);
    
    await waitFor(() => {
      expect(screen.getByText('WO-001')).toBeInTheDocument();
    });
    
    // Open Detail Modal
    fireEvent.click(screen.getByText('WO-001').closest('.work-order-table-row')!);
    
    // Click Advance Button
    const advanceBtn = screen.getByRole('button', { name: /推进到下一状态/i });
    fireEvent.click(advanceBtn);
    
    await waitFor(() => {
      expect(api.updateWorkOrderStatus).toHaveBeenCalledWith('WO-001', 'assigned');
    });
    
    // Check if status updated in UI
    await waitFor(() => {
      expect(screen.getByText('已派单')).toBeInTheDocument();
    });
    
    // Check if global state was updated
    expect(mockDispatch).toHaveBeenCalledWith({ 
      type: 'SET_WORK_ORDERS', 
      payload: [updatedWorkOrder, mockWorkOrders[1]] 
    });
  });
});