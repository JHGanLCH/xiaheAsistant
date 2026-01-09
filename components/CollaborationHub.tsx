
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';

const CollaborationHub: React.FC = () => {
  const [selectedGroup, setSelectedGroup] = useState<string | null>('group-1');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  
  const [messages, setMessages] = useState([
    { id: 'm1', sender: '系统', content: '由于最近原材料价格波动，建议小组讨论本季度的调价策略。', type: 'system', timestamp: '09:30' },
    { id: 'm2', sender: '运营总监', content: '@小禾 请分析一下目前的供应链风险。', type: 'other', timestamp: '14:15' },
    { id: 'm3', sender: '小禾', content: '分析显示，三家主要供应商中，有一家在近期物流延迟风险评分上升。建议优先考虑备选仓库调拨。', type: 'ai', timestamp: '14:20' }
  ]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!inputText.trim() || loading) return;
    
    const newMsg = { id: Date.now().toString(), sender: '我', content: inputText, type: 'user', timestamp: '现在' };
    const currentInput = inputText;
    setMessages([...messages, newMsg]);
    setInputText('');
    
    if (currentInput.includes('@小禾')) {
      setLoading(true);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const historyContext = messages.slice(-5).map(m => `${m.sender}: ${m.content}`).join('\n');
        
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `上下文历史:\n${historyContext}\n\n当前输入: ${currentInput}\n请以"小禾助手"的身份，针对上述对话给出专业建议。`,
        });

        const aiMsg = { 
          id: (Date.now()+1).toString(), 
          sender: '小禾', 
          content: response.text || "我还在思考中，请稍后。", 
          type: 'ai', 
          timestamp: '现在' 
        };
        setMessages(prev => [...prev, aiMsg]);
      } catch (error) {
        console.error("AI Collaboration Error:", error);
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex bg-white rounded-3xl shadow-sm border overflow-hidden">
      <div className="w-80 border-r flex flex-col shrink-0 bg-slate-50/30">
        <div className="p-6 border-b bg-white">
          <h3 className="text-xl font-black text-slate-800 mb-4">协同中心</h3>
          <div className="relative">
            <input 
              type="text" 
              placeholder="寻找问题或团队..." 
              className="w-full pl-10 pr-4 py-2.5 bg-slate-100 border-none rounded-2xl text-sm focus:ring-2 ring-indigo-500"
            />
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 absolute left-3.5 top-3 text-slate-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {[
            { id: 'group-1', name: '战略物资保障组', lastMsg: '小禾: 建议优先备货', time: '刚刚' },
            { id: 'group-2', name: 'ERP 升级技术部', lastMsg: '王工: 数据库迁移已完成', time: '2小时前' },
            { id: 'group-3', name: 'Q3 财务审计沟通', lastMsg: '系统: 发现异常报销单', time: '昨天' }
          ].map(group => (
            <button 
              key={group.id}
              onClick={() => setSelectedGroup(group.id)}
              className={`w-full p-5 flex gap-4 hover:bg-white transition-all border-b border-slate-100 last:border-none ${selectedGroup === group.id ? 'bg-white border-r-4 border-r-indigo-600 shadow-sm' : ''}`}
            >
              <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-indigo-500 to-purple-600 shrink-0 flex items-center justify-center font-bold text-white shadow-md">
                {group.name.charAt(0)}
              </div>
              <div className="flex-1 text-left min-w-0">
                <div className="flex items-center justify-between mb-1">
                  <h4 className="text-sm font-bold text-slate-800 truncate">{group.name}</h4>
                  <span className="text-[10px] text-slate-400 font-bold">{group.time}</span>
                </div>
                <p className="text-xs text-slate-500 truncate">{group.lastMsg}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 flex flex-col bg-slate-50/20">
        {selectedGroup ? (
          <>
            <div className="h-20 border-b px-8 flex items-center justify-between bg-white shrink-0 shadow-sm z-10">
              <div className="flex items-center gap-4">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 flex items-center justify-center text-indigo-600">
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z" />
                   </svg>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">战略物资保障组</h3>
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-green-500 animate-pulse"></span>
                    <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">12 成员在线</span>
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4">
                 <button className="p-2.5 text-slate-400 hover:bg-slate-50 hover:text-indigo-600 rounded-xl transition-all">
                    <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 5v.01M12 12v.01M12 19v.01M12 6a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2zm0 7a1 1 0 110-2 1 1 0 010 2z" />
                    </svg>
                 </button>
              </div>
            </div>
            
            <div ref={scrollRef} className="flex-1 p-8 space-y-8 overflow-y-auto">
              {messages.map(msg => (
                <div key={msg.id} className={`flex gap-4 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
                  <div className={`w-12 h-12 rounded-2xl shrink-0 flex items-center justify-center font-bold text-white text-sm shadow-sm ${
                    msg.type === 'ai' ? 'bg-slate-800' : msg.type === 'system' ? 'bg-indigo-100 text-indigo-600' : 'bg-indigo-600'
                  }`}>
                    {msg.sender.charAt(0)}
                  </div>
                  <div className={`max-w-[70%] p-5 rounded-3xl shadow-sm ${
                    msg.type === 'user' 
                    ? 'bg-indigo-600 text-white rounded-tr-none' 
                    : msg.type === 'ai'
                    ? 'bg-white border-2 border-indigo-50 rounded-tl-none ring-4 ring-indigo-500/5'
                    : 'bg-white border border-slate-100 rounded-tl-none text-slate-700'
                  }`}>
                    {msg.type === 'ai' && <div className="text-[10px] font-black text-indigo-600 mb-3 tracking-[0.2em] uppercase">XiaoHe AI System</div>}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
                    <div className={`flex items-center gap-2 mt-4 pt-3 border-t border-slate-50/10 ${msg.type === 'user' ? 'justify-end' : ''}`}>
                      <span className={`text-[9px] font-bold ${msg.type === 'user' ? 'text-indigo-200' : 'text-slate-400'}`}>
                        {msg.sender} • {msg.timestamp}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
              {loading && (
                <div className="flex gap-4">
                  <div className="w-12 h-12 rounded-2xl bg-slate-800 animate-pulse"></div>
                  <div className="bg-white border-2 border-indigo-100 p-5 rounded-3xl rounded-tl-none animate-pulse">
                    <div className="w-32 h-4 bg-slate-100 rounded"></div>
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 bg-white border-t shrink-0">
               <div className="flex items-center gap-2 mb-4 px-2">
                 {['@小禾 预测风险', '@小禾 统计报销', '查看物料表'].map(tool => (
                   <button 
                    key={tool} 
                    onClick={() => setInputText(prev => prev + ' ' + tool)}
                    className="text-[10px] font-black text-indigo-600 px-4 py-2 rounded-full bg-indigo-50 hover:bg-indigo-100 transition-all border border-indigo-100/50"
                   >
                     {tool}
                   </button>
                 ))}
               </div>
               <div className="flex gap-4 items-center bg-slate-50 rounded-3xl p-2 pl-4 border border-slate-100 focus-within:ring-2 ring-indigo-500/20 focus-within:bg-white transition-all">
                 <input 
                   value={inputText}
                   onChange={e => setInputText(e.target.value)}
                   onKeyPress={e => e.key === 'Enter' && handleSend()}
                   placeholder="输入消息，或输入 @小禾 唤醒助手..."
                   className="flex-1 bg-transparent border-none py-3 text-sm focus:ring-0"
                 />
                 <button 
                  onClick={handleSend}
                  disabled={loading}
                  className="bg-indigo-600 text-white w-12 h-12 rounded-2xl flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-300 shadow-xl shadow-indigo-200 shrink-0 transition-all"
                 >
                   <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6 rotate-90" viewBox="0 0 20 20" fill="currentColor">
                    <path d="M10.894 2.553a1 1 0 00-1.788 0l-7 14a1 1 0 001.169 1.409l5-1.429A1 1 0 009 15.571V11a1 1 0 112 0v4.571a1 1 0 00.725.962l5 1.428a1 1 0 001.17-1.408l-7-14z" />
                   </svg>
                 </button>
               </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-400 opacity-60 italic">
            <svg xmlns="http://www.w3.org/2000/svg" className="h-20 w-20 mb-6 text-slate-200" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
            </svg>
            <p className="text-lg font-bold">请从左侧列表选择一个讨论组</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default CollaborationHub;
