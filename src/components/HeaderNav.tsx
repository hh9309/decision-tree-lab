import React from 'react';
import { 
  BookOpen, 
  GitCommit, 
  RotateCcw, 
  TrendingUp, 
  Briefcase, 
  Code, 
  Sparkles, 
  FileText,
  Play,
  RotateCw,
  Layers
} from 'lucide-react';

export type TabType = 'theory' | 'sandbox' | 'rollback' | 'sensitivity' | 'cases' | 'code' | 'ai' | 'report' | 'multicriteria';

interface HeaderNavProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
  onResetTree: () => void;
  rootEmv: number;
}

export const HeaderNav: React.FC<HeaderNavProps> = ({
  activeTab,
  setActiveTab,
  onResetTree,
  rootEmv
}) => {
  const tabs = [
    { id: 'theory', label: '1. 风险理论', icon: BookOpen },
    { id: 'sandbox', label: '2. 树状沙盒', icon: GitCommit },
    { id: 'rollback', label: '3. 逆向推算', icon: RotateCcw },
    { id: 'sensitivity', label: '4. 敏感性分析', icon: TrendingUp },
    { id: 'cases', label: '5. 商业案例', icon: Briefcase },
    { id: 'code', label: '6. 代码引擎', icon: Code },
    { id: 'ai', label: '7. AI 风险诊断', icon: Sparkles },
    { id: 'report', label: '8. 决策报告', icon: FileText },
    { id: 'multicriteria', label: '9. 多目标决策', icon: Layers },
  ];

  return (
    <header className="bg-white border-b border-slate-200 text-slate-800 sticky top-0 z-40 shadow-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Top Title Bar */}
        <div className="flex flex-col md:flex-row md:items-center md:justify-between py-3.5 border-b border-slate-100 gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-indigo-600 flex items-center justify-center text-white shadow-sm shrink-0">
              <GitCommit className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 flex items-center gap-2">
                风险与管理决策树实验室
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-100">
                  Professional v2.4
                </span>
              </h1>
              <p className="text-xs text-slate-500">
                管理决策三要素 • EMV 期望货币价值 • Rollback 逆向剪枝推算 • 敏感性临界点 • Gemini AI 风险诊断
              </p>
            </div>
          </div>

          {/* Quick Stats & Controls */}
          <div className="flex items-center gap-3 self-end md:self-auto">
            <div className="bg-slate-50 px-3.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-2 text-xs">
              <span className="text-slate-500 font-medium">全局最优 EMV:</span>
              <span className={`font-bold font-mono text-sm ${rootEmv >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                {rootEmv > 0 ? `+${rootEmv.toFixed(2)}` : rootEmv.toFixed(2)} 万元
              </span>
            </div>

            <button
              onClick={onResetTree}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-indigo-700 bg-indigo-50 hover:bg-indigo-100 border border-indigo-100 rounded-lg transition-all"
              title="重置当前决策树为初始案例"
            >
              <RotateCw className="w-3.5 h-3.5" />
              重置沙盒
            </button>

            <button
              onClick={() => setActiveTab('rollback')}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-all"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              执行 Rollback 推算
            </button>
          </div>
        </div>

        {/* 8 Sliced Navigation Tabs */}
        <nav className="flex overflow-x-auto py-2.5 gap-1.5 no-scrollbar">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as TabType)}
                className={`flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isActive
                    ? 'bg-indigo-600 text-white shadow-sm font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${isActive ? 'text-white' : 'text-slate-500'}`} />
                {tab.label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
};
