import React from 'react'

interface SidebarProps {
  selectedBuilding: string
  onBuildingSelect: (buildingId: string) => void
  selectedStatus: string
  onStatusSelect: (statusId: string) => void
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  selectedBuilding, 
  onBuildingSelect,
  selectedStatus,
  onStatusSelect
}) => {
  // 楼栋数据将从API获取
  const buildings = [
    { id: 'B1', name: 'B1 栋' },
    { id: 'B2', name: 'B2 栋' },
    { id: 'B3', name: 'B3 栋' },
    { id: 'B4', name: 'B4 栋' },
    { id: 'B5', name: 'B5 栋' }
  ]
  
  // 状态选项
  const statusOptions = [
    { id: 'all', name: '全部' },
    { id: 'normal', name: '正常' },
    { id: 'warning', name: '告警' },
    { id: 'fault', name: '故障' },
    { id: 'offline', name: '离线' }
  ]

  return (
    <aside className="sidebar">
      <div className="building-selector">
        <h3>楼栋选择</h3>
        {buildings.map(building => (
          <button
            key={building.id}
            className={`building-item ${selectedBuilding === building.id ? 'active' : ''}`}
            onClick={() => onBuildingSelect(building.id)}
          >
            {building.name}
          </button>
        ))}
      </div>
      
        <h3>状态筛选</h3>
        {statusOptions.map(option => (
          <button
            key={option.id}
            className={`filter-option ${selectedStatus === option.id ? 'active' : ''}`}
            onClick={() => onStatusSelect(option.id)}
          >
            {option.name}
          </button>
        ))}
      
    </aside>
  )
}