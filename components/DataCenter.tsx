
import React, { useState, useEffect } from 'react';
import { GoogleGenAI, Type } from '@google/genai';

interface Column {
  name: string;
  type: 'string' | 'number' | 'date';
}

interface TableEntity {
  id: string;
  name: string;
  records: number;
  lastSync: string;
  status: 'Healthy' | 'Idle' | 'Error';
  aiTrend: string;
  columns: Column[];
  data: any[];
  sourceType: 'Manual' | 'AI' | 'Excel' | 'Database';
}

interface DocFile {
  id: string;
  name: string;
  size: string;
  uploadTime: string;
  uploader: string;
  category: string;
  description: string;
  aiSummary: string;
  content: string;
}

const INITIAL_CATEGORIES = ['战略规划', '质量体系', '规章制度', '技术文档'];

const loadInitialTables = (): TableEntity[] => {
  const saved = localStorage.getItem('xiaohe_tables');
  if (saved) return JSON.parse(saved);
  return [
    {
      id: '1',
      name: 'erp_orders_sync',
      records: 3,
      lastSync: '10分钟前',
      status: 'Healthy',
      aiTrend: '周环比增长12%',
      sourceType: 'Database',
      columns: [
        { name: 'order_id', type: 'string' },
        { name: 'customer_name', type: 'string' },
        { name: 'amount', type: 'number' },
        { name: 'status', type: 'string' }
      ],
      data: [
        { order_id: 'ORD-001', customer_name: '嘉兴机械厂', amount: 50000, status: '已完成' },
        { order_id: 'ORD-002', customer_name: '盛世商贸', amount: 12000, status: '待发货' },
        { order_id: 'ORD-003', customer_name: '立讯科技', amount: 88000, status: '处理中' },
      ]
    }
  ];
};

const loadInitialDocs = (): DocFile[] => {
  const saved = localStorage.getItem('xiaohe_docs');
  if (saved) return JSON.parse(saved);
  return [
    { 
      id: 'd1', 
      name: '2024 供应链风险评估报告', 
      size: '2.4MB', 
      uploadTime: '2024-05-10 14:30', 
      uploader: '张经理',
      category: '战略规划', 
      description: '针对2024年原材料价格波动对供应链影响的专项评估。',
      aiSummary: '识别出3个物流瓶颈节点，包括华东区仓储压力。建议增加备货冗余度。',
      content: '本报告详细分析了2024年上半年全球供应链环境对本企业的影响。核心风险点在于原材料价格上涨趋势与区域性物流瓶颈。华东区域仓储吞吐量已达预警线。'
    }
  ];
};

