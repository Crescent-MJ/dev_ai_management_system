import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { fetchDevices, fetchDeviceById } from '../../services/api';
import type { Device, Alert } from '../../types';

interface DeviceDashboardProps {
  selectedStatus: string;
}

export const DeviceDashboard: React.FC<DeviceDashboardProps> = ({ selectedStatus }) => {
  const { state, dispatch } = useAppContext();
  const { selectedBuilding, devices: globalDevices, loading } = state;
  const [selectedDevice, setSelectedDevice] = useState<Device & { alerts: Alert[] } | null>(null);
  const [deviceTypeFilter, setDeviceTypeFilter] = useState<string>('all');

  // 获取设备列表 - 修改为始终使用当前选中的楼栋和状态
  useEffect(() => {
    const loadDevices = async () => {
      dispatch({ type: 'SET_LOADING', payload: { key: 'devices', value: true } });
      try {
        const params: any = {};
        // 默认使用 B1 栋，如果 selectedBuilding 是 'all' 或未设置
        const buildingToUse = selectedBuilding && selectedBuilding !== 'all' ? selectedBuilding : 'B1';
        params.buildingId = buildingToUse;
        
        if (selectedStatus && selectedStatus !== 'all') {
          params.status = selectedStatus;
        }
        const data = await fetchDevices(params);
        dispatch({ type: 'SET_DEVICES', payload: data });
      } catch (error) {
        console.error('Failed to fetch devices:', error);
      } finally {
        dispatch({ type: 'SET_LOADING', payload: { key: 'devices', value: false } });
      }
    };

    loadDevices();
  }, [selectedBuilding, selectedStatus, dispatch]);

  // 使用全局设备数据
  const devices = globalDevices;

  // 处理设备类型筛选
  const filteredDevices = deviceTypeFilter === 'all' 
    ? devices 
    : devices.filter(device => device.type === deviceTypeFilter);

  // 统计各类型设备数量
  const deviceTypeCounts = {
    elevator: devices.filter(d => d.type === 'elevator').length,
    hvac: devices.filter(d => d.type === 'hvac').length,
    pump: devices.filter(d => d.type === 'pump').length,
    lighting: devices.filter(d => d.type === 'lighting').length,
    fire_pressure: devices.filter(d => d.type === 'fire_pressure').length,
  };

  // 点击设备行时获取详细信息
  const handleDeviceClick = async (deviceId: string) => {
    try {
      const deviceDetails = await fetchDeviceById(deviceId);
      setSelectedDevice(deviceDetails);
    } catch (error) {
      console.error('Failed to fetch device details:', error);
    }
  };

  // 关闭设备详情弹窗
  const closeDeviceModal = () => {
    setSelectedDevice(null);
  };

  // 创建工单
  const handleCreateWorkOrder = () => {
    // 这里应该跳转到工单创建页面或打开创建工单弹窗
    console.log('Create work order for device:', selectedDevice?.id);
    closeDeviceModal();
  };

  return (
    <div>
      {/* 统计概览 */}
      <h2>统计概览</h2>
      
      {/* 设备类型数量展示 - 修改为一行展示 */}
      <div className="device-stats">
        <div className="stat-box">
          <div className="stat-label">电梯</div>
          <div className="stat-value">{deviceTypeCounts.elevator}台</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">空调</div>
          <div className="stat-value">{deviceTypeCounts.hvac}台</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">水泵</div>
          <div className="stat-value">{deviceTypeCounts.pump}台</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">照明</div>
          <div className="stat-value">{deviceTypeCounts.lighting}台</div>
        </div>
        <div className="stat-box">
          <div className="stat-label">消防</div>
          <div className="stat-value">{deviceTypeCounts.fire_pressure}台</div>
        </div>
      </div>

      {/* 设备列表和筛选器 - 修改布局 */}
      <div className="device-list-container">
        <div className="device-table-header-with-filter">
          <h3>设备列表</h3>
          <div className="type-filter">
            <label>类型筛选:</label>
            <select 
              value={deviceTypeFilter} 
              onChange={(e) => setDeviceTypeFilter(e.target.value)}
              className="filter-select"
            >
              <option value="all">全部</option>
              <option value="elevator">电梯</option>
              <option value="hvac">空调</option>
              <option value="pump">水泵</option>
              <option value="lighting">照明</option>
              <option value="fire_pressure">消防</option>
            </select>
          </div>
        </div>

        {/* 加载状态 */}
        {loading.devices ? (
          <div className="loading">加载中...</div>
        ) : (
          <>
            {/* 设备列表 - 添加滚动容器 */}
            <div className="device-table-scrollable">
              <div className="device-table">
                <div className="device-table-header">
                  <div className="table-cell">设备名称</div>
                  <div className="table-cell">楼层</div>
                  <div className="table-cell">类型</div>
                  <div className="table-cell">状态</div>
                </div>
                {filteredDevices.map(device => (
                  <div 
                    key={device.id} 
                    className="device-table-row"
                    onClick={() => handleDeviceClick(device.id)}
                  >
                    <div className="table-cell">{device.name}</div>
                    <div className="table-cell">{device.buildingId}-{device.floor >= 0 ? `${device.floor}F` : `B${Math.abs(device.floor)}F`}</div>
                    <div className="table-cell">{device.typeName}</div>
                    <div className="table-cell">
                      <span className={`status-indicator status-${device.status}`}>
                        {device.status === 'normal' ? '●' : 
                         device.status === 'warning' ? '▲' : 
                         device.status === 'fault' ? '✕' : '○'}
                      </span>
                      {device.status === 'normal' ? '正常' : 
                       device.status === 'warning' ? '告警' : 
                       device.status === 'fault' ? '故障' : '离线'}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </>
        )}
      </div>

      {/* 设备详情弹窗 */}
      {selectedDevice && (
        <div className="modal-overlay" onClick={closeDeviceModal}>
          <div className="device-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              {/* 修正：统一楼层显示逻辑，与设备列表保持一致 */}
              <h3>{selectedDevice.name} · {selectedDevice.buildingId}-{selectedDevice.floor >= 0 ? `${selectedDevice.floor}F` : `B${Math.abs(selectedDevice.floor)}F`}</h3>
              <button className="modal-close" onClick={closeDeviceModal}>×</button>
            </div>
            
            <div className="modal-content">
              <div className="detail-row">
                <span className="detail-label">类型：</span>
                <span>{selectedDevice.typeName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">状态：</span>
                <span className={`status-indicator status-${selectedDevice.status}`}>
                  {selectedDevice.status === 'normal' ? '●' : 
                   selectedDevice.status === 'warning' ? '▲' : 
                   selectedDevice.status === 'fault' ? '✕' : '○'}
                  {selectedDevice.status === 'normal' ? '正常' : 
                   selectedDevice.status === 'warning' ? '告警' : 
                   selectedDevice.status === 'fault' ? '故障' : '离线'}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">最后更新：</span>
                <span>{new Date(selectedDevice.lastUpdated).toLocaleString('zh-CN')}</span>
              </div>
              
              <div className="alerts-section">
                <h4>──── 最近告警 ────</h4>
                {selectedDevice.alerts.length > 0 ? (
                  selectedDevice.alerts.map(alert => (
                    <div key={alert.id} className="alert-item">
                      <span className={`alert-level alert-${alert.level}`}>
                        {alert.level === 'critical' ? '✕' : 
                         alert.level === 'warning' ? '▲' : '●'}
                      </span>
                      {new Date(alert.timestamp).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} {alert.message}
                    </div>
                  ))
                ) : (
                  <div className="no-alerts">暂无告警记录</div>
                )}
              </div>
              
              <button className="create-work-order-btn" onClick={handleCreateWorkOrder}>
                创建工单
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};