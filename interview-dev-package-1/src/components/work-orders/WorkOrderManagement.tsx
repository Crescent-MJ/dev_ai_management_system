import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { fetchWorkOrders, fetchDevices, updateWorkOrderStatus, createWorkOrder } from '../../services/api';
import type { WorkOrder, Device, Priority, WorkOrderStatus } from '../../types';

interface WorkOrderManagementProps {
}

export const WorkOrderManagement: React.FC<WorkOrderManagementProps> = () => {
  const { state, dispatch } = useAppContext();
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([]);
  const [selectedWorkOrder, setSelectedWorkOrder] = useState<WorkOrder | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>('all');
  
  // 创建工单表单状态
  const [createForm, setCreateForm] = useState({
    title: '',
    description: '',
    deviceId: '',
    priority: 'medium' as Priority
  });
  
  const [devices, setDevices] = useState<Device[]>([]);

  // 获取工单列表
  useEffect(() => {
    const loadWorkOrders = async () => {
      
      try {
        const data = await fetchWorkOrders(statusFilter !== 'all' ? statusFilter as any : undefined);
        setWorkOrders(data);
        // 同时更新全局状态
        dispatch({ type: 'SET_WORK_ORDERS', payload: data });
      } catch (error) {
        console.error('Failed to fetch work orders:', error);
      } finally {

      }
    };

    loadWorkOrders();
  }, [statusFilter, dispatch]); // 依赖数组正确包含statusFilter

  // 获取设备列表用于下拉选择
  useEffect(() => {
    const loadDevices = async () => {
      try {
        const data = await fetchDevices();
        setDevices(data);
      } catch (error) {
        console.error('Failed to fetch devices:', error);
      }
    };

    loadDevices();
  }, []); // 添加空依赖数组确保只运行一次

  // 状态流转映射
  const STATUS_TRANSITIONS = {
    pending: 'assigned' as WorkOrderStatus,
    assigned: 'in_progress' as WorkOrderStatus,
    in_progress: 'completed' as WorkOrderStatus,
    completed: null
  };

  // 获取状态中文显示
  const getStatusText = (status: string) => {
    switch (status) {
      case 'pending': return '待派单';
      case 'assigned': return '已派单';
      case 'in_progress': return '处理中';
      case 'completed': return '已完成';
      default: return status;
    }
  };

  // 获取优先级中文显示
  const getPriorityText = (priority: Priority) => {
    switch (priority) {
      case 'high': return '高';
      case 'medium': return '中';
      case 'low': return '低';
      default: return priority;
    }
  };

  // 推进工单状态
  const handleAdvanceStatus = async () => {
    if (!selectedWorkOrder) return;
    
    const nextStatus = STATUS_TRANSITIONS[selectedWorkOrder.status as keyof typeof STATUS_TRANSITIONS];
    if (!nextStatus) return; // 已完成，无法继续推进
    
    try {
      const updatedWorkOrder = await updateWorkOrderStatus(selectedWorkOrder.id, nextStatus);
      setWorkOrders(prev => 
        prev.map(wo => wo.id === updatedWorkOrder.id ? updatedWorkOrder : wo)
      );
      setSelectedWorkOrder(updatedWorkOrder);
      
      // 更新全局工单状态
      const allWorkOrders = await fetchWorkOrders();
      dispatch({ type: 'SET_WORK_ORDERS', payload: allWorkOrders });
    } catch (error) {
      console.error('Failed to update work order status:', error);
    }
  };

  // 打开创建工单弹窗
  const openCreateModal = () => {
    setIsCreateModalOpen(true);
    setCreateForm({
      title: '',
      description: '',
      deviceId: '',
      priority: 'medium'
    });
  };

  // 关闭创建工单弹窗
  const closeCreateModal = () => {
    setIsCreateModalOpen(false);
  };

  // 处理创建工单表单输入
  const handleCreateFormChange = (field: keyof typeof createForm, value: string) => {
    setCreateForm(prev => ({ ...prev, [field]: value }));
  };

  // 提交创建工单
  const handleSubmitCreateForm = async () => {
    if (!createForm.title || !createForm.deviceId) {
      alert('请填写标题并选择关联设备');
      return;
    }
    
    try {
      const newWorkOrder = await createWorkOrder({
        title: createForm.title,
        description: createForm.description,
        deviceId: createForm.deviceId,
        priority: createForm.priority as Priority
      });
      
      setWorkOrders(prev => [...prev, newWorkOrder]);
      closeCreateModal();
      
      // 更新全局工单状态
      dispatch({ type: 'SET_WORK_ORDERS', payload: [...state.workOrders, newWorkOrder] });
    } catch (error) {
      console.error('Failed to create work order:', error);
      alert('创建工单失败，请重试');
    }
  };

  // 关闭工单详情弹窗
  const closeWorkOrderModal = () => {
    setSelectedWorkOrder(null);
  };

  return (
    <div className="work-order-management-container">
      {/* 工单列表部分 */}
      <div className="work-order-list-section">
        {/* 工单列表标题、筛选和新建按钮 */}
        <div className="work-order-header">
          <h2>工单列表</h2>
          <div className="header-actions">
            <div className="status-filter">
              <label>状态：</label>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="status-dropdown"
              >
                <option value="all">全部</option>
                <option value="pending">待派单</option>
                <option value="assigned">已派单</option>
                <option value="in_progress">处理中</option>
                <option value="completed">已完成</option>
              </select>
            </div>
            <button className="create-btn" onClick={openCreateModal}>
              + 新建工单
            </button>
          </div>
        </div>

        {/* 工单表格 */}
        <div className="work-order-table-container">
          <div className="work-order-table">
            <div className="work-order-table-header">
              <div className="table-cell">编号</div>
              <div className="table-cell">标题</div>
              <div className="table-cell">状态</div>
              <div className="table-cell">优先级</div>
            </div>
            {workOrders.map(wo => (
              <div 
                key={wo.id} 
                className="work-order-table-row"
                onClick={() => setSelectedWorkOrder(wo)}
              >
                <div className="table-cell">{wo.id}</div>
                <div className="table-cell">{wo.title}</div>
                <div className="table-cell">{getStatusText(wo.status)}</div>
                <div className="table-cell">
                  <span className={`priority-tag priority-${wo.priority}`}>
                    {getPriorityText(wo.priority)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 删除:原先的 create-work-order-section 区域 */}

      {/* 创建工单弹窗 */}
      {isCreateModalOpen && (
        <div className="modal-overlay" onClick={closeCreateModal}>
          <div className="create-work-order-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>创建工单</h3>
              <button className="modal-close" onClick={closeCreateModal}>×</button>
            </div>
            <div className="create-work-order-card">
              <div className="form-row">
                <label>标题：</label>
                <input
                  type="text"
                  value={createForm.title}
                  onChange={(e) => handleCreateFormChange('title', e.target.value)}
                  className="form-input"
                />
              </div>
              
              <div className="form-row">
                <label>描述：</label>
                <textarea
                  value={createForm.description}
                  onChange={(e) => handleCreateFormChange('description', e.target.value)}
                  className="form-textarea"
                  rows={3}
                />
              </div>
              
              <div className="form-row">
                <label>关联设备：</label>
                <select
                  value={createForm.deviceId}
                  onChange={(e) => handleCreateFormChange('deviceId', e.target.value)}
                  className="form-select"
                >
                  <option value="">请选择设备</option>
                  {devices.map(device => (
                    <option key={device.id} value={device.id}>
                      {device.name} ({device.buildingId}-{device.floor >= 0 ? `${device.floor}F` : `B${Math.abs(device.floor)}F`})
                    </option>
                  ))}
                </select>
              </div>
              
              <div className="form-row">
                <label>优先级：</label>
                <div className="priority-options">
                  {(['high', 'medium', 'low'] as Priority[]).map(priority => (
                    <label key={priority} className="priority-option">
                      <input
                        type="radio"
                        name="priority"
                        checked={createForm.priority === priority}
                        onChange={() => handleCreateFormChange('priority', priority)}
                      />
                      {getPriorityText(priority)}
                    </label>
                  ))}
                </div>
              </div>
              
              <div className="form-actions">
                <button className="cancel-btn" onClick={closeCreateModal}>
                  取消
                </button>
                <button className="submit-btn" onClick={handleSubmitCreateForm}>
                  提交
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 工单详情弹窗 */}
      {selectedWorkOrder && (
        <div className="modal-overlay" onClick={closeWorkOrderModal}>
          <div className="work-order-detail-modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h3>{selectedWorkOrder.id} · {selectedWorkOrder.title}</h3>
              <button className="modal-close" onClick={closeWorkOrderModal}>×</button>
            </div>
            
            <div className="modal-content">
              <div className="detail-row">
                <span className="detail-label">状态：</span>
                <span>{getStatusText(selectedWorkOrder.status)}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">优先级：</span>
                <span className={`priority-tag priority-${selectedWorkOrder.priority}`}>
                  {getPriorityText(selectedWorkOrder.priority)}
                </span>
              </div>
              <div className="detail-row">
                <span className="detail-label">关联设备：</span>
                <span>{selectedWorkOrder.deviceName}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">创建时间：</span>
                <span>{new Date(selectedWorkOrder.createdAt).toLocaleString('zh-CN')}</span>
              </div>
              <div className="detail-row">
                <span className="detail-label">描述：</span>
                <span>{selectedWorkOrder.description}</span>
              </div>
              
              {/* 状态流转 */}
              <div className="status-flow">
                <h4>状态流转：</h4>
                <div className="flow-steps">
                  {['pending', 'assigned', 'in_progress', 'completed'].map((status, index) => {
                    const isActive = selectedWorkOrder.status === status;
                    
                    return (
                      <React.Fragment key={status}>
                        <span 
                          className={`flow-step ${
                            isActive ? 'active' : 'inactive'
                          }`}
                        >
                          {getStatusText(status)}
                        </span>
                        {index < 3 && <span className="flow-arrow">→</span>}
                      </React.Fragment>
                    );
                  })}
                </div>
              </div>
              
              {/* 推进状态按钮 */}
              {STATUS_TRANSITIONS[selectedWorkOrder.status as keyof typeof STATUS_TRANSITIONS] && (
                <button className="advance-status-btn" onClick={handleAdvanceStatus}>
                  推进到下一状态
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};





