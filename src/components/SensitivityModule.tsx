import React, { useState, useMemo } from 'react';
import { DecisionTree, DecisionTreeNode, CriticalPoint } from '../types/decisionTree';
import { computeSensitivityData, evaluateDecisionTree } from '../utils/treeEngine';
import { 
  ResponsiveContainer, 
  LineChart, 
  Line, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  Tooltip, 
  Legend, 
  ReferenceLine,
  BarChart,
  Bar,
  Cell
} from 'recharts';
import { TrendingUp, AlertCircle, CheckCircle2, Sliders, Zap, BarChart2, RefreshCw, Layers, Sparkles, PieChart, Activity, Target, ArrowRight } from 'lucide-react';

interface SensitivityModuleProps {
  tree: DecisionTree;
  setTree: React.Dispatch<React.SetStateAction<DecisionTree>>;
}

export const SensitivityModule: React.FC<SensitivityModuleProps> = ({ tree, setTree }) => {
  // Find all chance nodes in the tree
  const chanceNodes = (Object.values(tree.nodes) as DecisionTreeNode[]).filter(
    (n) => n.type === 'chance' && n.childrenIds.length > 0
  );

  const defaultChanceNodeId = chanceNodes[0]?.id || '';
  const [selectedChanceNodeId, setSelectedChanceNodeId] = useState<string>(defaultChanceNodeId);

  const selectedChanceNode = tree.nodes[selectedChanceNodeId];
  const targetBranchId = selectedChanceNode?.childrenIds[0] || '';
  const [selectedBranchId, setSelectedBranchId] = useState<string>(targetBranchId);

  // Dynamic slider probability
  const currentBranchNode = tree.nodes[selectedBranchId];
  const [sliderProb, setSliderProb] = useState<number>(currentBranchNode?.prob || 0.7);

  // Monte Carlo Simulation States
  const [simSamples, setSimSamples] = useState<number>(1000);
  const [simStdDev, setSimStdDev] = useState<number>(0.10); // 10% volatility
  const [distType, setDistType] = useState<'normal' | 'uniform' | 'triangular'>('normal');
  const [simSeed, setSimSeed] = useState<number>(1); // trigger re-simulation
  const [isSimulating, setIsSimulating] = useState<boolean>(false);

  // Compute Sensitivity Data & Critical Threshold Intersections
  const { data, criticalPoints, alternativeNames } = computeSensitivityData(
    tree,
    selectedChanceNodeId,
    selectedBranchId
  );

  // Break-even Detection Engine
  const breakevenDetection = useMemo(() => {
    if (!alternativeNames || alternativeNames.length === 0 || data.length === 0) {
      return {
        currentBest: '',
        currentBestEmv: 0,
        runnerUp: '',
        runnerUpEmv: 0,
        diff: 0,
        initialBest: '',
        nearestCp: null as CriticalPoint | null,
        isNearBreakeven: false,
        isFlipped: false,
      };
    }

    // Interpolate EMV of each alternative at sliderProb
    const evalMap: Record<string, number> = {};
    const stepCount = data.length;
    const approxIdx = Math.min(
      stepCount - 2,
      Math.max(0, Math.floor(sliderProb * (stepCount - 1)))
    );
    const p1 = data[approxIdx].prob;
    const p2 = data[approxIdx + 1]?.prob || p1 + 0.02;
    const weight = p2 > p1 ? (sliderProb - p1) / (p2 - p1) : 0;

    alternativeNames.forEach((name) => {
      const v1 = (data[approxIdx] as any)[name] ?? 0;
      const v2 = (data[approxIdx + 1] as any)?.[name] ?? v1;
      evalMap[name] = v1 + weight * (v2 - v1);
    });

    // Sort alternatives by EMV descending
    const sortedAlts = [...alternativeNames].sort(
      (a, b) => (evalMap[b] || 0) - (evalMap[a] || 0)
    );
    const currentBest = sortedAlts[0] || '';
    const runnerUp = sortedAlts[1] || '';
    const currentBestEmv = evalMap[currentBest] || 0;
    const runnerUpEmv = evalMap[runnerUp] || 0;
    const diff = currentBestEmv - runnerUpEmv;

    // Find initial best strategy at baseline tree branch prob
    const initialProb = tree.nodes[selectedBranchId]?.prob ?? 0.5;
    const initIdx = Math.min(
      stepCount - 1,
      Math.max(0, Math.round(initialProb * (stepCount - 1)))
    );
    let maxInitVal = -Infinity;
    let initialBest = '';
    alternativeNames.forEach((name) => {
      const val = (data[initIdx] as any)?.[name] ?? 0;
      if (val > maxInitVal) {
        maxInitVal = val;
        initialBest = name;
      }
    });

    // Find nearest critical point
    let nearestCp: CriticalPoint | null = null;
    let minDist = Infinity;
    criticalPoints.forEach((cp) => {
      const dist = Math.abs(sliderProb - cp.prob);
      if (dist < minDist) {
        minDist = dist;
        nearestCp = cp;
      }
    });

    const isNearBreakeven = nearestCp ? minDist <= 0.04 : false;
    const isFlipped = initialBest ? currentBest !== initialBest : false;

    return {
      currentBest,
      currentBestEmv,
      runnerUp,
      runnerUpEmv,
      diff,
      initialBest,
      nearestCp: nearestCp as CriticalPoint | null,
      isNearBreakeven,
      isFlipped,
    };
  }, [data, alternativeNames, sliderProb, criticalPoints, tree, selectedBranchId]);

  // Apply slider value to tree
  const handleApplyProbability = () => {
    if (!selectedChanceNodeId || !selectedBranchId) return;

    const newTree: DecisionTree = JSON.parse(JSON.stringify(tree));
    const chanceNode = newTree.nodes[selectedChanceNodeId];
    if (!chanceNode) return;

    const branch = newTree.nodes[selectedBranchId];
    if (branch) branch.prob = sliderProb;

    // Distribute remaining among siblings
    const siblings = chanceNode.childrenIds.filter((id) => id !== selectedBranchId);
    const rem = 1 - sliderProb;
    if (siblings.length > 0) {
      siblings.forEach((sibId) => {
        if (newTree.nodes[sibId]) {
          newTree.nodes[sibId].prob = Math.round((rem / siblings.length) * 1000) / 1000;
        }
      });
    }

    setTree(newTree);
  };

  const lineColors = ['#10b981', '#3b82f6', '#f59e0b', '#ec4899', '#8b5cf6'];

  // Monte Carlo Sampling helper functions
  const sampleRandomProb = (mean: number, stdDev: number, type: 'normal' | 'uniform' | 'triangular') => {
    if (type === 'uniform') {
      const width = stdDev * Math.sqrt(3);
      const min = Math.max(0.001, mean - width);
      const max = Math.min(0.999, mean + width);
      return min + Math.random() * (max - min);
    } else if (type === 'triangular') {
      const w = Math.min(mean, 1 - mean, stdDev * 2);
      const a = Math.max(0.001, mean - w);
      const b = Math.min(0.999, mean + w);
      const c = mean;
      const u = Math.random();
      const fc = (c - a) / (b - a || 1);
      if (u < fc) {
        return a + Math.sqrt(u * (b - a) * (c - a));
      } else {
        return b - Math.sqrt((1 - u) * (b - a) * (b - c));
      }
    } else {
      // Normal / Box-Muller
      let u1 = Math.random();
      let u2 = Math.random();
      while (u1 === 0) u1 = Math.random();
      const z0 = Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2);
      const val = mean + z0 * stdDev;
      return Math.min(0.999, Math.max(0.001, val));
    }
  };

  // Monte Carlo Simulation computation
  const monteCarloSimulationResults = useMemo(() => {
    if (!selectedChanceNodeId || !selectedBranchId) {
      return { histogramBins: [], winRates: [], totalSamples: simSamples };
    }

    const rootNode = tree.nodes[tree.rootId];
    if (!rootNode) return { histogramBins: [], winRates: [], totalSamples: simSamples };

    // Bins setup (10 equal probability ranges from 0% to 100%)
    const binCount = 10;
    const bins = Array.from({ length: binCount }, (_, i) => {
      const minP = i / binCount;
      const maxP = (i + 1) / binCount;
      const label = `${Math.round(minP * 100)}%-${Math.round(maxP * 100)}%`;
      const binObj: any = { rangeLabel: label, binMin: minP, binMax: maxP, total: 0 };
      alternativeNames.forEach((altName) => {
        binObj[altName] = 0;
      });
      return binObj;
    });

    const winCounts: Record<string, number> = {};
    alternativeNames.forEach((name) => {
      winCounts[name] = 0;
    });

    const meanP = sliderProb;

    // Run N samples
    for (let s = 0; s < simSamples; s++) {
      const sampledP = sampleRandomProb(meanP, simStdDev, distType);

      // Clone tree and apply sampledP
      const simTree: DecisionTree = JSON.parse(JSON.stringify(tree));
      const chanceNode = simTree.nodes[selectedChanceNodeId];
      if (chanceNode) {
        const branch = simTree.nodes[selectedBranchId];
        if (branch) branch.prob = sampledP;

        const siblings = chanceNode.childrenIds.filter((id) => id !== selectedBranchId);
        const rem = 1 - sampledP;
        if (siblings.length > 0) {
          siblings.forEach((sibId) => {
            if (simTree.nodes[sibId]) {
              simTree.nodes[sibId].prob = rem / siblings.length;
            }
          });
        }
      }

      // Evaluate tree
      const evaluated = evaluateDecisionTree(simTree);
      const evalRoot = evaluated.nodes[evaluated.rootId];

      if (evalRoot) {
        // Find winning top-level child
        let bestChildName = '';
        evalRoot.childrenIds.forEach((childId) => {
          const child = evaluated.nodes[childId];
          if (child && child.isOptimal) {
            bestChildName = child.name;
          }
        });

        // Fallback to highest net EMV
        if (!bestChildName) {
          let maxVal = -Infinity;
          evalRoot.childrenIds.forEach((childId) => {
            const child = evaluated.nodes[childId];
            if (child && (child.emv || 0) > maxVal) {
              maxVal = child.emv || 0;
              bestChildName = child.name;
            }
          });
        }

        if (bestChildName && winCounts[bestChildName] !== undefined) {
          winCounts[bestChildName]++;

          // Find bin
          const binIndex = Math.min(binCount - 1, Math.floor(sampledP * binCount));
          if (bins[binIndex]) {
            bins[binIndex].total++;
            bins[binIndex][bestChildName] = (bins[binIndex][bestChildName] || 0) + 1;
          }
        }
      }
    }

    // Win rate summaries
    const winRates = alternativeNames.map((name, idx) => {
      const count = winCounts[name] || 0;
      const rate = (count / simSamples) * 100;
      return {
        name,
        count,
        rate: Math.round(rate * 10) / 10,
        color: lineColors[idx % lineColors.length],
      };
    });

    return {
      histogramBins: bins,
      winRates,
      totalSamples: simSamples,
    };
  }, [tree, selectedChanceNodeId, selectedBranchId, sliderProb, simSamples, simStdDev, distType, simSeed, alternativeNames]);

  const handleTriggerReSimulate = () => {
    setIsSimulating(true);
    setSimSeed((s) => s + 1);
    setTimeout(() => setIsSimulating(false), 300);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Slice */}
      <div className="bg-indigo-900 border border-indigo-800 text-slate-100 rounded-xl p-6 shadow-sm">
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-2">
          <TrendingUp className="w-3.5 h-3.5" /> 敏感性分析与决策临界点 (Break-even Thresholds)
        </span>
        <h2 className="text-xl font-bold text-white">
          概率波动与决策临界点 (Critical Point P*) 动态分析
        </h2>
        <p className="text-xs text-indigo-200/80 mt-1">
          管理决策对环境概率敏感度极高。通过调节核心假设概率，精准追踪不同方案期望收益线图交点（临界点）。
        </p>
      </div>

      {/* Control Selector Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">选择分析的机会节点 (Chance Node)</label>
            <select
              value={selectedChanceNodeId}
              onChange={(e) => {
                setSelectedChanceNodeId(e.target.value);
                const firstChild = tree.nodes[e.target.value]?.childrenIds[0] || '';
                setSelectedBranchId(firstChild);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {chanceNodes.map((cn) => (
                <option key={cn.id} value={cn.id}>
                  {cn.name} (ID: {cn.id})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">关键状态分支 (Branch Probability)</label>
            <select
              value={selectedBranchId}
              onChange={(e) => {
                setSelectedBranchId(e.target.value);
                setSliderProb(tree.nodes[e.target.value]?.prob || 0.5);
              }}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-none"
            >
              {selectedChanceNode?.childrenIds.map((cId) => (
                <option key={cId} value={cId}>
                  {tree.nodes[cId]?.name} (当前 P = {tree.nodes[cId]?.prob})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="font-semibold text-slate-700">
                滑块测试概率 P: <span className="font-mono font-bold text-indigo-700">{(sliderProb * 100).toFixed(0)}%</span>
              </label>
              {breakevenDetection.isFlipped && (
                <span className="text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded animate-pulse">
                  ⚡ 最优已翻转
                </span>
              )}
            </div>
            <div className="flex items-center gap-2">
              <input
                type="range"
                min="0"
                max="1"
                step="0.02"
                value={sliderProb}
                onChange={(e) => setSliderProb(parseFloat(e.target.value))}
                className="w-full h-2 accent-indigo-600 bg-slate-100 rounded cursor-pointer"
              />
              <button
                onClick={handleApplyProbability}
                className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-2xs transition-colors whitespace-nowrap cursor-pointer"
              >
                应用至决策树
              </button>
            </div>
          </div>
        </div>

        {/* Live Optimal Indicator & Break-Even Alert Bubble */}
        <div className="pt-3 border-t border-slate-100 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="font-semibold text-slate-700 flex items-center gap-1.5 flex-wrap">
              <Target className="w-4 h-4 text-emerald-600 shrink-0" />
              当前 P = <span className="font-mono font-bold text-slate-900">{(sliderProb * 100).toFixed(0)}%</span> 下最优决策:
              <span className="font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200/80">
                【{breakevenDetection.currentBest}】
              </span>
              <span className="font-mono text-emerald-700 font-bold">
                (EMV: +{breakevenDetection.currentBestEmv.toFixed(1)} 万元)
              </span>
            </span>

            {breakevenDetection.nearestCp && (
              <button
                onClick={() => setSliderProb(breakevenDetection.nearestCp!.prob)}
                className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700 bg-amber-50 hover:bg-amber-100 border border-amber-300 rounded-lg px-2.5 py-1 transition-all cursor-pointer shadow-2xs active:scale-95"
                title="精确定位滑块至最近临界点 P*"
              >
                <Zap className="w-3 h-3 text-amber-600 fill-amber-400" />
                吸附至临界点 P* = {(breakevenDetection.nearestCp.prob * 100).toFixed(1)}%
              </button>
            )}
          </div>

          {/* Break-Even Point Crossover Alert Bubble (Pops up when flipped or near breakeven) */}
          {(breakevenDetection.isFlipped || breakevenDetection.isNearBreakeven) && (
            <div className={`rounded-xl p-4 border shadow-md transition-all animate-fadeIn space-y-2 relative overflow-hidden ${
              breakevenDetection.isFlipped 
                ? 'bg-gradient-to-r from-amber-900 via-slate-900 to-indigo-950 text-white border-amber-400/80 ring-2 ring-amber-400/30' 
                : 'bg-gradient-to-r from-indigo-900 via-slate-900 to-slate-900 text-white border-indigo-500/80'
            }`}>
              <div className="flex items-center justify-between gap-2 border-b border-white/10 pb-2">
                <span className="inline-flex items-center gap-2 font-bold text-xs">
                  <span className="p-1 rounded-full bg-amber-500/20 text-amber-300 animate-pulse">
                    <Zap className="w-4 h-4 fill-amber-400 text-amber-300" />
                  </span>
                  {breakevenDetection.isFlipped 
                    ? '⚡ 已跨越盈亏平衡点 — 最优决策方案发生翻转！(Decision Point Flipped)' 
                    : '🎯 临界状态警示 — 正处于盈亏平衡点附近 (Near Break-even Point)'}
                </span>

                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-200 border border-amber-400/30">
                  当前 P = {(sliderProb * 100).toFixed(0)}%
                </span>
              </div>

              <div className="text-xs leading-relaxed text-slate-200 space-y-1">
                {breakevenDetection.isFlipped ? (
                  <p>
                    拖动概率滑块突破了盈亏平衡交点！主导决策已由初始的 <strong className="text-amber-300">【{breakevenDetection.initialBest}】</strong> 翻转切换为 <strong className="text-emerald-300">【{breakevenDetection.currentBest}】</strong>！当前方案相对优势净增加 <span className="font-mono text-emerald-300 font-bold">+{breakevenDetection.diff.toFixed(2)} 万元</span>。
                  </p>
                ) : (
                  <p>
                    滑块位置逼近盈亏平衡临界点 P* = <span className="font-mono font-bold text-amber-300">{(breakevenDetection.nearestCp?.prob! * 100).toFixed(1)}%</span>。在该概率下，【{breakevenDetection.nearestCp?.alternativeA}】与【{breakevenDetection.nearestCp?.alternativeB}】的期望收益完全相等 ({breakevenDetection.nearestCp?.value} 万元)，任何概率微调均将引发战略翻转！
                  </p>
                )}
              </div>

              <div className="pt-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-300 border-t border-white/5">
                <span className="flex items-center gap-1 text-slate-400">
                  <Sparkles className="w-3.5 h-3.5 text-amber-400" /> 提示：点击右侧按钮可直接将此测试概率套用至全局决策树
                </span>
                <button
                  onClick={handleApplyProbability}
                  className="px-3.5 py-1 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-lg text-xs shadow-2xs transition-all active:scale-95 cursor-pointer"
                >
                  确认同步新概率至决策树
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Critical Intersection Points Highlight Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {criticalPoints.map((cp, idx) => (
          <div
            key={idx}
            className="bg-emerald-50/80 border border-emerald-200/90 rounded-2xl p-4 space-y-2 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
          >
            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs font-bold text-emerald-900">
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4 text-emerald-600" /> 决策临界点 (Break-even Threshold)
                </span>
                <span className="font-mono text-sm px-2.5 py-0.5 rounded-lg bg-emerald-100 text-emerald-800 font-bold border border-emerald-200">
                  P* = {(cp.prob * 100).toFixed(1)}%
                </span>
              </div>

              <p className="text-xs text-emerald-800 leading-relaxed font-medium bg-white/60 p-2.5 rounded-xl border border-emerald-100">
                {cp.description}
              </p>

              <div className="text-[11px] text-emerald-700">
                当 P &gt; {(cp.prob * 100).toFixed(1)}% 时，【{cp.alternativeA}】成为绝对主导最优选择；反之选【{cp.alternativeB}】。
              </div>
            </div>

            <div className="pt-2 border-t border-emerald-100/80 flex justify-end">
              <button
                onClick={() => setSliderProb(cp.prob)}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-bold transition-all active:scale-95 cursor-pointer shadow-2xs"
              >
                <Zap className="w-3 h-3 fill-amber-300 text-amber-300" />
                定位滑块至该临界点 P* = {(cp.prob * 100).toFixed(1)}%
              </button>
            </div>
          </div>
        ))}

        {criticalPoints.length === 0 && (
          <div className="col-span-2 bg-slate-50 border border-slate-200 rounded-xl p-4 text-xs text-slate-500 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-slate-400" />
            在概率 P ∈ [0, 1] 区间内，某一方案始终占据绝对优势，未发生交点翻转。
          </div>
        )}
      </div>

      {/* Recharts Sensitivity Line Chart */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <h3 className="font-bold text-slate-800 text-sm flex items-center justify-between">
          <span>方案 EMV 随概率 P 变化的流动敏感性折线图</span>
          <span className="text-xs text-slate-400 font-normal">X轴: 概率 P | Y轴: 期望收益 EMV (万元)</span>
        </h3>

        <div className="h-80 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data} margin={{ top: 10, right: 30, left: 10, bottom: 20 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis
                dataKey="prob"
                tickFormatter={(v) => `${Math.round(v * 100)}%`}
                stroke="#64748b"
                fontSize={11}
              />
              <YAxis stroke="#64748b" fontSize={11} />
              <Tooltip
                formatter={(val: any) => [`${val} 万元`, 'EMV']}
                labelFormatter={(lbl: any) => `状态概率 P = ${Math.round(lbl * 100)}%`}
                contentStyle={{ backgroundColor: '#0f172a', borderColor: '#334155', color: '#fff', borderRadius: '8px', fontSize: '12px' }}
              />
              <Legend verticalAlign="top" height={36} wrapperStyle={{ fontSize: '12px' }} />

              {/* Render Critical Vertical Threshold Reference Lines */}
              {criticalPoints.map((cp, idx) => (
                <ReferenceLine
                  key={idx}
                  x={cp.prob}
                  stroke="#ef4444"
                  strokeDasharray="4 4"
                  label={{
                    value: `临界点 P*=${(cp.prob * 100).toFixed(1)}%`,
                    fill: '#dc2626',
                    fontSize: 11,
                    position: 'top',
                  }}
                />
              ))}

              {/* Render Line for Each Top-Level Decision Alternative */}
              {alternativeNames.map((name, index) => (
                <Line
                  key={name}
                  type="monotone"
                  dataKey={name}
                  stroke={lineColors[index % lineColors.length]}
                  strokeWidth={2.5}
                  dot={false}
                  activeDot={{ r: 6 }}
                />
              ))}
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* NEW: Interactive Monte Carlo Selection Probability Histogram Module */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm space-y-5 animate-fadeIn">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div>
            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-200 mb-1">
              <BarChart2 className="w-3.5 h-3.5" /> 蒙特卡洛随机采样直方图 (Monte Carlo Simulation Histogram)
            </span>
            <h3 className="font-bold text-slate-900 text-base">
              关键变量波动下 — 决策路径选择概率分布直方图
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              对关键概率设置随机波动分布（例如正态分布 Normal Distribution N(μ, σ²)），模拟多次采样下不同决策路径被选择为最优方案的频率与区间占比。
            </p>
          </div>

          <button
            onClick={handleTriggerReSimulate}
            disabled={isSimulating}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl text-xs shadow-sm transition-all active:scale-95 shrink-0 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSimulating ? 'animate-spin' : ''}`} />
            重新生成模拟 ({simSamples}次)
          </button>
        </div>

        {/* Monte Carlo Interactive Parameter Controls */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-xl p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          {/* Sample Size Control */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">模拟采样次数 N:</label>
            <div className="flex gap-1.5">
              {[500, 1000, 2000, 5000].map((n) => (
                <button
                  key={n}
                  onClick={() => setSimSamples(n)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                    simSamples === n
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-2xs'
                      : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {n}
                </button>
              ))}
            </div>
          </div>

          {/* Standard Deviation / Volatility Control */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">
              概率波动标准差 $\sigma$: {(simStdDev * 100).toFixed(0)}%
            </label>
            <input
              type="range"
              min="0.02"
              max="0.25"
              step="0.01"
              value={simStdDev}
              onChange={(e) => setSimStdDev(parseFloat(e.target.value))}
              className="w-full h-2 accent-purple-600 bg-slate-200 rounded cursor-pointer mt-2"
            />
          </div>

          {/* Probability Distribution Function Type */}
          <div>
            <label className="block font-semibold text-slate-700 mb-1">概率采样分布类型:</label>
            <select
              value={distType}
              onChange={(e) => setDistType(e.target.value as any)}
              className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs focus:ring-2 focus:ring-indigo-500 focus:outline-none font-medium"
            >
              <option value="normal">正态分布 (Truncated Normal)</option>
              <option value="uniform">均匀分布 (Uniform Range)</option>
              <option value="triangular">三角分布 (Triangular Peak)</option>
            </select>
          </div>
        </div>

        {/* Win Rate KPI Badges */}
        <div className="space-y-2">
          <div className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
            <PieChart className="w-4 h-4 text-indigo-600" />
            各决策方案在 {simSamples} 次随机抽样中的获胜占比 (Optimal Selection Frequency):
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
            {monteCarloSimulationResults.winRates.map((wr) => (
              <div
                key={wr.name}
                className="bg-white border border-slate-200 rounded-xl p-3 shadow-2xs space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-slate-800 flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: wr.color }} />
                    {wr.name}
                  </span>
                  <span className="font-mono font-bold text-indigo-700 text-sm">
                    {wr.rate}%
                  </span>
                </div>

                {/* Progress bar */}
                <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{ width: `${wr.rate}%`, backgroundColor: wr.color }}
                  />
                </div>

                <div className="text-[10px] text-slate-400 flex justify-between">
                  <span>采样胜出: {wr.count} 次</span>
                  <span>{wr.rate >= 60 ? '★ 高置信度胜出' : wr.rate >= 30 ? '中度博弈方案' : '低概率优势'}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Interactive Stacked Histogram BarChart */}
        <div className="bg-slate-900 border border-slate-800 rounded-xl p-5 shadow-inner space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-300">
            <span className="font-bold flex items-center gap-1.5">
              <Activity className="w-4 h-4 text-emerald-400" />
              概率区间 P 分布与各方案获胜频次堆叠直方图 (Histogram Stacked View)
            </span>
            <span className="text-slate-400 font-mono">横轴: 概率区间 | 纵轴: 模拟采样次数</span>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={monteCarloSimulationResults.histogramBins}
                margin={{ top: 10, right: 20, left: 0, bottom: 10 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
                <XAxis dataKey="rangeLabel" stroke="#94a3b8" fontSize={11} />
                <YAxis stroke="#94a3b8" fontSize={11} />
                <Tooltip
                  content={({ active, payload, label }) => {
                    if (active && payload && payload.length) {
                      const totalInBin = payload.reduce((sum, entry: any) => sum + (entry.value || 0), 0);
                      return (
                        <div className="bg-slate-950 border border-slate-700 p-3 rounded-xl shadow-xl text-xs space-y-1.5 text-white">
                          <div className="font-bold border-b border-slate-800 pb-1 text-emerald-400">
                            概率区间 P: {label}
                          </div>
                          <div className="text-[11px] text-slate-400">在该概率区间落入的样本总数: {totalInBin} 次</div>
                          <div className="space-y-1 pt-1">
                            {payload.map((entry: any) => (
                              <div key={entry.name} className="flex justify-between gap-4 font-mono">
                                <span className="flex items-center gap-1.5" style={{ color: entry.color }}>
                                  <span className="w-2 h-2 rounded-full" style={{ backgroundColor: entry.color }} />
                                  {entry.name}:
                                </span>
                                <span className="font-bold text-white">
                                  {entry.value} 次 ({totalInBin > 0 ? ((entry.value / totalInBin) * 100).toFixed(1) : 0}%)
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }}
                />
                <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

                {alternativeNames.map((altName, idx) => (
                  <Bar
                    key={altName}
                    dataKey={altName}
                    stackId="a"
                    fill={lineColors[idx % lineColors.length]}
                    radius={idx === alternativeNames.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]}
                  />
                ))}
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
};

