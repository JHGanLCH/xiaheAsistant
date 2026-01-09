
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';

const data = [
  { name: 'Mon', value: 40, tasks: 24 },
  { name: 'Tue', value: 30, tasks: 13 },
  { name: 'Wed', value: 20, tasks: 98 },
  { name: 'Thu', value: 27, tasks: 39 },
  { name: 'Fri', value: 18, tasks: 48 },
  { name: 'Sat', value: 23, tasks: 38 },
  { name: 'Sun', value: 34, tasks: 43 },
];

const Dashboard: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {[
          { label: '待我处理', value: '12', trend: '+2', color: 'indigo' },
          { label: '正在执行流程', value: '45', trend: '+12%', color: 'emerald' },
          { label: '今日协同问题', value: '8', trend: '-1', color: 'orange' },
          { label: '系统同步点', value: '1,280', trend: 'Healthy', color: 'blue' },
        ].map((kpi, idx) => (
          <div key={idx} className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col gap-2">
            <span className="text-slate-500 text-sm font-medium">{kpi.label}</span>
            <div className="flex items-end justify-between">
              <span className="text-3xl font-bold text-slate-900">{kpi.value}</span>
              <span className={`text-xs px-2 py-1 rounded-full font-bold ${
                kpi.trend.includes('+') ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'
              }`}>{kpi.trend}</span>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white p-6 rounded-2xl shadow-sm border border-slate-100">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-slate-800">审批效率趋势</h3>
            <select className="text-sm bg-slate-50 border-none rounded-lg p-1">
              <option>最近7天</option>
              <option>最近30天</option>
            </select>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data}>
                <defs>
                  <linearGradient id="colorVal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#4f46e5" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#4f46e5" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <YAxis axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} />
                <Tooltip contentStyle={{borderRadius: '12px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)'}} />
                <Area type="monotone" dataKey="value" stroke="#4f46e5" strokeWidth={3} fillOpacity={1} fill="url(#colorVal)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl shadow-sm border border-slate-100 flex flex-col">
          <h3 className="text-lg font-bold text-slate-800 mb-4">待办任务</h3>
          <div className="flex-1 space-y-4 overflow-y-auto pr-2">
            {[
              { title: '采购申请 #PR0921', from: '张经理', time: '10分钟前', urgent: true },
              { title: '物料入库确认', from: '仓库A', time: '1小时前', urgent: false },
              { title: '销售合同审批', from: '李业务员', time: '2小时前', urgent: false },
              { title: 'MES 系统同步异常', from: '系统', time: '3小时前', urgent: true },
            ].map((task, idx) => (
              <div key={idx} className="flex gap-4 p-3 hover:bg-slate-50 rounded-xl transition-colors cursor-pointer border border-transparent hover:border-slate-100">
                <div className={`w-2 h-2 rounded-full mt-2 shrink-0 ${task.urgent ? 'bg-red-500' : 'bg-indigo-400'}`}></div>
                <div>
                  <p className="text-sm font-semibold text-slate-800">{task.title}</p>
                  <p className="text-xs text-slate-500 mt-1">发自 {task.from} • {task.time}</p>
                </div>
              </div>
            ))}
          </div>
          <button className="w-full mt-4 py-2 text-indigo-600 font-semibold text-sm hover:bg-indigo-50 rounded-xl transition-colors">查看全部待办</button>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
