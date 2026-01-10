
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI } from '@google/genai';

interface Employee {
  id: string;
  name: string;
  dept: string;
  title: string;
  avatar: string;
}

interface Attachment {
  name: string;
  size: string;
  type: string;
}

interface CollaborationIssue {
  id: string;
  type: 'group' | 'issue';
  name: string;
  dept?: string;
  initiator?: string;
  startTime?: string;
  description?: string;
  participants: string[]; // 存储 Employee ID
  lastMsg: string;
  time: string;
  attachments?: Attachment[];
}

const EMPLOYEES: Employee[] = [
  { id: 'e1', name: '张强', dept: '制造一课', title: '生产主管', avatar: 'https://i.pravatar.cc/150?u=e1' },
  { id: 'e2', name: '王梦', dept: '品质保证部', title: '质量工程师', avatar: 'https://i.pravatar.cc/150?u=e2' },
  { id: 'e3', name: '李华', dept: '技术研发中心', title: '机械设计', avatar: 'https://i.pravatar.cc/150?u=e3' },
  { id: 'e4', name: '陈诚', dept: '采购部', title: '采购专员', avatar: 'https://i.pravatar.cc/150?u=e4' },
];

const CollaborationHub: React.FC = () => {
  const [selectedId, setSelectedId] = useState<string | null>('PROB-20240525-001');
  const [inputText, setInputText] = useState('');
  const [loading, setLoading] = useState(false);
  const [showNewIssueModal, setShowNewIssueModal] = useState(false);
  const [showMentionList, setShowMentionList] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 发起问题表单
  const [issueForm, setIssueForm] = useState({
    title: '',
    dept: '生产管理部',
    content: '',
    attachments: [] as Attachment[],
    participants: ['e1'] as string[]
  });

  const [collaborations, setCollaborations] = useState<CollaborationIssue[]>(() => {
    const saved = localStorage.getItem('xiaohe_collaborations');
    if (saved) return JSON.parse(saved);
    return [
      { 
        id: 'PROB-20240525-001', 
        type: 'issue', 
        name: '生产线主轴温度异常', 
        dept: '制造一课', 
        initiator: 'Admin User', 
        startTime: '2024-05-25 09:00', 
        description: '3号流水线主轴运行2小时后温度升至85度，超出预警值。', 
        participants: ['e1', 'e2', 'e3'], 
        lastMsg: '系统: 已分配给技术部', 
        time: '昨天', 
        attachments: [{ name: '温度监控日志.pdf', size: '1.2MB', type: 'pdf' }] 
      }
    ];
  });

  const [messages, setMessages] = useState<Record<string, any[]>>({
    'PROB-20240525-001': [
      { id: 'm1', sender: '系统', content: '问题协同已启动。参与人: 张强, 王梦, 李华', type: 'system', timestamp: '09:00' },
      { id: 'm2', sender: '小禾', content: '我已分析了异常日志，建议检查冷却液循环泵。', type: 'ai', timestamp: '09:05' }
    ]
  });

  useEffect(() => {
    localStorage.setItem('xiaohe_collaborations', JSON.stringify(collaborations));
  }, [collaborations]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, selectedId]);

  const selectedCollab = collaborations.find(c => c.id === selectedId);
  const currentParticipants = EMPLOYEES.filter(e => selectedCollab?.participants.includes(e.id));

  const generateIssueId = () => {
    const date = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    const rand = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `PROB-${date}-${rand}`;
  };

  const handleCreateIssue = () => {
    if (!issueForm.title || !issueForm.content) return;
    const issueId = generateIssueId();
    const newIssue: CollaborationIssue = {
      id: issueId,
      type: 'issue',
      name: issueForm.title,
      dept: issueForm.dept,
      initiator: 'Admin User',
      startTime: new Date().toLocaleString(),
      description: issueForm.content,
      participants: issueForm.participants,
      lastMsg: '等待首次响应',
      time: '刚刚',
      attachments: issueForm.attachments
    };

    setCollaborations([newIssue, ...collaborations]);
    setMessages({ 
      ...messages, 
      [issueId]: [
        { id: `sys-${Date.now()}`, sender: '系统', content: `问题 ${issueId} 已建立。`, type: 'system' }
      ] 
    });
    setSelectedId(issueId);
    setShowNewIssueModal(false);
    setIssueForm({ title: '', dept: '生产管理部', content: '', attachments: [], participants: ['e1'] });
  };

  const handleInputChange = (val: string) => {
    setInputText(val);
    if (val.endsWith('@')) {
      setShowMentionList(true);
    } else if (!val.includes('@') || val.endsWith(' ')) {
      setShowMentionList(false);
    }
  };

  const insertMention = (name: string) => {
    setInputText(inputText + name + ' ');
    setShowMentionList(false);
  };

  const handleSend = async (contentOverride?: string, attachment?: Attachment) => {
    const text = contentOverride || inputText;
    if ((!text.trim() && !attachment) || !selectedId) return;

    const newMsg = { 
      id: Date.now().toString(), 
      sender: 'Admin', 
      content: text, 
      type: 'user', 
      attachment: attachment,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) 
    };
    
    setMessages(prev => ({ ...prev, [selectedId]: [...(prev[selectedId] || []), newMsg] }));
    setInputText('');

    if (text.includes('@小禾')) {
      setLoading(true);
      try {
        const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
        const response = await ai.models.generateContent({
          model: 'gemini-3-flash-preview',
          contents: `上下文问题: ${selectedCollab?.description}. 用户输入: ${text}`,
        });
        setMessages(prev => ({
          ...prev,
          [selectedId]: [...(prev[selectedId] || []), { id: `ai-${Date.now()}`, sender: '小禾', content: response.text, type: 'ai', timestamp: '现在' }]
        }));
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] flex bg-white rounded-3xl shadow-sm border border-slate-200 overflow-hidden relative">
      {/* 左侧列表 */}
      <div className="w-80 border-r flex flex-col shrink-0 bg-slate-50/50">
        <div className="p-6 border-b bg-white flex items-center justify-between">
          <h3 className="text-xl font-black text-slate-800 tracking-tight">协同问题</h3>
          <button onClick={() => setShowNewIssueModal(true)} className="p-2 bg-indigo-600 text-white rounded-xl shadow-lg hover:bg-indigo-700 transition-all">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          {collaborations.map(item => (
            <button key={item.id} onClick={() => setSelectedId(item.id)} className={`w-full p-5 flex gap-4 transition-all border-b border-slate-100 ${selectedId === item.id ? 'bg-white border-r-4 border-r-indigo-600 shadow-sm' : 'hover:bg-slate-100/50'}`}>
              <div className={`w-11 h-11 rounded-xl shrink-0 flex items-center justify-center font-bold text-white text-[10px] ${item.type === 'issue' ? 'bg-orange-500' : 'bg-indigo-600'}`}>
                {item.type === 'issue' ? 'ISSUE' : 'GRP'}
              </div>
              <div className="flex-1 text-left min-w-0">
                <h4 className="text-sm font-bold text-slate-800 truncate">{item.name}</h4>
                <p className="text-[10px] text-slate-400 font-bold mt-0.5 truncate uppercase">{item.id}</p>
              </div>
            </button>
          ))}
        </div>
      </div>

      {/* 右侧详情与对话 */}
      <div className="flex-1 flex flex-col relative overflow-hidden bg-white">
        {selectedCollab ? (
          <>
            <div className="h-16 border-b px-8 flex items-center justify-between bg-white z-10 shrink-0">
              <div className="flex flex-col">
                <h3 className="font-bold text-slate-800 text-sm truncate max-w-md">{selectedCollab.name}</h3>
                <p className="text-[9px] text-slate-400 font-black uppercase tracking-widest">{selectedCollab.id}</p>
              </div>
              <div className="flex items-center gap-3">
                 <div className="flex -space-x-2">
                    {currentParticipants.map(p => (
                      <img key={p.id} src={p.avatar} title={p.name} className="w-8 h-8 rounded-full border-2 border-white shadow-sm" alt={p.name} />
                    ))}
                    <button className="w-8 h-8 rounded-full bg-slate-100 border-2 border-white flex items-center justify-center text-slate-400 hover:bg-indigo-50 hover:text-indigo-600 transition-colors">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
                    </button>
                 </div>
                 <span className="text-[10px] font-black px-2 py-0.5 bg-green-50 text-green-600 rounded">运行中</span>
              </div>
            </div>

            <div ref={scrollRef} className="flex-1 p-8 space-y-6 overflow-y-auto bg-slate-50/20">
              {/* 问题详情顶部卡片 */}
              {selectedCollab.type === 'issue' && (
                <div className="bg-white border border-slate-200 rounded-3xl p-6 shadow-sm mb-6 animate-in slide-in-from-top-4">
                  <div className="grid grid-cols-4 gap-4 mb-6">
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">发起部门</label>
                      <p className="text-xs font-bold text-slate-700">{selectedCollab.dept}</p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">发起人</label>
                      <p className="text-xs font-bold text-slate-700">{selectedCollab.initiator}</p>
                    </div>
                    <div className="space-y-1">
                      <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">协同人员</label>
                      <p className="text-xs font-bold text-indigo-600 truncate">{currentParticipants.map(p => p.name).join(', ')}</p>
                    </div>
                    <div className="space-y-1 text-right">
                      <label className="text-[9px] font-black text-slate-300 uppercase tracking-widest">自动编号</label>
                      <p className="text-xs font-black text-indigo-600">{selectedCollab.id}</p>
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 rounded-2xl text-sm text-slate-600 leading-relaxed font-medium mb-4">
                    {selectedCollab.description}
                  </div>
                  {selectedCollab.attachments && selectedCollab.attachments.length > 0 && (
                    <div className="flex flex-wrap gap-2 pt-2">
                      {selectedCollab.attachments.map((file, i) => (
                        <div key={i} className="flex items-center gap-2 px-3 py-2 bg-white border rounded-xl text-xs font-bold text-slate-600 shadow-sm hover:border-indigo-400 cursor-pointer transition-all">
                          <svg className="w-4 h-4 text-indigo-500" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" strokeWidth="2.5"/></svg>
                          <span>{file.name}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="flex items-center gap-4 py-4">
                 <div className="flex-1 h-px bg-slate-100"></div>
                 <span className="text-[9px] font-black text-slate-300 uppercase tracking-widest shrink-0">协同互动记录</span>
                 <div className="flex-1 h-px bg-slate-100"></div>
              </div>

              {/* 历史与即时消息 */}
              {(messages[selectedId] || []).map(msg => {
                const isMentioned = msg.content.includes('@Admin') || msg.content.includes('@所有人');
                return (
                  <div key={msg.id} className={`flex gap-4 ${msg.type === 'user' ? 'flex-row-reverse' : ''}`}>
                    {msg.type !== 'system' && (
                      <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-bold text-white text-xs ${msg.type === 'ai' ? 'bg-slate-800' : 'bg-indigo-600'}`}>
                        {msg.sender.charAt(0)}
                      </div>
                    )}
                    <div className={`max-w-[70%] p-4 rounded-2xl shadow-sm text-sm ${
                      msg.type === 'user' ? 'bg-indigo-600 text-white rounded-tr-none' :
                      msg.type === 'ai' ? 'bg-white border border-indigo-100 rounded-tl-none text-slate-700' :
                      'bg-slate-200/50 text-slate-400 text-[10px] font-bold w-full text-center py-1.5 border-none italic'
                    } ${isMentioned ? 'ring-2 ring-yellow-400 ring-offset-2' : ''}`}>
                      {isMentioned && <div className="text-[9px] font-black mb-1 text-yellow-500 uppercase tracking-widest flex items-center gap-1"><svg className="w-3 h-3" fill="currentColor" viewBox="0 0 20 20"><path d="M10 2a6 6 0 00-6 6v3.586l-.707.707A1 1 0 004 14h12a1 1 0 00.707-1.707L16 11.586V8a6 6 0 00-6-6zM10 18a3 3 0 01-3-3h6a3 3 0 01-3 3z"/></svg> 有人@你</div>}
                      {msg.attachment && (
                        <div className="mb-3 p-3 bg-white/10 rounded-xl flex items-center gap-3 border border-white/20">
                           <div className="p-2 bg-white rounded-lg"><svg className="w-5 h-5 text-indigo-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" strokeWidth="2"/></svg></div>
                           <div className="text-left"><p className="text-xs font-bold leading-none">{msg.attachment.name}</p></div>
                        </div>
                      )}
                      <div className="whitespace-pre-wrap">
                        {msg.content.split(/(@\w+)/g).map((part, i) => 
                          part.startsWith('@') ? <span key={i} className="font-black text-yellow-400">{part}</span> : part
                        )}
                      </div>
                      {msg.timestamp && msg.type !== 'system' && <div className={`text-[9px] mt-2 opacity-50 ${msg.type === 'user' ? 'text-right' : ''}`}>{msg.timestamp}</div>}
                    </div>
                  </div>
                );
              })}
              {loading && <div className="text-center text-[10px] font-bold text-slate-300 animate-pulse tracking-widest italic">小禾正在处理您的建议...</div>}
            </div>

            {/* 输入区 */}
            <div className="p-6 bg-white border-t relative">
              {showMentionList && (
                <div className="absolute bottom-full left-6 mb-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 overflow-hidden z-20 animate-in slide-in-from-bottom-2">
                  <div className="p-3 border-b bg-slate-50 text-[9px] font-black text-slate-400 uppercase tracking-widest">提及人员</div>
                  <button onClick={() => insertMention('小禾')} className="w-full p-3 text-left hover:bg-indigo-50 text-xs font-bold flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center text-[10px] text-white">禾</div>
                    小禾 (AI)
                  </button>
                  {currentParticipants.map(p => (
                    <button key={p.id} onClick={() => insertMention(p.name)} className="w-full p-3 text-left hover:bg-indigo-50 text-xs font-bold flex items-center gap-2">
                      <img src={p.avatar} className="w-6 h-6 rounded" alt="" />
                      {p.name}
                    </button>
                  ))}
                  <button onClick={() => insertMention('所有人')} className="w-full p-3 text-left hover:bg-indigo-50 text-xs font-bold text-indigo-600 border-t">@ 所有人</button>
                </div>
              )}
              <div className="flex gap-4 items-center bg-slate-100 rounded-2xl p-2 pl-4 border-2 border-transparent focus-within:bg-white focus-within:border-indigo-500 transition-all shadow-inner relative">
                <input type="file" ref={fileInputRef} onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) handleSend("", { name: file.name, size: `${(file.size/1024).toFixed(1)}KB`, type: file.type });
                }} className="hidden" />
                <button onClick={() => fileInputRef.current?.click()} className="p-2 text-slate-400 hover:text-indigo-600 transition-colors">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path d="M15.172 7l-6.586 6.586a2 2 0 102.828 2.828l6.414-6.586a4 4 0 00-5.656-5.656l-6.415 6.585a6 6 0 108.486 8.486L20.5 13" strokeWidth="2.5"/></svg>
                </button>
                <input 
                  value={inputText}
                  onChange={e => handleInputChange(e.target.value)}
                  onKeyDown={e => e.key === 'Enter' && handleSend()}
                  placeholder="输入内容，使用 @ 提及人员..."
                  className="flex-1 bg-transparent border-none py-2.5 text-sm outline-none"
                />
                <button onClick={() => handleSend()} className="bg-indigo-600 text-white w-10 h-10 rounded-xl flex items-center justify-center hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M5 12h14M12 5l7 7-7 7"/></svg>
                </button>
              </div>
            </div>
          </>
        ) : (
          <div className="flex-1 flex flex-col items-center justify-center text-slate-300 font-black italic tracking-widest uppercase">请选择一个协同问题</div>
        )}
      </div>

      {/* 发起问题模态框 */}
      {showNewIssueModal && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center bg-slate-900/70 backdrop-blur-md p-4 animate-in fade-in">
          <div className="bg-white w-full max-w-2xl rounded-[3.5rem] p-12 shadow-2xl relative overflow-y-auto max-h-[90vh]">
            <button onClick={() => setShowNewIssueModal(false)} className="absolute top-8 right-8 text-slate-300 hover:text-slate-900"><svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg></button>
            <h3 className="text-3xl font-black text-slate-900 mb-8">发起协同立项</h3>
            
            <div className="grid grid-cols-2 gap-6">
               <div className="col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">问题标题</label>
                  <input value={issueForm.title} onChange={e => setIssueForm({...issueForm, title: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none" placeholder="简述核心问题..." />
               </div>
               <div className="col-span-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">参与人员 (点击选择)</label>
                  <div className="flex flex-wrap gap-2 mt-2">
                    {EMPLOYEES.map(emp => (
                      <button 
                        key={emp.id}
                        onClick={() => {
                          const exists = issueForm.participants.includes(emp.id);
                          setIssueForm({
                            ...issueForm,
                            participants: exists ? issueForm.participants.filter(id => id !== emp.id) : [...issueForm.participants, emp.id]
                          });
                        }}
                        className={`px-3 py-1.5 rounded-xl text-[10px] font-bold flex items-center gap-2 transition-all border-2 ${
                          issueForm.participants.includes(emp.id) ? 'bg-indigo-600 text-white border-indigo-600 shadow-md' : 'bg-white text-slate-400 border-slate-100 hover:border-indigo-200'
                        }`}
                      >
                        <img src={emp.avatar} className="w-4 h-4 rounded-full" alt="" />
                        {emp.name}
                      </button>
                    ))}
                  </div>
               </div>
               <div className="col-span-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">立项部门</label>
                  <select value={issueForm.dept} onChange={e => setIssueForm({...issueForm, dept: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none cursor-pointer">
                    <option value="生产管理部">生产管理部</option>
                    <option value="制造一课">制造一课</option>
                    <option value="技术研发中心">技术研发中心</option>
                  </select>
               </div>
               <div className="col-span-2">
                  <label className="text-[10px] font-black text-slate-400 uppercase mb-2 block tracking-widest">详细内容</label>
                  <textarea value={issueForm.content} onChange={e => setIssueForm({...issueForm, content: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none h-32 resize-none" placeholder="详细描述现状、影响及解决期望..."></textarea>
               </div>
            </div>

            <div className="mt-10 flex gap-4">
               <button onClick={() => setShowNewIssueModal(false)} className="flex-1 py-5 bg-slate-100 text-slate-500 font-black rounded-3xl">取消</button>
               <button onClick={handleCreateIssue} className="flex-[2] py-5 bg-indigo-600 text-white font-black rounded-3xl shadow-xl hover:bg-indigo-700">确认立项并邀请</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CollaborationHub;
