import React, { useState } from 'react';
import { DecisionTree, UtilityConfig, DecisionTreeNode } from '../types/decisionTree';
import { evaluateDecisionTree, computeSensitivityData } from '../utils/treeEngine';
import { 
  FileText, 
  Download, 
  Printer, 
  CheckCircle2, 
  XCircle, 
  ArrowRight, 
  ShieldAlert, 
  TrendingUp, 
  Zap, 
  BarChart3, 
  Target, 
  Compass, 
  Info, 
  Layers, 
  Award, 
  AlertTriangle,
  PieChart,
  Calendar,
  Sparkles
} from 'lucide-react';

interface DecisionReportModuleProps {
  tree: DecisionTree;
  utilityConfig: UtilityConfig;
}

export const DecisionReportModule: React.FC<DecisionReportModuleProps> = ({
  tree,
  utilityConfig
}) => {
  const evaluatedTree = evaluateDecisionTree(tree, utilityConfig);
  const rootNode = evaluatedTree.nodes[evaluatedTree.rootId];

  // Find root level alternatives
  const alternatives = (rootNode?.childrenIds || [])
    .map((id) => evaluatedTree.nodes[id])
    .filter(Boolean);
  const optimalAlternative = alternatives.find((a) => a.isOptimal) || alternatives[0];

  // Find first chance node for sensitivity calculation
  const chanceNode = Object.values(evaluatedTree.nodes).find((n) => n.type === 'chance');
  const targetBranchId = chanceNode?.childrenIds[0] || '';
  const { criticalPoints } = chanceNode
    ? computeSensitivityData(evaluatedTree, chanceNode.id, targetBranchId)
    : { criticalPoints: [] };

  // Calculate EVPI (Expected Value of Perfect Information)
  // EVwPI = Sum over natural states j of (P(s_j) * max_a Payoff(a, s_j))
  let evpi = 0;
  let evwpi = 0;
  if (chanceNode && chanceNode.childrenIds.length > 0) {
    let maxEMVNoInfo = rootNode?.emv || 0;
    let perfectPayoffSum = 0;

    chanceNode.childrenIds.forEach((childId) => {
      const childState = evaluatedTree.nodes[childId];
      if (!childState) return;
      const pState = childState.prob || 0;

      // Find best payoff across all alternatives under this natural state
      let maxStatePayoff = -Infinity;
      alternatives.forEach((alt) => {
        // Find leaf matching this child state name or index
        const matchLeaf = Object.values(evaluatedTree.nodes).find(
          (n) => n.type === 'terminal' && n.parentId === alt.id && n.name.includes(childState.name)
        );
        const leafVal = matchLeaf ? matchLeaf.payoff - (matchLeaf.cost || 0) : (alt.emv || 0);
        if (leafVal > maxStatePayoff) {
          maxStatePayoff = leafVal;
        }
      });

      if (maxStatePayoff !== -Infinity) {
        perfectPayoffSum += pState * maxStatePayoff;
      }
    });

    if (perfectPayoffSum > maxEMVNoInfo) {
      evwpi = perfectPayoffSum;
      evpi = perfectPayoffSum - maxEMVNoInfo;
    }
  }

  // Helper for terminal leaves under a given node
  const getTerminalLeaves = (nodeId: string): DecisionTreeNode[] => {
    const leaves: DecisionTreeNode[] = [];
    const traverse = (id: string) => {
      const n = evaluatedTree.nodes[id];
      if (!n) return;
      if (n.type === 'terminal' || n.childrenIds.length === 0) {
        leaves.push(n);
      } else {
        n.childrenIds.forEach(traverse);
      }
    };
    traverse(nodeId);
    return leaves;
  };

  // Compute risk profile for an alternative
  const getAlternativeRiskProfile = (alt: DecisionTreeNode) => {
    const leaves = getTerminalLeaves(alt.id);
    if (leaves.length === 0) {
      const netVal = (alt.emv || 0) - (alt.cost || 0);
      return {
        minPayoff: netVal,
        maxPayoff: netVal,
        lossProb: netVal < 0 ? 1 : 0,
        winProb: netVal > 0 ? 1 : 0,
        leaves: []
      };
    }

    let minP = Infinity;
    let maxP = -Infinity;
    let lossProb = 0;
    let winProb = 0;

    leaves.forEach((leaf) => {
      const netPayoff = leaf.payoff - (leaf.cost || 0) - (alt.cost || 0);
      if (netPayoff < minP) minP = netPayoff;
      if (netPayoff > maxP) maxP = netPayoff;
      if (netPayoff < 0) lossProb += leaf.prob || 0;
      if (netPayoff > 0) winProb += leaf.prob || 0;
    });

    return {
      minPayoff: minP === Infinity ? 0 : minP,
      maxPayoff: maxP === -Infinity ? 0 : maxP,
      lossProb,
      winProb,
      leaves
    };
  };

  // Markdown Report Generator
  const generateMarkdownReport = () => {
    let md = `# 高管管理决策分析与风险评估报告\n\n`;
    md += `> **报告生成时间**: ${new Date().toLocaleString('zh-CN')}\n`;
    md += `> **决策评估模式**: ${utilityConfig.type === 'neutral' ? '期望货币价值 (EMV - 风险中性)' : '效用函数 (Utility - 风险规避/偏好)'}\n`;
    md += `> **全局推荐最优方案**: 【${optimalAlternative?.name || '主方案'}】 (加权期望值: ${rootNode?.emv?.toFixed(2)} 万元)\n\n`;

    md += `---\n\n`;

    md += `## 一、 执行摘要与战略推荐 (Executive Summary)\n\n`;
    md += `基于逆向推算 (Rollback) 剪枝算法，全局推荐最高效决策路径为：**【${optimalAlternative?.name || '主方案'}】**。\n`;
    md += `- **期望收益 (EMV)**: ${optimalAlternative?.emv?.toFixed(2)} 万元\n`;
    md += `- **投资/开发成本**: ${optimalAlternative?.cost || 0} 万元\n`;
    md += `- **决策法则**: 在权衡未来各种不确定自然状态概率分布后，该方案可提供最大的系统加权综合期望回报。\n\n`;

    md += `## 二、 方案对比与剪枝损益矩阵 (Decision Comparison Matrix)\n\n`;
    md += `| 决策方案 | 节点类型 | 投入成本 (万) | 期望货币价值 (EMV) | 效用分值 (Utility) | 剪枝决策状态 |\n`;
    md += `| :--- | :--- | :--- | :--- | :--- | :--- |\n`;
    alternatives.forEach((alt) => {
      md += `| ${alt.name} | ${alt.type} | ${alt.cost || 0} | ${alt.emv?.toFixed(2)} 万元 | ${alt.utility?.toFixed(2)} | ${alt.isOptimal ? '最优保留 √' : '剪枝淘汰 X'} |\n`;
    });
    md += `\n`;

    md += `## 三、 状态概率分布与 Rollback 推理明细 (State Probability Breakdown)\n\n`;
    alternatives.forEach((alt) => {
      const profile = getAlternativeRiskProfile(alt);
      md += `### 方案【${alt.name}】\n`;
      md += `- **加权 EMV**: ${alt.emv?.toFixed(2)} 万元\n`;
      if (profile.leaves.length > 0) {
        profile.leaves.forEach((leaf) => {
          const net = leaf.payoff - (leaf.cost || 0) - (alt.cost || 0);
          md += `  - 自然状态【${leaf.name}】(概率 P=${leaf.prob}): 损益 = ${net.toFixed(1)} 万元, 期望贡献 = ${(leaf.prob * net).toFixed(2)} 万元\n`;
        });
      }
      md += `\n`;
    });

    md += `## 四、 风险暴露与尾部不确定性评估 (Risk Exposure & Tail Risk)\n\n`;
    alternatives.forEach((alt) => {
      const profile = getAlternativeRiskProfile(alt);
      md += `- **方案【${alt.name}】**:\n`;
      md += `  - 最大潜在收益 (Max Upside): +${profile.maxPayoff.toFixed(1)} 万元\n`;
      md += `  - 最大潜在亏损 (Downside Risk): ${profile.minPayoff.toFixed(1)} 万元\n`;
      md += `  - 亏损发生概率 P(Loss < 0): ${(profile.lossProb * 100).toFixed(0)}%\n`;
      md += `  - 盈利发生概率 P(Win > 0): ${(profile.winProb * 100).toFixed(0)}%\n`;
    });
    md += `\n`;

    if (criticalPoints.length > 0) {
      md += `## 五、 敏感性分析与盈亏翻转临界点 (Sensitivity & Break-even Thresholds)\n\n`;
      criticalPoints.forEach((cp, idx) => {
        md += `### 临界点 ${idx + 1}: P* = ${(cp.prob * 100).toFixed(1)}%\n`;
        md += `- ${cp.description}\n`;
        md += `- **战略指引**: 当概率 P > ${(cp.prob * 100).toFixed(1)}% 时选【${cp.alternativeA}】，反之选【${cp.alternativeB}】。\n\n`;
      });
    }

    md += `## 六、 完全情报价值 (EVPI) 与信息收集策略 (EVPI & Information Value)\n\n`;
    if (evpi > 0) {
      md += `- **完全情报期望收益 (EVwPI)**: ${evwpi.toFixed(2)} 万元\n`;
      md += `- **完全情报价值 (EVPI)**: ${evpi.toFixed(2)} 万元\n`;
      md += `- **决策结论**: 在正式锁定投产/执行前，企业最多愿意支付 **${evpi.toFixed(2)} 万元** 用于专业可行性研究、市场试销或第三方验证，以完全消除风险不确定性。\n\n`;
    } else {
      md += `- **完全情报价值 (EVPI)**: 0.00 万元 (当前最优方案在各不确定自然状态下均具有极高主导地位)。\n\n`;
    }

    md += `## 七、 风险应对预案与落地实施路线图 (Implementation Roadmap)\n\n`;
    md += `1. **筹备期 (Phase 1)**: 锁定方案【${optimalAlternative?.name}】，制定风险控制细则与成本限额。\n`;
    md += `2. **试点与监控期 (Phase 2)**: 设置动态止损触发点 (Stop-Loss Trigger)，密切监控核心关键指标变化。\n`;
    md += `3. **全面深化期 (Phase 3)**: 根据市场反馈及时复盘，动态调整后期扩产或退出策略。\n\n`;

    md += `## 八、 完整决策树节点归档 (Full Node Inventory)\n\n`;
    Object.values(evaluatedTree.nodes).forEach((node) => {
      md += `- **${node.name}** [${node.type}] -> Cost: ${node.cost || 0}万 | EMV: ${node.emv !== undefined ? node.emv.toFixed(2) + '万' : '-'} | 状态: ${node.isOptimal ? '最优' : node.isPruned ? '剪枝' : '普通'}\n`;
    });

    return md;
  };

  const handleDownloadMarkdown = () => {
    const md = generateMarkdownReport();
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `executive_decision_report_${Date.now()}.md`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner Bar */}
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-2xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6 print:hidden relative overflow-hidden">
        <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-indigo-600/10 rounded-full blur-3xl pointer-events-none" />
        <div className="relative z-10 space-y-2 max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
            <FileText className="w-3.5 h-3.5 text-indigo-400" /> 8 大模块全维度高管决策报告 (Executive Decision Analysis)
          </span>
          <h2 className="text-2xl font-bold text-white tracking-tight">
            高管管理决策与风险评估全景报告 (Comprehensive Executive Report)
          </h2>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            自动包含执行摘要、方案对比矩阵、逆向剪枝分析、尾部风险暴露、临界点敏感性分析、完全情报价值 (EVPI) 及落地路线图等 8 大标准高管决策模块。
          </p>
        </div>

        <div className="relative z-10 flex flex-wrap items-center gap-2 shrink-0">
          <button
            onClick={handleDownloadMarkdown}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-800 hover:bg-slate-700 text-indigo-200 border border-slate-700 rounded-xl text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-sm"
          >
            <Download className="w-3.5 h-3.5 text-indigo-300" /> 导出 Markdown 报告
          </button>

          <button
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition-all active:scale-95 cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5" /> 打印 / 保存为 PDF 报告
          </button>
        </div>
      </div>

      {/* Printable Management Report Document */}
      <div className="bg-white border border-slate-200/90 rounded-2xl p-6 sm:p-10 shadow-sm space-y-10 print:border-none print:shadow-none print:p-0">
        {/* Document Header */}
        <div className="border-b border-slate-200 pb-6 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="px-2.5 py-1 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                实验室标准决策分析框架 (Lab Standard Frame)
              </span>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-2">
                【高管决策】风险型决策树 Rollback 评估与战略报告
              </h1>
              <p className="text-xs text-slate-500 mt-1">
                生成时间: {new Date().toLocaleString('zh-CN')} | 效用模式: {utilityConfig.type === 'neutral' ? '风险中性 (EMV)' : '风险规避 (Utility)'}
              </p>
            </div>

            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 text-right shrink-0">
              <span className="text-[11px] font-semibold text-emerald-800 block">全局推荐期望收益 (EMV)</span>
              <span className="text-2xl font-black font-mono text-emerald-700">
                +{rootNode?.emv?.toFixed(2)} 万元
              </span>
            </div>
          </div>
        </div>

        {/* SECTION 1: Executive Summary */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-emerald-600 pl-3">
            一、 执行摘要与战略推荐 (Executive Summary & Recommendation)
          </h2>

          <div className="p-5 bg-gradient-to-r from-emerald-50 via-slate-50 to-emerald-50/30 border border-emerald-200 rounded-2xl space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="text-base font-bold text-emerald-950 flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                推荐最佳战略路径: <span className="text-indigo-900 bg-indigo-100 px-3 py-1 rounded-xl">【{optimalAlternative?.name || '主方案'}】</span>
              </div>
              <span className="text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200">
                加权期望收益: +{optimalAlternative?.emv?.toFixed(2)} 万元
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-700 leading-relaxed">
              根据决策树逆向推算 (Rollback) 求解，方案 <strong className="text-slate-900">【{optimalAlternative?.name}】</strong> 在充分考量未来不确定市场状态的概率分布后，可获得最高加权期望货币价值 <span className="font-mono font-bold text-emerald-700">+{optimalAlternative?.emv?.toFixed(2)} 万元</span>。相较于其它竞争方案，该路径兼顾了收益最大化与下行风险控制，建议作为优先执行的主导战略。
            </p>

            {/* KPI Summary Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-500 block text-[11px]">前期投入成本</span>
                <span className="font-mono font-bold text-slate-800 text-sm">{optimalAlternative?.cost || 0} 万元</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-500 block text-[11px]">加权期望收益 (EMV)</span>
                <span className="font-mono font-bold text-emerald-700 text-sm">+{optimalAlternative?.emv?.toFixed(2)} 万元</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-500 block text-[11px]">完全情报价值 (EVPI)</span>
                <span className="font-mono font-bold text-amber-700 text-sm">{evpi.toFixed(2)} 万元</span>
              </div>
              <div className="bg-white p-3 rounded-xl border border-slate-200 text-xs">
                <span className="text-slate-500 block text-[11px]">决策状态</span>
                <span className="font-bold text-emerald-600 text-sm">最优方案 (保留)</span>
              </div>
            </div>
          </div>
        </div>

        {/* SECTION 2: Decision Comparison & Pruning Matrix */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-blue-600 pl-3">
            二、 方案对比与剪枝损益矩阵 (Decision Comparison & Pruning Matrix)
          </h2>

          <div className="overflow-x-auto border border-slate-200 rounded-xl shadow-2xs">
            <table className="w-full text-xs text-left">
              <thead className="bg-slate-50 text-slate-700 border-b border-slate-200 font-bold">
                <tr>
                  <th className="p-3.5">首层决策路径</th>
                  <th className="p-3.5">节点类型</th>
                  <th className="p-3.5">投入成本 (万)</th>
                  <th className="p-3.5">期望货币价值 (EMV)</th>
                  <th className="p-3.5">效用分值 (Utility)</th>
                  <th className="p-3.5">决策剪枝状态</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {alternatives.map((alt) => (
                  <tr key={alt.id} className={alt.isOptimal ? 'bg-emerald-50/40 font-medium' : 'hover:bg-slate-50/60'}>
                    <td className="p-3.5 font-bold text-slate-900">{alt.name}</td>
                    <td className="p-3.5 text-slate-600 font-mono">{alt.type}</td>
                    <td className="p-3.5 font-mono text-slate-700">{alt.cost || 0} 万元</td>
                    <td className="p-3.5 font-mono font-bold text-slate-900">
                      {alt.emv !== undefined ? `${alt.emv.toFixed(2)} 万元` : '-'}
                    </td>
                    <td className="p-3.5 font-mono text-slate-700">
                      {alt.utility !== undefined ? alt.utility.toFixed(2) : '-'}
                    </td>
                    <td className="p-3.5">
                      {alt.isOptimal ? (
                        <span className="inline-flex items-center gap-1.5 text-emerald-700 font-bold bg-emerald-100/80 px-2.5 py-1 rounded-lg border border-emerald-200">
                          <CheckCircle2 className="w-3.5 h-3.5" /> 最优方案 (保留)
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-slate-400 bg-slate-100 px-2.5 py-1 rounded-lg">
                          <XCircle className="w-3.5 h-3.5 text-slate-300" /> 已剪枝 (淘汰)
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* SECTION 3: State Probability & Rollback Breakdown */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-indigo-600 pl-3">
            三、 状态概率分布与 Rollback 推理明细 (State Probability Breakdown)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {alternatives.map((alt) => {
              const profile = getAlternativeRiskProfile(alt);
              return (
                <div key={alt.id} className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
                  <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                    <span className="font-bold text-slate-900 text-sm">【{alt.name}】状态分支明细</span>
                    <span className="font-mono font-bold text-indigo-700 text-xs">
                      加权 EMV: {alt.emv?.toFixed(2)} 万
                    </span>
                  </div>

                  {profile.leaves.length > 0 ? (
                    <div className="space-y-2 text-xs">
                      {profile.leaves.map((leaf) => {
                        const netPayoff = leaf.payoff - (leaf.cost || 0) - (alt.cost || 0);
                        const weightedContrib = (leaf.prob || 0) * netPayoff;
                        return (
                          <div key={leaf.id} className="p-2.5 bg-white border border-slate-200 rounded-lg flex justify-between items-center">
                            <div>
                              <span className="font-medium text-slate-800">{leaf.name}</span>
                              <span className="text-amber-600 font-mono text-[11px] ml-2">(P = {(leaf.prob * 100).toFixed(0)}%)</span>
                            </div>
                            <div className="text-right font-mono">
                              <span className={`font-bold ${netPayoff >= 0 ? 'text-emerald-700' : 'text-rose-600'}`}>
                                {netPayoff >= 0 ? `+${netPayoff.toFixed(1)}` : netPayoff.toFixed(1)}万
                              </span>
                              <span className="text-[10px] text-slate-400 block">
                                贡献: {weightedContrib >= 0 ? `+${weightedContrib.toFixed(1)}` : weightedContrib.toFixed(1)}万
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-500 italic p-2">为确定性方案，无下属随机状态分支。</p>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 4: Risk Exposure & Tail Risk */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-rose-600 pl-3">
            四、 风险暴露与尾部不确定性评估 (Risk Exposure & Tail Risk)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {alternatives.map((alt) => {
              const profile = getAlternativeRiskProfile(alt);
              return (
                <div key={alt.id} className="p-4 bg-white border border-slate-200 rounded-xl space-y-3 shadow-2xs">
                  <div className="font-bold text-slate-900 text-sm border-b border-slate-100 pb-2">
                    方案【{alt.name}】
                  </div>

                  <div className="space-y-2 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">最大潜在收益 (Max Upside)</span>
                      <span className="font-mono font-bold text-emerald-700">+{profile.maxPayoff.toFixed(1)} 万元</span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">最大潜在下行亏损 (Tail Risk)</span>
                      <span className={`font-mono font-bold ${profile.minPayoff < 0 ? 'text-rose-600' : 'text-slate-700'}`}>
                        {profile.minPayoff.toFixed(1)} 万元
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">亏损概率 P(Loss &lt; 0)</span>
                      <span className={`font-mono font-bold px-2 py-0.5 rounded text-[11px] ${profile.lossProb > 0.3 ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}`}>
                        {(profile.lossProb * 100).toFixed(0)}%
                      </span>
                    </div>

                    <div className="flex justify-between items-center">
                      <span className="text-slate-500">盈利概率 P(Win &gt; 0)</span>
                      <span className="font-mono font-bold text-emerald-700">
                        {(profile.winProb * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* SECTION 5: Sensitivity Analysis & Break-even Thresholds */}
        {criticalPoints.length > 0 && (
          <div className="space-y-4">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-amber-500 pl-3">
              五、 敏感性分析与关键临界点结论 (Sensitivity & Break-even Thresholds)
            </h2>

            <div className="space-y-3">
              {criticalPoints.map((cp, idx) => (
                <div key={idx} className="p-4 bg-amber-50/70 border border-amber-200 rounded-xl space-y-2">
                  <div className="flex items-center justify-between text-xs font-bold text-amber-900">
                    <span className="flex items-center gap-1.5">
                      <AlertTriangle className="w-4 h-4 text-amber-600" /> 决策临界点 P* #{idx + 1}
                    </span>
                    <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-amber-100 text-amber-900 font-bold border border-amber-300">
                      P* = {(cp.prob * 100).toFixed(1)}%
                    </span>
                  </div>

                  <p className="text-xs text-amber-900 leading-relaxed font-medium">
                    {cp.description}
                  </p>

                  <div className="text-[11px] text-amber-800 bg-white/60 p-2.5 rounded-lg border border-amber-200/80">
                    <strong>战略临界法则:</strong> 当该概率高于 <span className="font-mono font-bold text-amber-900">{(cp.prob * 100).toFixed(1)}%</span> 时，【{cp.alternativeA}】将占据绝对主导地位；若概率低于该阈值，主导方案将翻转切换为【{cp.alternativeB}】。
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* SECTION 6: EVPI Information Value Strategy */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-purple-600 pl-3">
            六、 完全情报价值 (EVPI) 与信息收集策略 (Information Value & EVPI)
          </h2>

          <div className="p-5 bg-purple-50/60 border border-purple-200 rounded-2xl space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-purple-200/80 pb-3">
              <div>
                <span className="text-xs font-bold text-purple-900">完全情报价值 (Expected Value of Perfect Information)</span>
                <p className="text-xs text-purple-700 mt-0.5">消除市场与技术不确定性后企业愿意支付的最优情报评估费用上限</p>
              </div>

              <div className="bg-white px-4 py-2 rounded-xl border border-purple-200 text-right shrink-0">
                <span className="text-[10px] text-slate-500 block">情报评估上限 (EVPI)</span>
                <span className="font-mono font-bold text-purple-700 text-base">{evpi.toFixed(2)} 万元</span>
              </div>
            </div>

            <div className="text-xs text-purple-900 leading-relaxed space-y-2">
              <p>
                - <strong>完全情报下期望收益 (EVwPI)</strong>: <span className="font-mono font-bold text-slate-900">{evwpi.toFixed(2)} 万元</span>。
              </p>
              <p>
                - <strong>情报收集行动指南</strong>: {evpi > 0 ? (
                  `由于存在不确定性，事前获得精准情报的理论价值为 ${evpi.toFixed(2)} 万元。建议企业在投入巨额预算前，可考虑安排不超过 ${evpi.toFixed(2)} 万元的专项预研、市场试销或第三方论证。`
                ) : (
                  '当前主导方案在各种市场状态下表现均稳定优秀，无需花费额外预算购买外部调研情报。'
                )}
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 7: Risk Mitigation & Roadmap */}
        <div className="space-y-4">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-slate-700 pl-3">
            七、 风险应对预案与落地实施路线图 (Implementation Roadmap)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-800">阶段 1: 筹备启动</span>
              <h4 className="font-bold text-slate-900 text-xs">明确战略基调与限额</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                正式锁定主导方案【{optimalAlternative?.name}】，严格控制前期固定研发与部署投入在预算范围以内。
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800">阶段 2: 试点与监测</span>
              <h4 className="font-bold text-slate-900 text-xs">动态监测与止损预警</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                设立关键风险监测窗口（如市场反馈率低于预警线），若面临下行风险触及止损点立即启动应急响应。
              </p>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">阶段 3: 全面复盘</span>
              <h4 className="font-bold text-slate-900 text-xs">深化规模与复盘优化</h4>
              <p className="text-xs text-slate-600 leading-relaxed">
                依据阶段性数据收益结果，评估是否追加投资扩大市场份额，或转向次优对冲方案。
              </p>
            </div>
          </div>
        </div>

        {/* SECTION 8: Tree Node Inventory */}
        <div className="space-y-4 pt-4 border-t border-slate-200">
          <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2 border-l-4 border-slate-400 pl-3">
            八、 完整决策树拓扑节点归档 (Full Node Inventory)
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
            {Object.values(evaluatedTree.nodes).map((node) => (
              <div
                key={node.id}
                className={`p-3 border rounded-xl space-y-1 ${
                  node.isOptimal
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : node.isPruned
                    ? 'border-slate-200 bg-slate-50/60 opacity-75'
                    : 'border-slate-200 bg-white'
                }`}
              >
                <div className="font-bold text-slate-900 flex justify-between items-center">
                  <span className="truncate mr-1">{node.name}</span>
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-slate-200/80 text-slate-700">
                    {node.type}
                  </span>
                </div>

                <div className="flex justify-between items-center text-[11px] font-mono text-slate-600 pt-1 border-t border-slate-100">
                  <span>Cost: {node.cost || 0}万</span>
                  <span className="font-bold text-slate-900">
                    EMV: {node.emv !== undefined ? `${node.emv.toFixed(1)}万` : '-'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

