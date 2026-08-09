import React, { useState } from 'react';
import { presetCases } from '../data/presetCases';
import { DecisionTree, UtilityConfig, RiskCase, DecisionTreeNode } from '../types/decisionTree';
import { evaluateDecisionTree } from '../utils/treeEngine';
import { 
  Briefcase, 
  ArrowRight, 
  BookOpen, 
  Lightbulb, 
  CheckCircle2, 
  Search, 
  Cpu, 
  TrendingUp, 
  Factory, 
  Pill, 
  Award, 
  Shield, 
  Info, 
  Layers, 
  X,
  Target,
  AlertTriangle,
  Sliders
} from 'lucide-react';

interface CaseLibraryModuleProps {
  onLoadCase: (newTree: DecisionTree) => void;
  setActiveTab: (tab: any) => void;
  setUtilityConfig: React.Dispatch<React.SetStateAction<UtilityConfig>>;
}

export const CaseLibraryModule: React.FC<CaseLibraryModuleProps> = ({
  onLoadCase,
  setActiveTab,
  setUtilityConfig
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  const [previewCase, setPreviewCase] = useState<RiskCase | null>(null);

  // Extract unique categories
  const categories = [
    { id: 'all', name: '全部案例' },
    { id: '生产与制造管理', name: '生产与制造' },
    { id: '创新与研发风险', name: '医药与研发' },
    { id: '商业竞标与战略定价', name: '商业竞标' },
    { id: '高科技与芯片研发战略', name: '芯片与高科技' },
    { id: '金融投资与资产配置', name: '金融与股票' },
    { id: '企业风险控制与保险学', name: '风险与保险' },
  ];

  // Icon mapping
  const getCategoryIcon = (category: string) => {
    switch (category) {
      case '高科技与芯片研发战略':
        return <Cpu className="w-4 h-4 text-purple-600" />;
      case '金融投资与资产配置':
        return <TrendingUp className="w-4 h-4 text-emerald-600" />;
      case '生产与制造管理':
        return <Factory className="w-4 h-4 text-blue-600" />;
      case '创新与研发风险':
        return <Pill className="w-4 h-4 text-rose-600" />;
      case '商业竞标与战略定价':
        return <Award className="w-4 h-4 text-amber-600" />;
      case '企业风险控制与保险学':
        return <Shield className="w-4 h-4 text-indigo-600" />;
      default:
        return <Briefcase className="w-4 h-4 text-indigo-600" />;
    }
  };

  // Filter cases
  const filteredCases = presetCases.filter((c) => {
    const matchesCategory = selectedCategory === 'all' || c.category === selectedCategory;
    const matchesSearch =
      c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
      c.category.toLowerCase().includes(searchTerm.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Calculate worst downside payoff for a case
  const getWorstPayoff = (tree: DecisionTree): number => {
    let minPayoff = 0;
    Object.values(tree.nodes).forEach((n) => {
      if (n.type === 'terminal' && n.payoff < minPayoff) {
        minPayoff = n.payoff;
      }
    });
    return minPayoff;
  };

  // Get optimal child name
  const getOptimalChildName = (tree: DecisionTree): string => {
    const root = tree.nodes[tree.rootId];
    if (!root) return '未知';
    const optChildId = root.childrenIds.find((id) => tree.nodes[id]?.isOptimal);
    if (optChildId && tree.nodes[optChildId]) {
      return tree.nodes[optChildId].name;
    }
    // Fallback highest EMV child
    let bestName = '默认方案';
    let maxEmv = -Infinity;
    root.childrenIds.forEach((id) => {
      const child = tree.nodes[id];
      if (child && (child.emv || 0) > maxEmv) {
        maxEmv = child.emv || 0;
        bestName = child.name;
      }
    });
    return bestName;
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Slice */}
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 sm:p-8 shadow-xl relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <Briefcase className="w-3.5 h-3.5 text-indigo-400" /> 经典商业与战略风险案例库 (Management Case Library)
            </span>
            <span className="text-xs font-mono text-slate-400 bg-slate-800 px-3 py-1 rounded-full border border-slate-700">
              内含 6 大真实企业决策基准
            </span>
          </div>

          <div>
            <h2 className="text-2xl font-bold text-white tracking-tight">
              真实企业战略与商业风险决策场景基准 (Executive Decision Benchmarks)
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1.5 max-w-4xl leading-relaxed">
              汇集产能扩建、智能芯片战略选择、股票分批建仓、新药研发试销、竞标定价博弈及防灾保险效用选择。点击一键载入沙盒，即刻开启逆向推算、期望计算与敏感性概率模拟。
            </p>
          </div>

          {/* Quick Metrics Bar */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-xs">
              <span className="text-slate-400 block text-[11px]">基准案例覆盖</span>
              <span className="font-bold text-white text-sm">6 大行业战略领域</span>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-xs">
              <span className="text-slate-400 block text-[11px]">核心算法支撑</span>
              <span className="font-bold text-indigo-300 text-sm">EMV / EVPI / Rollback</span>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-xs">
              <span className="text-slate-400 block text-[11px]">效用偏好拟合</span>
              <span className="font-bold text-emerald-300 text-sm">中性 / 规避 / 偏好</span>
            </div>
            <div className="bg-slate-800/80 border border-slate-700/80 rounded-xl p-3 text-xs">
              <span className="text-slate-400 block text-[11px]">概率模拟集成</span>
              <span className="font-bold text-amber-300 text-sm">蒙特卡洛直方图</span>
            </div>
          </div>
        </div>
      </div>

      {/* Category Pills & Search Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs space-y-3">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          {/* Category Pills */}
          <div className="flex flex-wrap items-center gap-1.5">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  selectedCategory === cat.id
                    ? 'bg-indigo-600 text-white shadow-2xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200/80'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64 shrink-0">
            <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              placeholder="搜索案例或关键字..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            />
            {searchTerm && (
              <button
                onClick={() => setSearchTerm('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
              >
                ×
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Grid of Cases */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {filteredCases.map((c) => {
          const rootEmv = c.tree.nodes[c.tree.rootId]?.emv || 0;
          const worstPayoff = getWorstPayoff(c.tree);
          const optimalChildName = getOptimalChildName(c.tree);

          return (
            <div
              key={c.id}
              className="bg-white border border-slate-200/90 rounded-2xl p-6 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between space-y-4 hover:border-indigo-300 group"
            >
              <div className="space-y-3.5">
                {/* Case Card Header */}
                <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-800 border border-slate-200">
                    {getCategoryIcon(c.category)}
                    {c.category}
                  </span>
                  <span className="text-[11px] font-mono text-slate-400 flex items-center gap-1">
                    <Layers className="w-3 h-3" /> {Object.keys(c.tree.nodes).length} 个节点
                  </span>
                </div>

                {/* Case Title */}
                <h3 className="font-bold text-slate-900 text-base group-hover:text-indigo-600 transition-colors">
                  {c.title}
                </h3>

                {/* Background Box */}
                <p className="text-xs text-slate-600 leading-relaxed bg-slate-50 p-3.5 rounded-xl border border-slate-100">
                  {c.background}
                </p>

                {/* Quantitative Highlights Strip */}
                <div className="grid grid-cols-3 gap-2 bg-indigo-50/50 border border-indigo-100/80 rounded-xl p-3 text-xs">
                  <div>
                    <span className="text-[10px] text-slate-500 block font-medium">基准 EMV</span>
                    <span className="font-mono font-bold text-emerald-700 text-xs">
                      {rootEmv >= 0 ? `+${rootEmv.toFixed(1)}` : rootEmv.toFixed(1)} 万
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-medium">最大下行风险</span>
                    <span className="font-mono font-bold text-rose-600 text-xs">
                      {worstPayoff} 万
                    </span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-500 block font-medium">基准最优路径</span>
                    <span className="font-bold text-indigo-700 text-[11px] truncate block">
                      {optimalChildName}
                    </span>
                  </div>
                </div>

                {/* Key Insights */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider flex items-center gap-1">
                    <Lightbulb className="w-3.5 h-3.5 text-amber-500" /> 核心决策洞察 (Key Insights):
                  </span>
                  <ul className="space-y-1.5 text-xs text-slate-700">
                    {c.keyInsights.map((insight, idx) => (
                      <li key={idx} className="flex items-start gap-1.5 bg-slate-50/60 p-2 rounded-lg border border-slate-100">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                        <span className="leading-snug">{insight}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* EVPI Note if present */}
                {c.evpiNotes && (
                  <div className="p-3 bg-amber-50/60 border border-amber-200/80 rounded-xl text-[11px] text-amber-900 leading-relaxed flex items-start gap-2">
                    <Info className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                    <span><strong>情报价值备注:</strong> {c.evpiNotes}</span>
                  </div>
                )}
              </div>

              {/* Actions Footer */}
              <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-3">
                <button
                  onClick={() => setPreviewCase(c)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  预览结构
                </button>

                <button
                  onClick={() => {
                    if (c.id === 'case-disaster-insurance') {
                      const averseConfig = { type: 'averse' as const, riskTolerance: 200 };
                      setUtilityConfig(averseConfig);
                      onLoadCase(evaluateDecisionTree(c.tree, averseConfig));
                    } else if (c.id === 'case-stock-position-building') {
                      const neutralConfig = { type: 'neutral' as const, riskTolerance: 500 };
                      setUtilityConfig(neutralConfig);
                      onLoadCase(evaluateDecisionTree(c.tree, neutralConfig));
                    } else {
                      const neutralConfig = { type: 'neutral' as const, riskTolerance: 500 };
                      setUtilityConfig(neutralConfig);
                      onLoadCase(evaluateDecisionTree(c.tree, neutralConfig));
                    }
                    setActiveTab('sandbox');
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-sm transition-all active:scale-95 cursor-pointer"
                >
                  载入案例至沙盒 <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredCases.length === 0 && (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center text-slate-500 space-y-3">
          <Briefcase className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold">未找到匹配的案例</p>
          <button
            onClick={() => {
              setSelectedCategory('all');
              setSearchTerm('');
            }}
            className="px-3.5 py-1.5 bg-indigo-600 text-white text-xs font-medium rounded-lg"
          >
            重置筛选条件
          </button>
        </div>
      )}

      {/* Case Preview Modal */}
      {previewCase && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-white border border-slate-200 rounded-2xl max-w-2xl w-full p-6 shadow-2xl space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">
                  {previewCase.category}
                </span>
                <h3 className="font-bold text-slate-900 text-lg mt-1">{previewCase.title}</h3>
              </div>
              <button
                onClick={() => setPreviewCase(null)}
                className="p-1 hover:bg-slate-100 rounded-full text-slate-400 hover:text-slate-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 space-y-1">
                <span className="font-bold text-slate-800 block">案例背景描述:</span>
                <p className="text-slate-600 leading-relaxed">{previewCase.background}</p>
              </div>

              {/* Tree Nodes Hierarchy List */}
              <div className="space-y-2">
                <span className="font-bold text-slate-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-indigo-600" /> 决策树逻辑分支预览 (Decision Tree Nodes):
                </span>
                <div className="bg-slate-900 text-slate-200 p-4 rounded-xl space-y-2 font-mono text-[11px] max-h-60 overflow-y-auto">
                  {Object.values(previewCase.tree.nodes).map((node: DecisionTreeNode) => (
                    <div
                      key={node.id}
                      className={`p-2 rounded border flex justify-between items-center ${
                        node.isOptimal
                          ? 'border-emerald-500/80 bg-emerald-950/40 text-emerald-200'
                          : 'border-slate-800 bg-slate-950/50'
                      }`}
                    >
                      <div>
                        <span className="font-bold text-white mr-2">[{node.type.toUpperCase()}]</span>
                        <span>{node.name}</span>
                        {node.prob < 1 && <span className="text-amber-400 ml-2">(P={node.prob})</span>}
                      </div>
                      <div className="text-right shrink-0 ml-4">
                        {node.type === 'terminal' ? (
                          <span className="text-emerald-400 font-bold">Payoff: {node.payoff}万</span>
                        ) : (
                          <span className="text-indigo-300 font-bold">EMV: {node.emv?.toFixed(1)}万</span>
                        )}
                        {node.isOptimal && <span className="ml-2 text-emerald-400">★ 最优</span>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                onClick={() => setPreviewCase(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold rounded-xl text-xs"
              >
                关闭
              </button>
              <button
                onClick={() => {
                  if (previewCase.id === 'case-disaster-insurance') {
                    const averseConfig = { type: 'averse' as const, riskTolerance: 200 };
                    setUtilityConfig(averseConfig);
                    onLoadCase(evaluateDecisionTree(previewCase.tree, averseConfig));
                  } else {
                    const neutralConfig = { type: 'neutral' as const, riskTolerance: 500 };
                    setUtilityConfig(neutralConfig);
                    onLoadCase(evaluateDecisionTree(previewCase.tree, neutralConfig));
                  }
                  setPreviewCase(null);
                  setActiveTab('sandbox');
                }}
                className="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl text-xs"
              >
                载入至沙盒
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