const DataCenter: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'tables' | 'documents'>('tables');
  
  // --- 分类管理 ---
  const [categories, setCategories] = useState<string[]>(() => {
    const saved = localStorage.getItem('xiaohe_categories');
    return saved ? JSON.parse(saved) : INITIAL_CATEGORIES;
  });
  const [isEditingCats, setIsEditingCats] = useState(false);

  // --- 业务实体状态 ---
  const [tables, setTables] = useState<TableEntity[]>(loadInitialTables());
  const [selectedTableId, setSelectedTableId] = useState<string | null>(null);
  const [showTableModal, setShowTableModal] = useState(false);
  const [editingTable, setEditingTable] = useState<Partial<TableEntity> | null>(null);

  // --- 知识库状态 ---
  const [documents, setDocuments] = useState<DocFile[]>(loadInitialDocs());
  const [activeCategory, setActiveCategory] = useState('全部');
  const [viewingDoc, setViewingDoc] = useState<DocFile | null>(null);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadForm, setUploadForm] = useState({ name: '', category: '', description: '' });

  // 持久化存储
  useEffect(() => {
    localStorage.setItem('xiaohe_tables', JSON.stringify(tables));
    localStorage.setItem('xiaohe_docs', JSON.stringify(documents));
    localStorage.setItem('xiaohe_categories', JSON.stringify(categories));
  }, [tables, documents, categories]);

  // --- 分类逻辑 ---
  const handleAddCategory = () => {
    const name = window.prompt("输入新分类名称");
    if (name && !categories.includes(name)) setCategories([...categories, name]);
  };

  const handleEditCategory = (oldName: string) => {
    const newName = window.prompt("修改分类名称", oldName);
    if (newName && newName !== oldName) {
      setCategories(categories.map(c => c === oldName ? newName : c));
      setDocuments(documents.map(d => d.category === oldName ? { ...d, category: newName } : d));
      if (activeCategory === oldName) setActiveCategory(newName);
    }
  };

  const handleDeleteCategory = (catName: string) => {
    if (confirm(`确定删除分类 "${catName}" 吗？该分类下的文档将变为“未分类”。`)) {
      setCategories(categories.filter(c => c !== catName));
      setDocuments(documents.map(d => d.category === catName ? { ...d, category: '未分类' } : d));
      if (activeCategory === catName) setActiveCategory('全部');
    }
  };

  // --- 表管理逻辑 ---
  const handleSaveTable = () => {
    if (!editingTable?.name) return;
    if (editingTable.id) {
      setTables(prev => prev.map(t => t.id === editingTable.id ? { ...t, ...editingTable } as TableEntity : t));
    } else {
      const newTable: TableEntity = {
        id: Date.now().toString(),
        name: editingTable.name,
        records: 0, lastSync: '刚刚', status: 'Idle', aiTrend: '新实体', sourceType: 'Manual',
        columns: editingTable.columns || [], data: []
      };
      setTables([newTable, ...tables]);
    }
    setShowTableModal(false);
  };

  // --- 知识库文档逻辑 ---
  const handleConfirmUpload = async () => {
    if (!uploadForm.name || !uploadForm.category) return;
    setIsUploading(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const res = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `针对文档标题“${uploadForm.name}”及其描述“${uploadForm.description}”，生成一段简短专业的AI摘要。`
      });
      const newDoc: DocFile = {
        id: Date.now().toString(),
        name: uploadForm.name,
        size: '1.5MB',
        uploadTime: new Date().toLocaleString(),
        uploader: '当前管理员',
        category: uploadForm.category,
        description: uploadForm.description || '无简要说明',
        aiSummary: res.text.slice(0, 150),
        content: `【实体文件内容预览】\n这是“${uploadForm.name}”的原始内容。系统已将其索引至向量数据库，以便小禾助手在后续对话中为您提供精准的知识检索。`
      };
      setDocuments([newDoc, ...documents]);
      setShowUploadModal(false);
      setUploadForm({ name: '', category: '', description: '' });
    } finally {
      setIsUploading(false);
    }
  };

  const handleDeleteDoc = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (confirm("确定要永久删除此文档吗？")) {
      setDocuments(prev => prev.filter(d => d.id !== id));
      if (viewingDoc?.id === id) setViewingDoc(null);
    }
  };

  return (
    <div className="flex flex-col h-full space-y-6">
      {/* 顶部标签页 */}
      <div className="flex items-center justify-between">
        <div className="flex bg-white p-1.5 rounded-2xl shadow-sm border border-slate-100">
          <button onClick={() => { setActiveTab('tables'); setSelectedTableId(null); }} className={`px-8 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'tables' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:text-slate-600'}`}>业务实体</button>
          <button onClick={() => setActiveTab('documents')} className={`px-8 py-2.5 rounded-xl text-sm font-black transition-all ${activeTab === 'documents' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-200' : 'text-slate-400 hover:text-slate-600'}`}>知识库</button>
        </div>
        {activeTab === 'documents' && (
          <button onClick={() => { setUploadForm({ ...uploadForm, category: categories[0] || '未分类' }); setShowUploadModal(true); }} className="px-6 py-3 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 flex items-center gap-2 hover:bg-indigo-700 transition-colors">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M12 4v16m8-8H4"/></svg>
            上传新知识
          </button>
        )}
      </div>

      {activeTab === 'tables' ? (
        // 业务实体视图
        selectedTableId ? (
          <div className="flex-1 bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden flex flex-col animate-in fade-in zoom-in-95">
             <div className="p-6 border-b flex items-center justify-between bg-slate-50/50">
              <button onClick={() => setSelectedTableId(null)} className="flex items-center gap-2 text-slate-500 font-bold hover:text-indigo-600 transition-colors">
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M15 19l-7-7 7-7"/></svg>
                返回列表
              </button>
              <h3 className="text-xl font-black text-slate-800">{tables.find(t => t.id === selectedTableId)?.name}</h3>
              <div className="w-24"></div>
            </div>
            <div className="flex-1 overflow-auto p-6">
               <table className="w-full text-left border-collapse">
                 <thead>
                   <tr className="border-b-2 border-slate-50">
                     {tables.find(t => t.id === selectedTableId)?.columns.map(c => <th key={c.name} className="py-4 px-4 text-xs font-black uppercase text-slate-400 tracking-wider">{c.name}</th>)}
                   </tr>
                 </thead>
                 <tbody className="divide-y divide-slate-50">
                   {tables.find(t => t.id === selectedTableId)?.data.map((row, i) => (
                     <tr key={i} className="hover:bg-slate-50/50 transition-colors">
                       {tables.find(t => t.id === selectedTableId)?.columns.map(c => <td key={c.name} className="py-4 px-4 text-sm font-medium text-slate-600">{row[c.name]}</td>)}
                     </tr>
                   ))}
                 </tbody>
               </table>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {tables.map(table => (
              <div key={table.id} onClick={() => setSelectedTableId(table.id)} className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm hover:shadow-xl transition-all cursor-pointer group">
                <div className="w-12 h-12 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 mb-6 group-hover:bg-indigo-600 group-hover:text-white transition-all">
                  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="2" d="M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4"/></svg>
                </div>
                <h4 className="text-lg font-black text-slate-800">{table.name}</h4>
                <div className="mt-2 flex gap-3 text-[10px] font-black uppercase text-slate-400">
                  <span>{table.columns.length} 字段</span>
                  <span>•</span>
                  <span>{table.records} 数据行</span>
                </div>
                <div className="mt-6 pt-6 border-t border-slate-50 flex items-center justify-between">
                  <span className="text-[10px] px-2 py-1 bg-slate-50 text-slate-400 rounded-lg font-bold">{table.sourceType}</span>
                  <div className="flex items-center gap-1.5">
                    <div className="w-1.5 h-1.5 rounded-full bg-green-500"></div>
                    <span className="text-[10px] font-bold text-slate-400 uppercase">Synced</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )
      ) : (
        // 知识库视图
        <div className="flex-1 flex gap-8 overflow-hidden">
          {/* 左侧分类栏 */}
          <div className="w-72 flex flex-col gap-6 shrink-0 overflow-y-auto">
            <div className="bg-white p-6 rounded-[2rem] border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">知识分类</span>
                <button onClick={() => setIsEditingCats(!isEditingCats)} className={`p-1.5 rounded-lg transition-colors ${isEditingCats ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-slate-50'}`}>
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"/></svg>
                </button>
              </div>
              <div className="space-y-1">
                <button onClick={() => setActiveCategory('全部')} className={`w-full text-left px-4 py-3 rounded-xl text-sm font-black transition-all ${activeCategory === '全部' ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-indigo-50'}`}>全部知识</button>
                {categories.map(cat => (
                  <div key={cat} className="group relative flex items-center">
                    <button onClick={() => setActiveCategory(cat)} className={`flex-1 text-left px-4 py-3 rounded-xl text-sm font-black transition-all ${activeCategory === cat ? 'bg-indigo-600 text-white shadow-lg shadow-indigo-100' : 'text-slate-500 hover:bg-indigo-50'}`}>{cat}</button>
                    {isEditingCats && (
                      <div className="absolute right-2 flex gap-1 animate-in fade-in slide-in-from-right-2">
                        <button onClick={() => handleEditCategory(cat)} className="p-1.5 bg-white/80 backdrop-blur rounded-lg text-indigo-600 shadow-sm border border-indigo-50 hover:bg-indigo-50"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z"/></svg></button>
                        <button onClick={() => handleDeleteCategory(cat)} className="p-1.5 bg-white/80 backdrop-blur rounded-lg text-red-500 shadow-sm border border-red-50 hover:bg-red-50"><svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"/></svg></button>
                      </div>
                    )}
                  </div>
                ))}
                <button onClick={handleAddCategory} className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-sm font-black border-2 border-dashed border-slate-100 text-slate-300 hover:border-indigo-200 hover:text-indigo-400 transition-all mt-4">+ 添加分类</button>
              </div>
            </div>
          </div>

          {/* 右侧文档网格 */}
          <div className="flex-1 overflow-y-auto pr-2 pb-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {documents.filter(d => activeCategory === '全部' || d.category === activeCategory).map(doc => (
                <div key={doc.id} onClick={() => setViewingDoc(doc)} className="bg-white p-8 rounded-[2.5rem] border border-slate-100 shadow-sm hover:shadow-2xl transition-all cursor-pointer group relative flex flex-col">
                  <div className="flex justify-between items-start mb-6">
                    <div className="w-14 h-14 bg-indigo-50 rounded-2xl flex items-center justify-center text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all shadow-sm">
                      <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                    </div>
                    <button onClick={(e) => handleDeleteDoc(doc.id, e)} className="p-2.5 text-slate-200 hover:text-red-500 hover:bg-red-50 rounded-xl opacity-0 group-hover:opacity-100 transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  </div>
                  <h5 className="text-lg font-black text-slate-800 pr-8 leading-snug line-clamp-2 mb-2">{doc.name}</h5>
                  <div className="flex items-center gap-3 mb-6">
                    <span className="text-[10px] font-black text-indigo-500 uppercase px-2 py-0.5 bg-indigo-50 rounded-md">{doc.category}</span>
                    <span className="text-[10px] font-black text-slate-300 uppercase">{doc.size}</span>
                  </div>
                  <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-6 italic">“{doc.description}”</p>
                  <div className="mt-auto pt-6 border-t border-slate-50 flex items-center justify-between text-[10px] font-bold text-slate-400">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-slate-100 border border-white flex items-center justify-center text-[8px]">{doc.uploader.charAt(0)}</div>
                      <span>{doc.uploader}</span>
                    </div>
                    <span>{doc.uploadTime.split(' ')[0]}</span>
                  </div>
                </div>
              ))}
            </div>
            {documents.filter(d => activeCategory === '全部' || d.category === activeCategory).length === 0 && (
              <div className="flex flex-col items-center justify-center py-40 opacity-20">
                <svg className="w-20 h-20 mb-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="1" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253"/></svg>
                <p className="font-black italic">此分类下暂无知识储备</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* --- 上传文档模态框 --- */}
      {showUploadModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-xl rounded-[3rem] p-10 shadow-2xl overflow-hidden relative border border-white/20">
            <h3 className="text-2xl font-black text-slate-800 mb-8">上传新知识资产</h3>
            <div className="space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">知识标题</label>
                <input value={uploadForm.name} onChange={e => setUploadForm({...uploadForm, name: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none transition-all" placeholder="输入文档完整标题..." />
              </div>
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">存储分类</label>
                  <select value={uploadForm.category} onChange={e => setUploadForm({...uploadForm, category: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none transition-all appearance-none cursor-pointer">
                    {categories.map(c => <option key={c} value={c}>{c}</option>)}
                    <option value="未分类">未分类</option>
                  </select>
                </div>
                <div>
                  <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">文件选择</label>
                  <div className="h-[60px] bg-slate-50 border-2 border-dashed border-slate-200 rounded-2xl flex items-center justify-center text-[10px] font-black text-slate-400">已选取 1 个文件 (2.1MB)</div>
                </div>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2 px-1">简要说明</label>
                <textarea value={uploadForm.description} onChange={e => setUploadForm({...uploadForm, description: e.target.value})} className="w-full px-6 py-4 bg-slate-50 border-2 border-transparent focus:border-indigo-500 rounded-2xl font-bold outline-none transition-all h-32 resize-none" placeholder="输入 100 字以内的背景说明..."></textarea>
              </div>
            </div>
            <div className="mt-10 flex gap-4">
              <button onClick={() => setShowUploadModal(false)} className="flex-1 py-5 bg-slate-100 text-slate-500 font-black rounded-2xl hover:bg-slate-200 transition-colors">取消</button>
              <button onClick={handleConfirmUpload} disabled={isUploading} className="flex-[2] py-5 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all disabled:opacity-50">
                {isUploading ? '正在进行 AI 文档预处理...' : '确认并解析上传'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* --- 文档详情查看面板 --- */}
      {viewingDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-end bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-5xl h-screen shadow-2xl flex flex-col animate-in slide-in-from-right duration-500">
            {/* 面板头部 */}
            <div className="p-10 border-b flex items-center justify-between">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 bg-indigo-600 rounded-[1.5rem] flex items-center justify-center text-white shadow-lg shadow-indigo-100">
                  <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="2" d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"/></svg>
                </div>
                <div>
                  <h3 className="text-2xl font-black text-slate-800">{viewingDoc.name}</h3>
                  <div className="flex items-center gap-4 mt-1 text-[10px] font-black uppercase tracking-widest text-slate-400">
                    <span className="text-indigo-600 bg-indigo-50 px-2 py-0.5 rounded">{viewingDoc.category}</span>
                    <span>•</span>
                    <span>{viewingDoc.size}</span>
                    <span>•</span>
                    <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-green-500"></div>实体文件就绪</span>
                  </div>
                </div>
              </div>
              <button onClick={() => setViewingDoc(null)} className="p-4 bg-slate-50 rounded-2xl text-slate-400 hover:text-slate-800 transition-colors">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeWidth="3" d="M6 18L18 6M6 6l12 12"/></svg>
              </button>
            </div>

            {/* 面板主内容 */}
            <div className="flex-1 flex overflow-hidden">
              <div className="flex-1 overflow-y-auto p-12 bg-slate-50/50">
                <div className="bg-white p-16 shadow-xl rounded-[4rem] border border-slate-100 min-h-full prose max-w-none relative overflow-hidden">
                   {/* 水印 */}
                   <div className="absolute top-10 right-10 opacity-[0.03] select-none pointer-events-none rotate-12">
                      <div className="text-8xl font-black">XIAO HE</div>
                   </div>
                   <h1 className="text-3xl font-black text-slate-800 mb-8 border-b pb-8 border-slate-100">{viewingDoc.name}</h1>
                   <div className="text-lg leading-relaxed text-slate-600 font-medium whitespace-pre-wrap">
                      {viewingDoc.content}
                   </div>
                   <div className="mt-20 pt-10 border-t border-dashed border-slate-200 flex justify-center italic text-slate-300 font-bold text-sm">
                      -- 企业机密文档 严禁外传 --
                   </div>
                </div>
              </div>

              {/* 右侧属性栏 */}
              <div className="w-96 border-l p-10 bg-white flex flex-col gap-10">
                <section>
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4 block">AI 核心摘要</label>
                  <div className="bg-slate-900 text-slate-300 p-8 rounded-[2.5rem] shadow-xl relative overflow-hidden">
                    <div className="absolute -top-4 -right-4 w-20 h-20 bg-indigo-500/10 blur-2xl rounded-full"></div>
                    <p className="text-sm font-bold italic leading-relaxed leading-relaxed tracking-wide">“{viewingDoc.aiSummary}”</p>
                  </div>
                </section>

                <section className="space-y-6 flex-1">
                  <label className="text-[10px] font-black text-slate-400 uppercase tracking-widest block">元数据信息</label>
                  {[
                    { label: '简要说明', value: viewingDoc.description },
                    { label: '上传人员', value: viewingDoc.uploader },
                    { label: '上传时间', value: viewingDoc.uploadTime },
                    { label: '文件大小', value: viewingDoc.size },
                  ].map(meta => (
                    <div key={meta.label} className="flex flex-col gap-1.5">
                      <span className="text-[10px] font-black text-indigo-500/50 uppercase">{meta.label}</span>
                      <p className="text-xs font-black text-slate-700 leading-relaxed">{meta.value}</p>
                    </div>
                  ))}
                </section>

                <div className="pt-10 border-t flex flex-col gap-3">
                   <button className="w-full py-4 bg-indigo-600 text-white font-black rounded-2xl shadow-xl shadow-indigo-100 hover:bg-indigo-700 transition-all">下载源文件</button>
                   <button onClick={(e) => handleDeleteDoc(viewingDoc.id, e)} className="w-full py-4 bg-red-50 text-red-500 font-black rounded-2xl hover:bg-red-100 transition-all">删除此文档资产</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DataCenter;
