import React, { useState, useEffect } from 'react';
import { useAppContext } from '../../context/AppContext';
import { sendChatMessage } from '../../services/api';
import type { Device, Priority } from '../../types';

// 定义完整的消息类型
interface ChatMessage {
  role: string;
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: string;
    function: {
      name: string;
      arguments: string;
    };
  }>;
  tool_call_id?: string;
}

export const AIChatSidebar: React.FC = () => {
  const { dispatch } = useAppContext();
  const [inputValue, setInputValue] = useState('');
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      "role": "assistant",
      "content": "你好！我可以帮你：\n- 查询设备状态\n- 查看告警信息\n- 创建维修工单"
    }
  ]);
  const [isLoading, setIsLoading] = useState(false);

  const handleInputChange = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    setInputValue(e.target.value);
  };

  // 执行工具调用的函数
  const executeToolCall = async (toolName: string, args: any): Promise<string> => {
    try {
      switch (toolName) {
        case 'query_devices': {
          // 构建查询参数，直接利用 API 的过滤能力
          const params = new URLSearchParams();
          if (args.buildingId) params.append('buildingId', args.buildingId);
          if (args.status) params.append('status', args.status);
          if (args.type) params.append('type', args.type);
          
          const queryString = params.toString();
          const url = `/api/devices${queryString ? '?' + queryString : ''}`;
          
          const res = await fetch(url, {
            method: 'GET',
            headers: { 'Cache-Control': 'no-cache' }
          });
          
          if (!res.ok) throw new Error(`Failed to fetch devices: ${res.status}`);
          const devices = await res.json();
          
          return JSON.stringify(devices);
        }
        
        case 'query_alerts': {
          // 构建查询参数，直接利用 API 的过滤能力
          const params = new URLSearchParams();
          if (args.buildingId) params.append('buildingId', args.buildingId);
          if (args.level) params.append('level', args.level);
          
          const queryString = params.toString();
          const url = `/api/alerts${queryString ? '?' + queryString : ''}`;
          
          const res = await fetch(url, {
            method: 'GET',
            headers: { 'Cache-Control': 'no-cache' }
          });
          
          if (!res.ok) throw new Error(`Failed to fetch alerts: ${res.status}`);
          const alerts = await res.json();
          
          return JSON.stringify(alerts);
        }
        
        case 'create_work_order': {
          try {
            // 获取所有设备数据以解析设备名称/ID
            const devices: Device[] = await fetch('/api/devices', {
              headers: { 'Cache-Control': 'no-cache' }
            }).then(res => {
              if (!res.ok) throw new Error(`Failed to fetch devices: ${res.status}`);
              return res.json();
            });

            // 创建设备名称/ID 到标准 ID 的映射
            const deviceNameToIdMap: Record<string, string> = {};
            devices.forEach((device: Device) => {
              // 映射小写名称和原始 ID
              if (device.name) deviceNameToIdMap[device.name.toLowerCase().trim()] = device.id;
              if (device.id) deviceNameToIdMap[device.id.toLowerCase().trim()] = device.id;
            });

            // 转换设备标识符
            // args.deviceId 可能来自后端正则提取的 "空调_008" 或 "hvac_008"
            const inputDeviceId = args.deviceId?.toLowerCase().trim() || '';
            // 优先使用映射到的 ID，如果没有则使用原始输入（可能是直接传入的标准 ID）
            const deviceId = deviceNameToIdMap[inputDeviceId] || args.deviceId;
            
            if (!deviceId) {
              return JSON.stringify({ 
                error: `找不到设备：${args.deviceId}。请检查设备名称或 ID 是否正确。`
              });
            }

            // 转换优先级
            const priorityMap: Record<string, Priority> = {
              '高': 'high', '高优先级': 'high', 'high': 'high',
              '中': 'medium', '中优先级': 'medium', 'medium': 'medium', 
              '低': 'low', '低优先级': 'low', 'low': 'low'
            };
            const priority = priorityMap[args.priority?.toLowerCase().trim()] || 'medium';

            // 构建工单数据
            const workOrderData = {
              title: args.title || '维修工单',
              description: args.description || '设备需要维修',
              deviceId: deviceId,
              priority: priority
            };

            // 验证必要参数
            if (!workOrderData.title || !workOrderData.description || !workOrderData.deviceId) {
              return JSON.stringify({ 
                error: '创建工单失败：缺少必要参数。请提供标题、描述和设备信息。'
              });
            }

            // 创建工单
            const response = await fetch('/api/work-orders', {
              method: 'POST',
              headers: { 
                'Content-Type': 'application/json',
                'Cache-Control': 'no-cache'
              },
              body: JSON.stringify(workOrderData)
            });

            if (!response.ok) {
              const errorData = await response.json().catch(() => ({}));
              throw new Error(`创建工单失败: ${response.status} ${errorData.message || ''}`);
            }

            const newWorkOrder = await response.json();
            
            // 更新全局工单状态
            const allWorkOrders = await fetch('/api/work-orders', {
              headers: { 'Cache-Control': 'no-cache' }
            }).then(res => res.json());
            dispatch({ type: 'SET_WORK_ORDERS', payload: allWorkOrders });
            
            return JSON.stringify({
              success: true,
              message: `工单创建成功！ID: ${newWorkOrder.id}`,
              workOrder: newWorkOrder
            });

          } catch (error: unknown) {
            console.error('创建工单错误:', error);
            return JSON.stringify({ 
              error: `创建工单失败: ${(error as Error).message}`
            });
          }
        }
        
        default:
          console.warn(`未知的工具调用: ${toolName}`);
          return JSON.stringify({ 
            error: `不支持的工具: ${toolName}。可用工具：query_devices, query_alerts, create_work_order`
          });
      }
    } catch (error) {
      console.error(`执行工具 ${toolName} 时发生错误:`, error);
      return JSON.stringify({ error: `执行工具时发生错误: ${(error as Error).message}` });
    }
  };

  const handleSendMessage = async () => {
    if (inputValue.trim() === '' || isLoading) return;
    
    setIsLoading(true);
    
    // 添加用户消息
    const userMessage: ChatMessage = { role: 'user', content: inputValue };
    setMessages(prev => [...prev, userMessage]);
    setInputValue('');
    
    try {
      // 第一次请求：发送用户消息
      const currentMessages = [...messages, userMessage];
      const response1 = await sendChatMessage(currentMessages);
      
      if (response1.tool_calls && response1.tool_calls.length > 0) {
        // AI 返回了 tool_calls，需要执行工具调用
        const assistantMessageWithTools: ChatMessage = {
          role: 'assistant',
          content: null,
          tool_calls: response1.tool_calls
        };
        
        setMessages(prev => [...prev, assistantMessageWithTools]);
        
        // 显示"正在处理..."的消息 - 优化工具名称映射
        const getProcessingMessage = (toolName: string): string => {
          switch (toolName) {
            case 'query_devices':
              return '正在查询设备...';
            case 'query_alerts':
              return '正在查询告警...';
            case 'create_work_order':
              return '正在创建工单...';
            default:
              return `正在处理请求(${toolName})...`;
          }
        };
        
        const processingMessage: ChatMessage = {
          role: 'assistant',
          content: getProcessingMessage(response1.tool_calls[0].function.name)
        };
        setMessages(prev => [...prev, processingMessage]);
        
        // 执行所有工具调用
        const toolResults = await Promise.all(
          response1.tool_calls.map(async (toolCall: any) => {
            const args = JSON.parse(toolCall.function.arguments);
            const result = await executeToolCall(toolCall.function.name, args);
            
            return {
              role: 'tool',
              content: result,
              tool_call_id: toolCall.id
            };
          })
        );
        
        // 第二次请求：发送工具结果
        const messagesWithToolResults = [...currentMessages, assistantMessageWithTools, ...toolResults];
        const finalResponse = await sendChatMessage(messagesWithToolResults);
        
        // 移除"正在处理..."的消息，添加最终回复
        setMessages(prev => {
          const messagesWithoutProcessing = prev.slice(0, -1); // 移除最后一条"正在处理..."
          return [...messagesWithoutProcessing, finalResponse];
        });
      } else {
        // 直接返回文本回复
        setMessages(prev => [...prev, response1]);
      }
    } catch (error) {
      console.error('聊天处理错误:', error);
      const errorMessage: ChatMessage = {
        role: 'assistant',
        content: '抱歉，处理您的请求时发生了错误。请稍后重试。'
      };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  // 添加滚动到底部的副作用
  useEffect(() => {
    const container = document.querySelector('.ai-chat-container');
    if (container) {
      container.scrollTop = container.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleKeyPress = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey && !isLoading) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  // 处理消息内容的格式化显示
  const formatMessageContent = (content: string | null) => {
    if (!content) return null;
    
    // 将换行符转换为<br>标签，并确保每个列表项单独一行
    return content.split('\n').map((line, index) => {
      if (line.trim().startsWith('-')) {
        // 对于以"-"开头的行，确保前面有换行（除了第一行）
        return (
          <React.Fragment key={index}>
            {index > 0 && <br />}
            {line}
          </React.Fragment>
        );
      } else if (line.includes('需要我帮你') || line.includes('需要对某条告警')) {
        // 确保这类问答单独一行
        return (
          <React.Fragment key={index}>
            <br />
            {line}
          </React.Fragment>
        );
      } else {
        return (
          <React.Fragment key={index}>
            {index > 0 && <br />}
            {line}
          </React.Fragment>
        );
      }
    });
  };

  return (
    <aside className="ai-chat-sidebar">
      <div className="ai-header">
        <h3>🤖 AI 助手</h3>
        <button 
          className="ai-close-btn"
          onClick={() => dispatch({ type: 'TOGGLE_AI_CHAT' })}
        >
          ✕
        </button>
      </div>
      <div className="ai-chat-container">
        {messages.map((msg, index) => {
          // 跳过 content 为 null 的消息（如 tool_calls 消息）
          if (msg.content === null) return null;
          
          return (
            <div 
              key={index} 
              className={`message-bubble ${msg.role === 'assistant' ? 'ai-message' : 'user-message'}`}
            >
              <p>{formatMessageContent(msg.content)}</p>
            </div>
          );
        })}
        {isLoading && (
          <div className="message-bubble ai-message">
            <p>思考中...</p>
          </div>
        )}
      </div>
      <div className="ai-input-area">
        <textarea 
          placeholder="请输入问题..." 
          className="ai-input"
          value={inputValue}
          onChange={handleInputChange}
          onKeyDown={handleKeyPress}
          disabled={isLoading}
          rows={1}
        />
        <button 
          className="ai-send-btn" 
          onClick={handleSendMessage}
          disabled={isLoading || inputValue.trim() === ''}
        >
          ➤
        </button>
      </div>
    </aside>
  );
};