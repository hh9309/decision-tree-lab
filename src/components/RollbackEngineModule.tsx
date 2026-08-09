import React, { useState } from 'react';
import { DecisionTree, DecisionTreeNode, UtilityConfig } from '../types/decisionTree';
import { evaluateDecisionTree } from '../utils/treeEngine';
import { 
  RotateCcw, 
  Play, 
  CheckCircle2, 
  XCircle, 
  Layers, 
  ArrowLeft, 
  Zap, 
  TrendingUp,
  FileText
} from 'lucide-react';

interface RollbackEngineModuleProps {
  tree: DecisionTree;
  utilityConfig: UtilityConfig;
}

export const RollbackEngineModule: React.FC<RollbackEngineModuleProps> = ({
  tree,
  utilityConfig
}) => {
  const evaluatedTree = evaluateDecisionTree(tree, utilityConfig);
  const rootNode = evaluatedTree.nodes[evaluatedTree.rootId];

  // Collect step-by-step logs from right to left
  const logs: { id: string; name: string; type: string; formula: string; emv: number; action: string }[] = [];
  const prunedBranches: { nodeName: string; parentName: string; emv: number; maxEmv: number; gap: number }[] = [];

  function collectLogs(nodeId: string) {
    const node = evaluatedTree.nodes[nodeId];
    if (!node) return;

    // Process children first (bottom-up / right-to-left)
    node.childrenIds.forEach((childId) => collectLogs(childId));

    if (node.type === 'terminal') {
      logs.push({
        id: node.id,
        name: node.name,
        type: '终局节点',
        formula: `净损益 = ${node.payoff} - ${node.cost || 0} = ${node.emv} 万元`,
        emv: node.emv || 0,
        action: '底端终局赋值'
      });
    } else if (node.type === 'chance') {
      const parts = node.childrenIds.map((cId) => {
        const c = evaluatedTree.nodes[cId];
        return `${c.prob}×(${c.emv} - ${c.cost || 0})`;
      });
      logs.push({
        id: node.id,
        name: node.name,
        type: '机会节点',
        formula: `E = ${parts.join(' + ')} - ${node.cost || 0} = ${node.emv} 万元`,
        emv: node.emv || 0,
        action: '期望值概率加权求和'
      });
    } else if (node.type === 'decision') {
      const childValues = node.childrenIds.map((cId) => {
        const c = evaluatedTree.nodes[cId];
        return `【${c.name}】:${c.emv}万`;
      });
      const maxVal = node.emv || 0;

      // Track pruned branches
      node.childrenIds.forEach((cId) => {
        const c = evaluatedTree.nodes[cId];
        if (c.isPruned) {
          prunedBranches.push({
            nodeName: c.name,
            parentName: node.name,
            emv: c.emv || 0,
            maxEmv: maxVal,
            gap: Math.round((maxVal - (c.emv || 0)) * 100) / 100
          });
        }
      });

      logs.push({
        id: node.id,
        name: node.name,
        type: '决策节点',
        formula: `Max(${childValues.join(', ')}) = ${node.emv} 万元`,
        emv: node.emv || 0,
        action: '比较加权期望值，自动剪掉劣势分支'
      });
    }
  }

  collectLogs(evaluatedTree.rootId);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Slice */}
      <div className="bg-indigo-900 border border-indigo-800 text-slate-100 rounded-xl p-6 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
            <RotateCcw className="w-3.5 h-3.5" /> 逆向推算 (Rollback Engine)
          </span>
          <h2 className="text-xl font-bold text-white">
            从右向左：概率汇总、期望值求和与决策节点剪枝
          </h2>
          <p className="text-xs text-indigo-200/80 mt-1">
            决策树逆向求解遵循折现动态规划（Dynamic Programming）逻辑，先在末端机会节点汇总风险概率，再在决策节点比较剪枝。
          </p>
        </div>

        <div className="bg-indigo-950/80 border border-indigo-700/80 p-4 rounded-xl text-right">
          <div className="text-xs text-indigo-300 font-medium">根节点全局最优期望值</div>
          <div className="text-2xl font-bold font-mono text-emerald-400">
            {rootNode?.emv !== undefined ? `${rootNode.emv.toFixed(2)} 万元` : '-'}
          </div>
        </div>
      </div>

      {/* Grid: Execution Steps & Pruned Summary */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Step-by-step Execution Log List */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <Layers className="w-4 h-4 text-emerald-600" /> 逆向推算全过程追踪日志 (Right-to-Left Steps)
            </h3>
            <span className="text-xs text-slate-400 font-mono">共 {logs.length} 个步骤</span>
          </div>

          <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
            {logs.map((log, index) => (
              <div
                key={`${log.id}-${index}`}
                className="p-3.5 rounded-lg border border-slate-200/80 bg-slate-50/60 hover:bg-white hover:shadow-2xs transition-all space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-slate-200 font-mono text-[10px] font-bold text-slate-700 flex items-center justify-center">
                      {index + 1}
                    </span>
                    <span className="font-bold text-slate-800">{log.name}</span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-medium ${
                      log.type === '决策节点'
                        ? 'bg-blue-100 text-blue-800'
                        : log.type === '机会节点'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}>
                      {log.type}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-emerald-700 text-xs">
                    EMV: {log.emv.toFixed(2)} 万
                  </span>
                </div>

                <div className="font-mono text-xs text-slate-600 bg-white p-2 rounded border border-slate-200/60">
                  {log.formula}
                </div>

                <div className="text-[11px] text-slate-500 flex items-center gap-1">
                  <ArrowLeft className="w-3 h-3 text-slate-400" /> {log.action}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Pruning & Optimal Strategy Summary */}
        <div className="lg:col-span-5 space-y-5">
          {/* Optimal Decision Path Trace */}
          <div className="bg-emerald-900/90 border border-emerald-700 text-white rounded-xl p-5 shadow-sm space-y-3">
            <h3 className="font-bold text-sm flex items-center gap-2 text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 全局最优决策路径 (Optimal Path Trace)
            </h3>

            <div className="space-y-2 text-xs">
              {Object.values(evaluatedTree.nodes)
                .filter((n) => n.isOptimal)
                .map((node) => (
                  <div
                    key={node.id}
                    className="p-2.5 rounded-lg bg-emerald-950/80 border border-emerald-800/80 flex items-center justify-between"
                  >
                    <div>
                      <span className="font-bold text-white">{node.name}</span>
                      <span className="text-[10px] text-emerald-400 block font-mono">
                        {node.type === 'decision' ? '[决策节点]' : node.type === 'chance' ? '[机会节点]' : '[终局节点]'}
                      </span>
                    </div>
                    <span className="font-mono font-bold text-emerald-300">
                      EMV: {node.emv !== undefined ? node.emv.toFixed(2) : '-'} 万
                    </span>
                  </div>
                ))}
            </div>
          </div>

          {/* Pruned Branches Card */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-3">
            <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
              <XCircle className="w-4 h-4 text-red-500" /> 被剪枝剔除的劣势分支 (Pruned Branches)
            </h3>

            {prunedBranches.length > 0 ? (
              <div className="space-y-2">
                {prunedBranches.map((pb, idx) => (
                  <div
                    key={idx}
                    className="p-3 rounded-lg bg-red-50/50 border border-red-200/80 text-xs space-y-1"
                  >
                    <div className="flex justify-between font-medium text-slate-800">
                      <span>已剪枝: 【{pb.nodeName}】</span>
                      <span className="font-mono text-red-600 font-bold">低于最优 {pb.gap} 万</span>
                    </div>
                    <div className="text-[11px] text-slate-500">
                      归属于【{pb.parentName}】。该分支 EMV 为 {pb.emv} 万，小于最优方案的 {pb.maxEmv} 万。
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-slate-400 italic">当前决策树未发现剪枝分支。</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
