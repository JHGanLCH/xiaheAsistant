
import React, { useState, useEffect, useRef } from 'react';
import { GoogleGenAI, Type } from '@google/genai';

const getLocalDataAssets = () => {
  const tables = JSON.parse(localStorage.getItem('xiaohe_tables') || '[]');
  const docs = JSON.parse(localStorage.getItem('xiaohe_docs') || '[]');
  return { tables, docs };
};

const AIAssistant: React.FC = () => {
  const [messages, setMessages] = useState<any[]>([
    { id: '1', sender: 'XiaoHe', content: '您好，我是小禾智能。我已经连接了您的实时业务数据库和企业知识库。您可以直接问我“查看本月订单总额”或“分析供应链风险”。', isAi: true }
  ]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const handleSend = async () => {
    if (!input.trim() || loading) return;

    const userMsg = { id: Date.now().toString(), sender: 'User', content: input, isAi: false };
    setMessages(prev => [...prev, userMsg]);
    const currentInput = input;
    setInput('');
    setLoading(true);

    try {
      const { tables, docs } = getLocalDataAssets();
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

      // --- 第一阶段：意图识别与数据抓取 ---
      // 询问 AI 该问题是否涉及特定的业务表，以及需要哪些过滤条件
      const intentResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          用户问题: "${currentInput}"
          当前可用表结构:
          ${tables.map((t: any) => `- 表名: ${t.name}, 字段: ${t.columns.map((c: any) => c.name).join(',')}`).join('\n')}
          
          如果问题涉及查表，请返回JSON: { "targetTable": "表名", "filter": "关键词或空", "reason": "查询原因" }。
          如果不涉及查表，返回 { "targetTable": null }。
        `,
        config: { 
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              targetTable: { type: Type.STRING },
              filter: { type: Type.STRING },
              reason: { type: Type.STRING }
            }
          }
        }
      });

      const intent = JSON.parse(intentResponse.text || '{}');
      let dataContext = "";

      if (intent.targetTable) {
        const table = tables.find((t: any) => t.name === intent.targetTable);
        if (table && table.data) {
          // 执行简单的内存抓取/过滤
          let filteredData = table.data;
          if (intent.filter) {
            const f = intent.filter.toLowerCase();
            filteredData = table.data.filter((row: any) => 
              Object.values(row).some(val => String(val).toLowerCase().includes(f))
            );
          }
          // 只取前 10 条真实数据行喂给 AI
          dataContext = `从业务表 [${intent.targetTable}] 中实时抓取到的数据行：\n${JSON.stringify(filteredData.slice(0, 10), null, 2)}`;
        }
      }

      // --- 第二阶段：结合知识库和抓取到的数据进行最终回答 ---
      const relevantDocs = docs.filter((d: any) => 
        currentInput.includes(d.category) || d.name.includes(currentInput.slice(0, 3))
      ).slice(0, 1);

      const knowledgeContext = relevantDocs.length > 0 
        ? `知识库参考：${relevantDocs[0].content}`
        : "";

      const finalResponse = await ai.models.generateContent({
        model: 'gemini-3-flash-preview',
        contents: `
          【实时业务数据】
          ${dataContext || "未抓取到相关行数据"}

          【知识库参考】
          ${knowledgeContext}

          用户问题：${currentInput}

          请根据以上实时抓取的数据和知识库内容，直接回答用户的问题。如果是关于数据的统计或查询，请务必基于“实时业务数据”部分提供准确数字或状态。
        `,
        config: {
          systemInstruction: "你是一个能够直接读取企业实时数据库的小禾助手。当用户询问数据时，你会查看提供的‘实时业务数据’并进行总结回答。如果数据为空，请告知用户该表目前没有匹配的数据。",
        }
      });

      const aiResponse = { 
        id: (Date.now() + 1).toString(), 
        sender: 'XiaoHe', 
        content: finalResponse.text || "数据抓取完成，但我无法解析这些内容。", 
        isAi: true 
      };
      setMessages(prev => [...prev, aiResponse]);

    } catch (error) {
      console.error("AI Error:", error);
      setMessages(prev => [...prev, { id: 'err', sender: 'XiaoHe', content: '抱歉，数据链路连接超时，请稍后再试。', isAi: true }]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[calc(100vh-140px)] max-w-4xl mx-auto flex flex-col bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
      <div className="p-6 bg-slate-900 text-white flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 bg-indigo-600 rounded-2xl flex items-center justify-center font-bold text-2xl">禾</div>
          <div>
            <h3 className="font-bold text-lg">小禾智能交互中心</h3>
            <p className="text-xs text-indigo-300">实时数据链路已开启 (Real-time Data Link)</p>
          </div>
        </div>
        <div className="flex items-center gap-2 px-3 py-1 bg-green-500/10 rounded-full">
           <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
           <span className="text-[10px] font-bold text-green-400 uppercase">Live Data</span>
        </div>
      </div>

      <div ref={scrollRef} className="flex-1 overflow-y-auto p-6 space-y-6 bg-slate-50/30">
        {messages.map((msg) => (
          <div key={msg.id} className={`flex gap-4 ${msg.isAi ? '' : 'flex-row-reverse'}`}>
            <div className={`w-10 h-10 rounded-xl shrink-0 flex items-center justify-center font-bold text-white shadow-sm ${
              msg.isAi ? 'bg-slate-800' : 'bg-indigo-600'
            }`}>
              {msg.isAi ? '禾' : 'U'}
            </div>
            <div className={`max-w-[85%] p-5 rounded-3xl ${
              msg.isAi 
              ? 'bg-white border border-slate-100 rounded-tl-none text-slate-700 shadow-sm' 
              : 'bg-indigo-600 border-indigo-500 rounded-tr-none text-white shadow-md'
            }`}>
              <p className="text-sm leading-relaxed whitespace-pre-wrap">{msg.content}</p>
            </div>
          </div>
        ))}
        {loading && (
          <div className="flex gap-4">
            <div className="w-10 h-10 rounded-xl bg-slate-800 shrink-0 animate-pulse"></div>
            <div className="bg-white px-6 py-4 rounded-3xl rounded-tl-none border border-slate-100 flex items-center gap-3">
              <span className="text-xs font-bold text-slate-400 animate-pulse">正在抓取实时业务数据...</span>
              <div className="flex gap-1">
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce"></div>
                <div className="w-1.5 h-1.5 bg-indigo-400 rounded-full animate-bounce [animation-delay:0.2s]"></div>
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="p-6 bg-white border-t space-y-4">
        <div className="flex flex-wrap gap-2">
          {['查询 ERP 订单状态', '本月销售额汇总', '有哪些待处理的质量报告？'].map(chip => (
             <button 
              key={chip} 
              onClick={() => setInput(chip)}
              className="px-4 py-2 bg-indigo-50 text-indigo-700 text-xs font-bold rounded-xl hover:bg-indigo-600 hover:text-white transition-all"
             >
               {chip}
             </button>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <input 
            type="text" 
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && handleSend()}
            placeholder="询问数据，小禾将直接从业务表中为您抓取分析..."
            className="flex-1 bg-slate-100 border-2 border-transparent rounded-2xl px-6 py-4 text-sm focus:bg-white focus:border-indigo-500 transition-all outline-none"
          />
          <button 
            onClick={handleSend}
            disabled={loading}
            className="w-14 h-14 bg-indigo-600 text-white rounded-2xl flex items-center justify-center hover:bg-indigo-700 disabled:bg-slate-300 transition-all shadow-xl shadow-indigo-100"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M14 5l7 7m0 0l-7 7m7-7H3" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

export default AIAssistant;
