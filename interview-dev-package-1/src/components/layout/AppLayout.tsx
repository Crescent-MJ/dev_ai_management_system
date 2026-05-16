import React, { useEffect, useState } from 'react';
import { useAppContext } from '../../context/AppContext';
import { Sidebar } from './Sidebar';
import { AIChatSidebar } from './AIChatSidebar';
import { DeviceDashboard } from '../dashboard/DeviceDashboard';
import { WorkOrderManagement } from '../work-orders/WorkOrderManagement';
import { fetchBuildings, fetchWorkOrders } from '../../services/api';

export const AppLayout: React.FC = () => {
  const { state, dispatch } = useAppContext();
  const { selectedBuilding, aiChatOpen, activeTab } = state;
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // 初始化应用数据
  useEffect(() => {
    const initializeData = async () => {
      try {
        // 加载楼栋数据
        const buildings = await fetchBuildings();
        dispatch({ type: 'SET_BUILDINGS', payload: buildings });
        
        // 加载所有工单
        const workOrders = await fetchWorkOrders();
        dispatch({ type: 'SET_WORK_ORDERS', payload: workOrders });
      } catch (error) {
        console.error('Failed to initialize application data:', error);
      }
    };

    initializeData();
  }, [dispatch]);

  // 切换 Tab 的处理函数
  const handleTabChange = (tab: 'devices' | 'workOrders') => {
    dispatch({ type: 'SET_ACTIVE_TAB', payload: tab });
  };

  // 处理状态筛选变化
  const handleStatusChange = (status: string) => {
    setSelectedStatus(status);
  };

  return (
    <div className="app-layout">
      {/* 顶部导航栏 */}
      <header className="top-header">
        <h1>星汇智慧空间</h1>
        <div className="header-right">
          <div className="tabs">
            <button 
              className={`tab ${activeTab === 'devices' ? 'active' : ''}`}
              onClick={() => handleTabChange('devices')}
            >
              设备看板
            </button>
            <button 
              className={`tab ${activeTab === 'workOrders' ? 'active' : ''}`}
              onClick={() => handleTabChange('workOrders')}
            >
              工单管理
            </button>
          </div>
          <div className="user-avatar" onClick={() => console.log('User profile clicked')}>
            👤
          </div>
        </div>
      </header>
      
      <div className="main-container">
        <Sidebar 
          selectedBuilding={selectedBuilding} 
          onBuildingSelect={(buildingId) => 
            dispatch({ type: 'SET_SELECTED_BUILDING', payload: buildingId })
          }
          selectedStatus={selectedStatus}
          onStatusSelect={handleStatusChange}
        />
        <main className={`main-content ${aiChatOpen ? 'compressed' : ''}`}>
          {/* 主要内容区域 */}
          {activeTab === 'devices' ? (
            <DeviceDashboard selectedStatus={selectedStatus} />
          ) : (
            <WorkOrderManagement />
          )}
        </main>
        {aiChatOpen && <AIChatSidebar />}
      </div>
      <button 
        className="ai-toggle-btn"
        onClick={() => dispatch({ type: 'TOGGLE_AI_CHAT' })}
      >
        <span className="ai-icon">🤖</span>
        <span className="ai-text">{aiChatOpen ? '收起AI助手' : 'AI助手'}</span>
      </button>
    </div>
  );
};