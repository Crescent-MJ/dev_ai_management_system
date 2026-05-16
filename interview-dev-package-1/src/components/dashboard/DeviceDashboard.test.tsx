/** @vitest-environment jsdom */
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { expect, it, describe, vi, beforeEach, afterEach } from 'vitest';
import * as matchers from '@testing-library/jest-dom/matchers';
expect.extend(matchers);
import { DeviceDashboard } from './DeviceDashboard';
import * as api from '../../services/api';

// --- Mocks Setup ---

// 1. Mock the API functions using factory
vi.mock('../../services/api', () => ({
  fetchDevices: vi.fn(),
  fetchDeviceById: vi.fn(),
}));

// 2. Mock the Context Hook variables
let mockDispatch = vi.fn();
let mockState = {
  selectedBuilding: 'all',
  devices: [],
  loading: { devices: false },
};

// 3. Mock the Context Hook using factory to capture variable references
vi.mock('../../context/AppContext', () => {
  return {
    useAppContext: vi.fn(() => ({
      state: mockState,
      dispatch: mockDispatch,
    })),
  };
});

// 4. Spy on console methods to avoid noise and assert calls
beforeEach(() => {
  vi.clearAllMocks();
  vi.spyOn(console, 'error').mockImplementation(() => {});
  vi.spyOn(console, 'log').mockImplementation(() => {});
  
  // Reset default mock state
  mockState = {
    selectedBuilding: 'all',
    devices: [],
    loading: { devices: false },
  };
  mockDispatch = vi.fn();
});

afterEach(() => {
  vi.restoreAllMocks();
});

// --- Helper Data ---
const mockDevices = [
  { id: '1', name: 'Elevator 1', type: 'elevator', typeName: '电梯', buildingId: 'B1', floor: 1, status: 'normal', lastUpdated: new Date().toISOString() },
  { id: '2', name: 'HVAC 1', type: 'hvac', typeName: '空调', buildingId: 'B1', floor: -1, status: 'warning', lastUpdated: new Date().toISOString() },
  { id: '3', name: 'Pump 1', type: 'pump', typeName: '水泵', buildingId: 'B2', floor: 0, status: 'fault', lastUpdated: new Date().toISOString() },
];

const mockDeviceDetails = {
  ...mockDevices[0],
  alerts: [
    { id: 'a1', level: 'warning', message: 'High temperature', timestamp: new Date().toISOString() }
  ]
};

// --- Test Cases ---

