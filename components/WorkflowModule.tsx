
import React, { useState } from 'react';
import { GoogleGenAI, Type } from '@google/genai';

interface FormField {
  label: string;
  type: string;
}

const WorkflowModule: React.FC = () => {
  const [view, setView] = useState<'list' | 'designer'>('list');
  const [isAiGenerating, setIsAiGenerating] = useState(false);
  const [designFields, setDesignFields] = useState<FormField[]>([]);
  const [formName, setFormName] = useState('');

  const templates = [
    { id: '1', name: '差旅报销申请', version: 'V1.2', status: 'active', creator: 'HR', aiAdvice: '合规性检查已通过' },
    { id: '2', name: '物料采购审批', version: 'V2.0', status: 'active', creator: '供应链部', aiAdvice: '当前审批链存在闭环风险' },
    { id: '3', name: '设备报修流程', version: 'V1.0', status: 'inactive', creator: '运维部', aiAdvice: '建议增加资产编号字段' },
  ];

  const handleAiGenerate = async () => {
    setIsAiGenerating(true);
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const prompt = `为一个名为"${formName || '企业审批单'}"的业务生成至少5个必要的表单字段。请返回JSON数组，每个对象包含label(中文名)和type(text/number/date/select)。`;
      
      const response = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                label: { type: Type.STRING },
                type: { type: Type.STRING }
              },
              required: ["label", "type"]
            }
          }
        }
      });

      const fields = JSON.parse(response.text || '[]');
      setDesignFields(fields);
    } catch (error) {
      console.error("AI Generate Error:", error);
    } finally {
      setIsAiGenerating(false);
    }
  };

  const addField = (type: string) => {
    setDesignFields([...designFields, { label: '未命名组件', type }]);
  };

  if (view === 'designer') {
    return (
      <div className="h-full flex flex-col bg-white rounded-3xl overflow-hidden shadow-sm border animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="p-4 border-b flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-4">
            <button onClick={() => setView('list')} className="p-2 hover:bg-white rounded-lg transition-colors">
              <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M9.707 16.707a1 1 0 01-1.414 0l-6-6a1 1 0 010-1.414l6-6a1 1 0 011.414 1.414L5.414 9H17a1 1 0 110 2H5.414l4.293 4.293a1 1 0 010 1.414z" clipRule="evenodd" />
              </svg>
            </button>
            <input 
              className="bg-transparent border-none font-bold text-slate-800 text-lg focus:ring-0 w-64" 
              placeholder="请输入流程名称..." 
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
            />
          </div>
          <div className="flex gap-3">
            <button 
              onClick={handleAiGenerate}
              disabled={isAiGenerating}
              className="flex items-center gap-2 px-4 py-2 border-2 border-indigo-100 text-indigo-600 font-bold rounded-xl hover:bg-indigo-50 transition-all disabled:opacity-50"
            >
              <svg xmlns="http://www.w3.org/2000/svg" className={`h-4 w-4 ${isAiGenerating ? 'animate-spin' : ''}`} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <path d="M12 2v4m0 12v4M4.93 4.93l2.83 2.83m8.48 8.48l2.83 2.83M2 12h4m12 0h4M4.93 19.07l2.83-2.83m8.48-8.48l2.83-2.83" />
              </svg>
              {isAiGenerating ? '智能分析中...' : '小禾智能生成'}
            </button>
            <button className="px-5 py-2 bg-indigo-600 text-white font-bold rounded-xl hover:bg-indigo-700 shadow-lg shadow-indigo-200">保存流程</button>
          </div>
        </div>
        
        <div className="flex-1 flex overflow-hidden">
          <div className="w-72 border-r p-6 bg-slate-50/50 space-y-6">
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">AI 设计助理</p>
              <div className="bg-indigo-600 rounded-2xl p-4 text-white shadow-lg text-xs leading-relaxed mb-6">
                “您可以先输入流程名称，我会自动分析所需字段。您也可以手动点击下方组件添加。”
              </div>
            </div>
            <div>
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-4">组件库</p>
              <div className="grid grid-cols-2 gap-2">
                {[
                  { id: 'text', label: '短文本' },
                  { id: 'textarea', label: '长文本' },
                  { id: 'number', label: '数字' },
                  { id: 'date', label: '日期' },
                  { id: 'select', label: '下拉' },
                  { id: 'upload', label: '附件' }
                ].map(item => (
                  <button 
                    key={item.id}
                    onClick={() => addField(item.id)}
                    className="p-3 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-700 hover:border-indigo-400 hover:text-indigo-600 hover:shadow-sm transition-all text-center"
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex-1 p-8 bg-slate-100 flex justify-center overflow-y-auto">
             <div className="w-full max-w-2xl bg-white min-h-[800px] shadow-sm rounded-3xl p-10 space-y-8">
                {designFields.length > 0 ? (
                  <div className="space-y-6 animate-in fade-in duration-700">
                    <h2 className="text-2xl font-bold text-slate-800 pb-4 border-b border-slate-100">{formName || '未命名流程'}</h2>
                    {designFields.map((field, idx) => (
                      <div key={idx} className="group relative p-4 border border-transparent hover:border-indigo-100 hover:bg-indigo-50/30 rounded-2xl transition-all">
                        <label className="block text-sm font-bold text-slate-700 mb-2">{field.label}</label>
                        <div className="h-10 w-full bg-slate-50 border border-slate-200 rounded-xl px-4 flex items-center text-slate-400 text-xs italic">
                          此处显示 {field.type} 组件预览
                        </div>
                        <button 
                          onClick={() => setDesignFields(designFields.filter((_, i) => i !== idx))}
                          className="absolute -right-2 -top-2 w-6 h-6 bg-red-500 text-white rounded-full flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity"
                        >
                          ×
                        </button>
                      </div>
                    ))}
                    <div className="pt-8 border-t border-slate-100 flex justify-center">
                       <button className="text-slate-300 text-xs font-medium italic">-- 流程结束标识 --</button>
                    </div>
                  </div>
                ) : (
                  <div className="h-full flex flex-col items-center justify-center text-slate-300 space-y-4 pt-20">
                    <div className="w-16 h-16 rounded-full border-4 border-dashed border-slate-200 flex items-center justify-center">
                       <svg xmlns="http://www.w3.org/2000/svg" className="h-8 w-8" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                         <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                       </svg>
                    </div>
                    <p className="text-sm font-medium italic">在左侧选择组件，或使用“小禾智能生成”</p>
                  </div>
                )}
             </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-bold text-slate-800">流程中心</h3>
        <button 
          onClick={() => setView('designer')}
          className="flex items-center gap-2 px-5 py-2.5 bg-indigo-600 text-white font-bold rounded-2xl hover:bg-indigo-700 transition-all shadow-lg shadow-indigo-200"
        >
          <svg xmlns="http://www.w3.org/2000/svg" className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
            <path fillRule="evenodd" d="M10 3a1 1 0 011 1v5h5a1 1 0 110 2h-5v5a1 1 0 11-2 0v-5H4a1 1 0 110-2h5V4a1 1 0 011-1z" clipRule="evenodd" />
          </svg>
          定义新协同
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {templates.map((tpl) => (
          <div key={tpl.id} className="bg-white p-6 rounded-3xl shadow-sm border border-slate-100 flex flex-col hover:shadow-xl hover:-translate-y-1 transition-all relative overflow-hidden group">
            <div className="absolute top-0 right-0 p-4">
               <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                tpl.status === 'active' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-400'
               }`}>
                {tpl.status === 'active' ? '运行中' : '草稿'}
               </span>
            </div>
            <h4 className="text-xl font-bold text-slate-800 mb-1">{tpl.name}</h4>
            <p className="text-xs text-slate-500 mb-6">版本 {tpl.version} • 由 {tpl.creator} 创建</p>
            
            <div className="mb-6 p-4 bg-indigo-50/50 rounded-2xl border border-indigo-100/50 relative">
              <div className="absolute -top-2 left-4 px-2 bg-indigo-600 text-white text-[9px] font-bold rounded uppercase">AI Insight</div>
              <p className="text-xs text-slate-600 font-medium italic">“{tpl.aiAdvice}”</p>
            </div>

            <div className="mt-auto pt-4 border-t border-slate-50 flex items-center justify-between">
              <button className="text-sm font-bold text-indigo-600 hover:underline">编辑设计</button>
              <button className="text-sm font-bold text-slate-400 hover:text-slate-600">性能数据</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

export default WorkflowModule;
