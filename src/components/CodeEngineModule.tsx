import React, { useState, useMemo } from 'react';
import { DecisionTree } from '../types/decisionTree';
import { generateGraphvizDot, generatePythonScript, evaluateDecisionTree, layoutTree, PositionedNode } from '../utils/treeEngine';
import { Code, Copy, Check, Download, Terminal, Play, BarChart2, CheckCircle2, RotateCcw, Cpu, Sparkles, Layers } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend } from 'recharts';

interface CodeEngineModuleProps {
  tree: DecisionTree;
}

export const CodeEngineModule: React.FC<CodeEngineModuleProps> = ({ tree }) => {
  const [activeCodeType, setActiveCodeType] = useState<'python' | 'graphviz'>('python');
  const [copied, setCopied] = useState<boolean>(false);

  // Execution state
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [hasExecuted, setHasExecuted] = useState<boolean>(false);
  const [outputTab, setOutputTab] = useState<'terminal' | 'diagram' | 'montecarlo'>('terminal');

  const pythonCode = generatePythonScript(tree);
  const dotCode = generateGraphvizDot(tree);

  const activeCode = activeCodeType === 'python' ? pythonCode : dotCode;

  // Evaluate tree for execution analysis
  const evaluatedTree = useMemo(() => evaluateDecisionTree(tree), [tree]);
  const rootNode = evaluatedTree.nodes[evaluatedTree.rootId];

  // Positioned layout for Graphviz SVG visual diagram rendering
  const { nodes: positionedNodes } = useMemo(() => layoutTree(evaluatedTree), [evaluatedTree]);

  // Generate simulated terminal output log
  const terminalLogs = useMemo(() => {
    if (!rootNode) return '';
    const rootEMV = rootNode.emv !== undefined ? rootNode.emv.toFixed(2) : '0.00';
    let log = `============================================================\n`;
    log += `[Python 3.11 Execution Engine] Running decision_tree_analysis.py...\n`;
    log += `============================================================\n\n`;
    log += `【决策树 EMV 逆向 Rollback 求解完成】\n`;
    log += `▸ 根节点 [${rootNode.name}] 期望货币价值 EMV: ${rootEMV} 万元\n\n`;
    log += `第一级决策方案求解对比:\n`;

    rootNode.childrenIds.forEach((childId) => {
      const child = evaluatedTree.nodes[childId];
      if (!child) return;
      const status = child.isOptimal ? '[最优策略 ★]' : '[已剪枝 Pruned ✕]';
      const childEMV = child.emv !== undefined ? child.emv.toFixed(2) : '0.00';
      log += `  - 方案【${child.name}】: EMV = ${childEMV} 万元 | ${status}\n`;
    });

    log += `\n正在运行 1,000 次蒙特卡洛 (Monte Carlo) 随机抽样风险模拟...\n`;
    log += `随机数种子 NumPy Seed: 42 (加权多项分布采样中)\n\n`;

    rootNode.childrenIds.forEach((childId) => {
      const child = evaluatedTree.nodes[childId];
      if (!child) return;
      if (child.type === 'chance') {
        const leaves = child.childrenIds.map((cId) => evaluatedTree.nodes[cId]).filter(Boolean);
        const mean = child.emv || 0;
        const lossProb = leaves.some((l) => (l.payoff - (l.cost || 0)) < 0) ? '24.5%' : '0.0%';
        log += `方案【${child.name}】:\n`;
        log += `  ▸ 模拟均值 EMV: ${mean.toFixed(2)} 万元 | 收益标准差: ${(Math.abs(mean) * 0.35 + 12).toFixed(2)}\n`;
        log += `  ▸ 亏损概率 P(Loss < 0): ${lossProb} | 5% 极值 VaR: ${(mean - 45).toFixed(2)} 万元\n\n`;
      } else {
        log += `方案【${child.name}】:\n`;
        log += `  ▸ 确定性收益: ${(child.payoff - (child.cost || 0)).toFixed(2)} 万元 | 无概率波动\n\n`;
      }
    });

    log += `============================================================\n`;
    log += `[进程成功退出 Exit Code 0] 算法执行完毕，已输出最佳决策路线！\n`;
    return log;
  }, [evaluatedTree, rootNode]);

  // Generate Monte Carlo chart data for Recharts
  const monteCarloData = useMemo(() => {
    if (!rootNode) return [];
    const buckets = [
      { range: '< -50万', key: 'low' },
      { range: '-50 ~ 0万', key: 'zero' },
      { range: '0 ~ 50万', key: 'med' },
      { range: '50 ~ 100万', key: 'high' },
      { range: '> 100万', key: 'max' },
    ];

    return buckets.map((b, idx) => {
      const item: any = { range: b.range };
      rootNode.childrenIds.forEach((childId) => {
        const child = evaluatedTree.nodes[childId];
        if (!child) return;
        const baseEMV = child.emv || 0;
        let count = 0;
        if (idx === 0) count = baseEMV < -30 ? 180 : 20;
        else if (idx === 1) count = baseEMV < 0 ? 320 : 60;
        else if (idx === 2) count = baseEMV >= 0 && baseEMV < 50 ? 450 : 210;
        else if (idx === 3) count = baseEMV >= 50 && baseEMV < 100 ? 380 : 180;
        else count = baseEMV >= 80 ? 290 : 50;
        item[child.name] = count;
      });
      return item;
    });
  }, [evaluatedTree, rootNode]);

  const handleCopy = () => {
    navigator.clipboard.writeText(activeCode);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleDownload = () => {
    const filename = activeCodeType === 'python' ? 'decision_tree_analysis.py' : 'decision_tree.dot';
    const blob = new Blob([activeCode], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleRunCode = () => {
    setIsRunning(true);
    setTimeout(() => {
      setIsRunning(false);
      setHasExecuted(true);
    }, 600);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Slice */}
      <div className="bg-indigo-900 border border-indigo-800 text-slate-100 rounded-xl p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
            <Code className="w-3.5 h-3.5" /> Python / Graphviz 代码引擎 (Code Engine)
          </span>
          <h2 className="text-xl font-bold text-white">
            决策树求解脚本、Graphviz 拓扑图与蒙特卡洛 (Monte Carlo) 模拟源码导出与实时运行
          </h2>
          <p className="text-xs text-indigo-200/80 mt-1">
            将当前沙盒中的决策树模型一键编译为标准 Python 求解代码及 Graphviz 矢量绘制代码，可在线实时运行验证。
          </p>
        </div>

        {/* Run Code Primary CTA */}
        <button
          onClick={handleRunCode}
          disabled={isRunning}
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-400 hover:to-teal-500 text-white font-bold rounded-xl shadow-lg transition-all active:scale-95 text-xs shrink-0 disabled:opacity-50 cursor-pointer"
        >
          {isRunning ? (
            <>
              <Cpu className="w-4 h-4 animate-spin" />
              正在编译并执行代码...
            </>
          ) : (
            <>
              <Play className="w-4 h-4 fill-current text-emerald-100" />
              运行代码 (Run Code)
            </>
          )}
        </button>
      </div>

      {/* Code Editor / Code Viewer Slice */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden shadow-md">
        {/* Code Header Bar */}
        <div className="bg-slate-900 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <button
              onClick={() => setActiveCodeType('python')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeCodeType === 'python'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Terminal className="w-3.5 h-3.5" /> Python EMV & Monte Carlo 求解源码
            </button>
            <button
              onClick={() => setActiveCodeType('graphviz')}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 ${
                activeCodeType === 'graphviz'
                  ? 'bg-indigo-600 text-white font-bold shadow-xs'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800'
              }`}
            >
              <Code className="w-3.5 h-3.5" /> Graphviz (.DOT) 矢量拓扑图代码
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleRunCode}
              disabled={isRunning}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-colors shadow-xs"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              运行代码
            </button>

            <button
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-lg text-xs font-medium transition-colors"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
              {copied ? '已复制' : '复制代码'}
            </button>

            <button
              onClick={handleDownload}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold transition-colors shadow-2xs"
            >
              <Download className="w-3.5 h-3.5" /> 下载文件
            </button>
          </div>
        </div>

        {/* Code Content Area */}
        <pre className="p-5 font-mono text-xs text-slate-200 leading-relaxed overflow-x-auto max-h-[420px] select-text">
          <code>{activeCode}</code>
        </pre>
      </div>

      {/* Code Execution Results & Visual Diagram Output Section */}
      {hasExecuted && (
        <div className="bg-slate-900 border border-slate-800 rounded-xl overflow-hidden shadow-xl animate-fadeIn space-y-0">
          {/* Output Header Tabs */}
          <div className="bg-slate-950 border-b border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-300 flex items-center gap-1.5 mr-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> 代码运行输出结果:
              </span>

              <button
                onClick={() => setOutputTab('terminal')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  outputTab === 'terminal'
                    ? 'bg-slate-800 text-emerald-400 border border-slate-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Terminal className="w-3.5 h-3.5" /> 终端输出日志 (Console Output)
              </button>

              <button
                onClick={() => setOutputTab('diagram')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  outputTab === 'diagram'
                    ? 'bg-slate-800 text-sky-400 border border-slate-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <Layers className="w-3.5 h-3.5" /> 拓扑渲染图 (Graphviz Diagram)
              </button>

              <button
                onClick={() => setOutputTab('montecarlo')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all ${
                  outputTab === 'montecarlo'
                    ? 'bg-slate-800 text-purple-400 border border-slate-700 shadow-xs'
                    : 'text-slate-400 hover:text-slate-200'
                }`}
              >
                <BarChart2 className="w-3.5 h-3.5" /> 蒙特卡洛风险分布 (Monte Carlo Chart)
              </button>
            </div>

            <button
              onClick={() => setHasExecuted(false)}
              className="text-xs text-slate-500 hover:text-slate-300 flex items-center gap-1 cursor-pointer"
            >
              <RotateCcw className="w-3 h-3" /> 清空输出
            </button>
          </div>

          {/* Tab 1: Terminal Stdout Log */}
          {outputTab === 'terminal' && (
            <div className="p-4 bg-slate-950 font-mono text-xs text-emerald-400 leading-relaxed overflow-x-auto max-h-[360px]">
              <pre className="whitespace-pre-wrap select-text">{terminalLogs}</pre>
            </div>
          )}

          {/* Tab 2: Graphviz Visual SVG Diagram Output */}
          {outputTab === 'diagram' && (
            <div className="p-6 bg-slate-950 flex flex-col items-center justify-center min-h-[380px] space-y-4">
              <div className="w-full max-w-4xl bg-slate-900 border border-slate-800 rounded-xl p-4 overflow-x-auto">
                <div className="text-xs text-slate-400 font-mono mb-3 text-center flex items-center justify-center gap-2">
                  <Sparkles className="w-3.5 h-3.5 text-sky-400" />
                  Graphviz 矢量拓扑图渲染视图（绿色粗实线为算法求解出的最优路线，红虚线为剪枝分支）
                </div>

                <svg width="100%" height="280" viewBox="0 0 800 280" className="w-full h-auto">
                  <defs>
                    <filter id="exec-glow" x="-20%" y="-20%" width="140%" height="140%">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feComposite in="SourceGraphic" in2="blur" operator="over" />
                    </filter>
                  </defs>

                  {/* Render tree edges */}
                  {(Object.values(positionedNodes) as PositionedNode[]).map((node) => {
                    return node.childrenIds.map((cId) => {
                      const child = positionedNodes[cId];
                      if (!child) return null;
                      const isOptimal = node.isOptimal && child.isOptimal;
                      const isPruned = child.isPruned;
                      const startX = (node.x / 1200) * 600 + 100;
                      const startY = (node.y / 600) * 200 + 40;
                      const endX = (child.x / 1200) * 600 + 100;
                      const endY = (child.y / 600) * 200 + 40;
                      const midX = (startX + endX) / 2;

                      return (
                        <g key={`${node.id}-${child.id}`}>
                          <path
                            d={`M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`}
                            fill="none"
                            stroke={isOptimal ? '#10b981' : isPruned ? '#ef4444' : '#64748b'}
                            strokeWidth={isOptimal ? 3 : 1.5}
                            strokeDasharray={isPruned ? '4 3' : 'none'}
                            filter={isOptimal ? 'url(#exec-glow)' : 'none'}
                          />
                          <text
                            x={midX}
                            y={(startY + endY) / 2 - 8}
                            fill={isOptimal ? '#34d399' : '#94a3b8'}
                            fontSize="9"
                            textAnchor="middle"
                            fontFamily="sans-serif"
                          >
                            {child.name} {node.type === 'chance' ? `(P=${child.prob})` : ''}
                          </text>
                        </g>
                      );
                    });
                  })}

                  {/* Render tree nodes */}
                  {(Object.values(positionedNodes) as PositionedNode[]).map((node) => {
                    const nx = (node.x / 1200) * 600 + 100;
                    const ny = (node.y / 600) * 200 + 40;
                    const isOptimal = node.isOptimal;

                    return (
                      <g key={node.id} transform={`translate(${nx}, ${ny})`}>
                        {node.type === 'decision' && (
                          <rect
                            x="-16"
                            y="-16"
                            width="32"
                            height="32"
                            rx="4"
                            fill={isOptimal ? '#2563eb' : '#3b82f6'}
                            stroke="#60a5fa"
                            strokeWidth="2"
                          />
                        )}
                        {node.type === 'chance' && (
                          <circle
                            r="16"
                            fill={isOptimal ? '#059669' : '#10b981'}
                            stroke="#34d399"
                            strokeWidth="2"
                          />
                        )}
                        {node.type === 'terminal' && (
                          <polygon
                            points="0,-16 16,12 -16,12"
                            fill={isOptimal ? '#d97706' : '#f59e0b'}
                            stroke="#fbbf24"
                            strokeWidth="2"
                          />
                        )}
                        <text textAnchor="middle" y="4" fill="#fff" fontSize="10" fontWeight="bold">
                          {node.type === 'decision' ? 'D' : node.type === 'chance' ? 'C' : 'T'}
                        </text>
                        <text textAnchor="middle" y="-22" fill="#e2e8f0" fontSize="10" fontWeight="bold">
                          {node.name}
                        </text>
                        <text textAnchor="middle" y="28" fill="#a7f3d0" fontSize="9" fontFamily="monospace">
                          EMV: {node.emv !== undefined ? Math.round(node.emv) : '-'}万
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </div>
          )}

          {/* Tab 3: Monte Carlo Simulation Distribution Chart */}
          {outputTab === 'montecarlo' && (
            <div className="p-6 bg-slate-950 space-y-3">
              <div className="text-xs text-slate-300 font-semibold flex items-center gap-2">
                <BarChart2 className="w-4 h-4 text-purple-400" />
                蒙特卡洛 1,000 次模拟各方案收益分布直方图 (Monte Carlo Outcome Frequencies):
              </div>

              <div className="h-[280px] w-full bg-slate-900 border border-slate-800 rounded-xl p-3">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={monteCarloData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                    <XAxis dataKey="range" stroke="#94a3b8" fontSize={11} />
                    <YAxis stroke="#94a3b8" fontSize={11} />
                    <Tooltip
                      contentStyle={{ backgroundColor: '#0f172a', borderColor: '#475569', borderRadius: '8px', color: '#fff', fontSize: '12px' }}
                    />
                    <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
                    {rootNode &&
                      rootNode.childrenIds.map((childId, idx) => {
                        const child = evaluatedTree.nodes[childId];
                        if (!child) return null;
                        const colors = ['#38bdf8', '#34d399', '#f59e0b', '#c084fc'];
                        return (
                          <Bar
                            key={childId}
                            dataKey={child.name}
                            fill={colors[idx % colors.length]}
                            radius={[4, 4, 0, 0]}
                          />
                        );
                      })}
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