describe('DeviceDashboard Component', () => {
  
  // 1. Initial Rendering & Static UI
  it('should render initial UI elements correctly', () => {
    render(<DeviceDashboard selectedStatus="all" />);
    
    expect(screen.getByText('统计概览')).toBeInTheDocument();
    expect(screen.getByText('设备列表')).toBeInTheDocument();
    expect(screen.getByLabelText(/类型筛选:/i)).toBeInTheDocument();
    
    // Check default filter value
    const selectElement = screen.getByRole('combobox');
    expect(selectElement).toHaveValue('all');
    
    // Check stat boxes exist (even if 0)
    expect(screen.getByText('电梯')).toBeInTheDocument();
    expect(screen.getByText('空调')).toBeInTheDocument();
    expect(screen.getByText('水泵')).toBeInTheDocument();
    expect(screen.getByText('照明')).toBeInTheDocument();
    expect(screen.getByText('消防')).toBeInTheDocument();
  });

  // 2. API Fetching Logic (useEffect)
  it('should call fetchDevices with default building B1 when selectedBuilding is all', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(api.fetchDevices).toHaveBeenCalledWith({
        buildingId: 'B1',
      });
    });
    
    // Verify dispatch actions
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'SET_LOADING', payload: { key: 'devices', value: true } });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'SET_DEVICES', payload: mockDevices });
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'SET_LOADING', payload: { key: 'devices', value: false } });
  });

  it('should call fetchDevices with specific building and status when provided', async () => {
    (api.fetchDevices as any).mockResolvedValue([]);
    // Override context for this test
    mockState.selectedBuilding = 'B2';
    
    render(<DeviceDashboard selectedStatus="fault" />);
    
    await waitFor(() => {
      expect(api.fetchDevices).toHaveBeenCalledWith({
        buildingId: 'B2',
        status: 'fault',
      });
    });
  });

  it('should handle API fetch error gracefully', async () => {
    const error = new Error('Network Error');
    (api.fetchDevices as any).mockRejectedValue(error);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(console.error).toHaveBeenCalledWith('Failed to fetch devices:', error);
    });
    
    // Ensure loading is set to false even on error
    expect(mockDispatch).toHaveBeenCalledWith({ type: 'SET_LOADING', payload: { key: 'devices', value: false } });
  });

  // 3. Data Display & Filtering
  it('should display device statistics based on ALL devices regardless of filter', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      // Wait for data to load and render
      expect(screen.getByText('1台')).toBeInTheDocument(); // Elevator count
      expect(screen.getAllByText('1台')[1]).toBeInTheDocument(); // HVAC count (index might vary, checking existence)
    });

    // Verify stats: 1 elevator, 1 hvac, 1 pump
    const statValues = screen.getAllByText(/台$/);
    // Note: The order in DOM is Elevator, HVAC, Pump, Lighting, Fire
    expect(statValues[0]).toHaveTextContent('1台'); // Elevator
    expect(statValues[1]).toHaveTextContent('1台'); // HVAC
    expect(statValues[2]).toHaveTextContent('1台'); // Pump
    expect(statValues[3]).toHaveTextContent('0台'); // Lighting
    expect(statValues[4]).toHaveTextContent('0台'); // Fire Pressure
  });

  it('should filter device list when type filter changes', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
      expect(screen.getByText('HVAC 1')).toBeInTheDocument();
    });
    
    // Change filter to 'elevator'
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'elevator' } });
    
    // Only Elevator 1 should be visible in the list
    expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    expect(screen.queryByText('HVAC 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Pump 1')).not.toBeInTheDocument();
  });

  it('should show empty state when no devices match filter', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    // Change filter to a type with no devices, e.g., 'lighting'
    const select = screen.getByRole('combobox');
    fireEvent.change(select, { target: { value: 'lighting' } });
    
    // List should be empty (no device names visible)
    expect(screen.queryByText('Elevator 1')).not.toBeInTheDocument();
    expect(screen.queryByText('HVAC 1')).not.toBeInTheDocument();
    expect(screen.queryByText('Pump 1')).not.toBeInTheDocument();
    
    // Stats should still show original counts
    const statValues = screen.getAllByText(/台$/);
    expect(statValues[3]).toHaveTextContent('0台'); // Lighting count is 0 in mockDevices
  });

  it('should show loading state when loading.devices is true', () => {
    mockState.loading = { devices: true };
    // 解构出 container 以便使用 querySelector
    const { container } = render(<DeviceDashboard selectedStatus="all" />);
    
    expect(screen.getByText('加载中...')).toBeInTheDocument();
    
    // 修复：使用 container.querySelector 检查类名为 .device-table 的元素是否不存在
    expect(container.querySelector('.device-table')).not.toBeInTheDocument();
  });

  // 4. Floor Display Logic
  it('should display floor correctly for positive, zero, and negative floors', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      // Floor 1 -> 1F
      expect(screen.getByText('B1-1F')).toBeInTheDocument();
      // Floor -1 -> B1F
      expect(screen.getByText('B1-B1F')).toBeInTheDocument();
      // Floor 0 -> 0F
      expect(screen.getByText('B2-0F')).toBeInTheDocument();
    });
  });

  // 5. Status Indicators
  it('should render correct status icons and text', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      // Normal: ● 正常
      const normalRow = screen.getByText('Elevator 1').closest('.device-table-row');
      expect(normalRow).toHaveTextContent('●');
      expect(normalRow).toHaveTextContent('正常');
      
      // Warning: ▲ 告警
      const warningRow = screen.getByText('HVAC 1').closest('.device-table-row');
      expect(warningRow).toHaveTextContent('▲');
      expect(warningRow).toHaveTextContent('告警');
      
      // Fault: ✕ 故障
      const faultRow = screen.getByText('Pump 1').closest('.device-table-row');
      expect(faultRow).toHaveTextContent('✕');
      expect(faultRow).toHaveTextContent('故障');
    });
  });

  // 6. Modal Interaction
  it('should open modal with device details when a device row is clicked', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(mockDeviceDetails);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    // Click the device row
    const deviceRow = screen.getByText('Elevator 1').closest('.device-table-row');
    fireEvent.click(deviceRow!);
    
    // Verify API call for details
    await waitFor(() => {
      expect(api.fetchDeviceById).toHaveBeenCalledWith('1');
    });
    
    // Verify Modal Content
    expect(screen.getByText('Elevator 1 · B1-1F')).toBeInTheDocument();
    expect(screen.getByText('High temperature')).toBeInTheDocument(); // Alert message
    expect(screen.getByText('创建工单')).toBeInTheDocument();
  });

  it('should show "No alerts" when device has no alerts', async () => {
    const deviceNoAlerts = { ...mockDevices[0], alerts: [] };
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(deviceNoAlerts);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Elevator 1').closest('.device-table-row')!);
    
    await waitFor(() => {
      expect(screen.getByText('暂无告警记录')).toBeInTheDocument();
    });
  });

  it('should close modal when close button is clicked', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(mockDeviceDetails);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Elevator 1').closest('.device-table-row')!);
    
    await waitFor(() => {
      expect(screen.getByText('创建工单')).toBeInTheDocument();
    });
    
    // Click close button
    fireEvent.click(screen.getByText('×'));
    
    // Modal should be gone
    expect(screen.queryByText('创建工单')).not.toBeInTheDocument();
  });

  it('should close modal when clicking overlay', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(mockDeviceDetails);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Elevator 1').closest('.device-table-row')!);
    
    await waitFor(() => {
      expect(screen.getByText('创建工单')).toBeInTheDocument();
    });
    
    // Click overlay (the outer div with class modal-overlay)
    // Note: We need to find the overlay element. In the code, it's the parent of device-detail-modal
    const overlay = screen.getByText('创建工单').closest('.modal-overlay');
    fireEvent.click(overlay!);
    
    expect(screen.queryByText('创建工单')).not.toBeInTheDocument();
  });

  it('should NOT close modal when clicking inside modal content', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(mockDeviceDetails);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('Elevator 1').closest('.device-table-row')!);
    
    await waitFor(() => {
      expect(screen.getByText('创建工单')).toBeInTheDocument();
    });
    
    // Click inside the modal content
    const modalContent = screen.getByText('创建工单').closest('.device-detail-modal');
    fireEvent.click(modalContent!);
    
    // Modal should still be there
    expect(screen.getByText('创建工单')).toBeInTheDocument();
  });

  // 7. Work Order Creation
  it('should log work order creation and close modal when button is clicked', async () => {
    (api.fetchDevices as any).mockResolvedValue(mockDevices);
    (api.fetchDeviceById as any).mockResolvedValue(mockDeviceDetails);
    
    render(<DeviceDashboard selectedStatus="all" />);
    
    // 确保 fetchDevices 被调用并等待其完成
    await waitFor(() => {
      expect(api.fetchDevices).toHaveBeenCalled();
    });

    // 等待设备列表渲染
    await waitFor(() => {
      expect(screen.getByText('Elevator 1')).toBeInTheDocument();
    }, { timeout: 2000 });
    
    fireEvent.click(screen.getByText('Elevator 1').closest('.device-table-row')!);
    
    await waitFor(() => {
      expect(screen.getByText('创建工单')).toBeInTheDocument();
    });
    
    fireEvent.click(screen.getByText('创建工单'));
    
    expect(console.log).toHaveBeenCalledWith('Create work order for device:', '1');
    expect(screen.queryByText('创建工单')).not.toBeInTheDocument();
  });
});