import React, { useState, useMemo } from 'react';
import { DecisionTree, DecisionTreeNode } from '../types/decisionTree';
import { 
  Layers, 
  GitMerge, 
  Target, 
  Sliders, 
  Info, 
  CheckCircle2, 
  ArrowRight, 
  Calculator, 
  Sparkles, 
  TrendingUp, 
  ShieldCheck, 
  Award, 
  Leaf, 
  DollarSign, 
  HelpCircle,
  RotateCcw,
  Check,
  AlertCircle
} from 'lucide-react';
import { 
  Radar, 
  RadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  Legend, 
  Cell 
} from 'recharts';

interface MultiCriteriaModuleProps {
  tree: DecisionTree;
  setTree?: (newTree: DecisionTree) => void;
}

export const MultiCriteriaModule: React.FC<MultiCriteriaModuleProps> = ({ tree, setTree }) => {
  const [activeSubTab, setActiveSubTab] = useState<'bayesian' | 'mcda'>('bayesian');

  // ==========================================
  // SECTION 1: BAYESIAN UPDATING STATE
  // ==========================================
  // Prior Probabilities P(S1) and P(S2)
  const [priorP1, setPriorP1] = useState<number>(0.60); // P(S1: 畅销/高需求)
  const priorP2 = useMemo(() => Number((1 - priorP1).toFixed(4)), [priorP1]);

  // Likelihood Reliability Matrix: P(I_k | S_j)
  // I1: Market test indicates "High Demand / Favorable"
  // I2: Market test indicates "Low Demand / Unfavorable"
  const [pI1GivenS1, setPI1GivenS1] = useState<number>(0.85); // Sensitivity P(I1|S1)
  const pI2GivenS1 = useMemo(() => Number((1 - pI1GivenS1).toFixed(4)), [pI1GivenS1]);

  const [pI1GivenS2, setPI1GivenS2] = useState<number>(0.20); // False Positive P(I1|S2)
  const pI2GivenS2 = useMemo(() => Number((1 - pI1GivenS2).toFixed(4)), [pI1GivenS2]);

  // Payoff Structure for EVPI / EVII calculation
  const [payoffD1S1, setPayoffD1S1] = useState<number>(100); // Large plant in High Demand
  const [payoffD1S2, setPayoffD1S2] = useState<number>(-20); // Large plant in Low Demand
  const [payoffD2S1, setPayoffD2S1] = useState<number>(40);  // Small plant in High Demand
  const [payoffD2S2, setPayoffD2S2] = useState<number>(10);  // Small plant in Low Demand
  const [surveyCost, setSurveyCost] = useState<number>(3.0); // Cost of Market Research / Test

  // Bayesian Calculations
  const bayesCalc = useMemo(() => {
    // 1. Marginal Probabilities P(I1) and P(I2)
    const pI1 = priorP1 * pI1GivenS1 + priorP2 * pI1GivenS2;
    const pI2 = priorP1 * pI2GivenS1 + priorP2 * pI2GivenS2;

    // 2. Posterior Probabilities P(S_j | I_k)
    // Given I1 (Favorable Report):
    const pS1GivenI1 = pI1 > 0 ? (priorP1 * pI1GivenS1) / pI1 : 0;
    const pS2GivenI1 = pI1 > 0 ? (priorP2 * pI1GivenS2) / pI1 : 0;

    // Given I2 (Unfavorable Report):
    const pS1GivenI2 = pI2 > 0 ? (priorP1 * pI2GivenS1) / pI2 : 0;
    const pS2GivenI2 = pI2 > 0 ? (priorP2 * pI2GivenS2) / pI2 : 0;

    // 3. EMV Without Info (Prior EMV)
    const emvD1Prior = priorP1 * payoffD1S1 + priorP2 * payoffD1S2;
    const emvD2Prior = priorP1 * payoffD2S1 + priorP2 * payoffD2S2;
    const emvPriorOptimal = Math.max(emvD1Prior, emvD2Prior);
    const priorOptimalChoice = emvD1Prior >= emvD2Prior ? '大建厂方案' : '小建厂方案';

    // 4. EVPI (Expected Value of Perfect Information)
    // EPPI = P(S1)*max(payoffs|S1) + P(S2)*max(payoffs|S2)
    const eppi = priorP1 * Math.max(payoffD1S1, payoffD2S1) + priorP2 * Math.max(payoffD1S2, payoffD2S2);
    const evpi = eppi - emvPriorOptimal;

    // 5. EVII (Expected Value of Imperfect Information)
    // Decision under I1:
    const emvD1GivenI1 = pS1GivenI1 * payoffD1S1 + pS2GivenI1 * payoffD1S2;
    const emvD2GivenI1 = pS1GivenI1 * payoffD2S1 + pS2GivenI1 * payoffD2S2;
    const optValueI1 = Math.max(emvD1GivenI1, emvD2GivenI1);
    const optChoiceI1 = emvD1GivenI1 >= emvD2GivenI1 ? '大建厂方案' : '小建厂方案';

    // Decision under I2:
    const emvD1GivenI2 = pS1GivenI2 * payoffD1S1 + pS2GivenI2 * payoffD1S2;
    const emvD2GivenI2 = pS1GivenI2 * payoffD2S1 + pS2GivenI2 * payoffD2S2;
    const optValueI2 = Math.max(emvD1GivenI2, emvD2GivenI2);
    const optChoiceI2 = emvD1GivenI2 >= emvD2GivenI2 ? '大建厂方案' : '小建厂方案';

    // EPII = P(I1)*optValueI1 + P(I2)*optValueI2
    const epii = pI1 * optValueI1 + pI2 * optValueI2;
    const evii = epii - emvPriorOptimal;
    const envi = evii - surveyCost; // Net Value of Information

    return {
      pI1,
      pI2,
      pS1GivenI1,
      pS2GivenI1,
      pS1GivenI2,
      pS2GivenI2,
      emvD1Prior,
      emvD2Prior,
      emvPriorOptimal,
      priorOptimalChoice,
      eppi,
      evpi,
      epii,
      evii,
      envi,
      optChoiceI1,
      optChoiceI2,
      optValueI1,
      optValueI2
    };
  }, [priorP1, priorP2, pI1GivenS1, pI2GivenS1, pI1GivenS2, pI2GivenS2, payoffD1S1, payoffD1S2, payoffD2S1, payoffD2S2, surveyCost]);

  // Sync Bayesian Posterior to Sandbox
  const [syncApplied, setSyncApplied] = useState(false);
  const handleApplyToSandbox = () => {
    if (!setTree || !tree) return;
    const updatedNodes = { ...tree.nodes };
    let updatedCount = 0;

    // Find chance nodes and update their children probabilities with posterior under favorable report
    Object.values(updatedNodes).forEach((node: DecisionTreeNode) => {
      if (node.type === 'chance' && node.childrenIds && node.childrenIds.length >= 2) {
        const c1 = updatedNodes[node.childrenIds[0]];
        const c2 = updatedNodes[node.childrenIds[1]];
        if (c1 && c2) {
          c1.prob = Number(bayesCalc.pS1GivenI1.toFixed(3));
          c2.prob = Number((1 - bayesCalc.pS1GivenI1).toFixed(3));
          updatedCount++;
        }
      }
    });

    setTree({ ...tree, nodes: updatedNodes });
    setSyncApplied(true);
    setTimeout(() => setSyncApplied(false), 3000);
  };

  // ==========================================
  // SECTION 2: MULTI-CRITERIA DECISION (MCDA) STATE
  // ==========================================
  // 4 Criteria Weights (0 - 100)
  const [wFinancial, setWFinancial] = useState<number>(40);
  const [wBrand, setWBrand] = useState<number>(20);
  const [wEsg, setWEsg] = useState<number>(20);
  const [wCompliance, setWCompliance] = useState<number>(20);

  // Normalized Weights sum to 1.0
  const normalizedWeights = useMemo(() => {
    const total = wFinancial + wBrand + wEsg + wCompliance;
    if (total === 0) return { f: 0.25, b: 0.25, e: 0.25, c: 0.25 };
    return {
      f: wFinancial / total,
      b: wBrand / total,
      e: wEsg / total,
      c: wCompliance / total,
    };
  }, [wFinancial, wBrand, wEsg, wCompliance]);

  // Alternatives & Rating Scores Matrix (0 - 100 points)
  const [alternatives, setAlternatives] = useState([
    { id: 'alt1', name: '大建厂方案 (Aggressive Expansion)', fScore: 90, bScore: 85, eScore: 40, cScore: 60 },
    { id: 'alt2', name: '小建厂方案 (Moderate Build)', fScore: 70, bScore: 75, eScore: 75, cScore: 85 },
    { id: 'alt3', name: '外包生产 (Outsourcing & OEM)', fScore: 50, bScore: 60, eScore: 90, cScore: 95 },
  ]);

  // Compute Composite Utility Scores
  const mcdaResults = useMemo(() => {
    return alternatives.map((alt) => {
      const score = (
        alt.fScore * normalizedWeights.f +
        alt.bScore * normalizedWeights.b +
        alt.eScore * normalizedWeights.e +
        alt.cScore * normalizedWeights.c
      );
      return {
        ...alt,
        compositeScore: Number(score.toFixed(1)),
      };
    }).sort((a, b) => b.compositeScore - a.compositeScore);
  }, [alternatives, normalizedWeights]);

  // Radar Chart Data Preparation
  const radarData = useMemo(() => {
    return [
      {
        criterion: '财务 EMV 收益',
        fullMark: 100,
        [alternatives[0]?.name || '方案1']: alternatives[0]?.fScore || 0,
        [alternatives[1]?.name || '方案2']: alternatives[1]?.fScore || 0,
        [alternatives[2]?.name || '方案3']: alternatives[2]?.fScore || 0,
      },
      {
        criterion: '品牌声誉',
        fullMark: 100,
        [alternatives[0]?.name || '方案1']: alternatives[0]?.bScore || 0,
        [alternatives[1]?.name || '方案2']: alternatives[1]?.bScore || 0,
        [alternatives[2]?.name || '方案3']: alternatives[2]?.bScore || 0,
      },
      {
        criterion: 'ESG 环保合规',
        fullMark: 100,
        [alternatives[0]?.name || '方案1']: alternatives[0]?.eScore || 0,
        [alternatives[1]?.name || '方案2']: alternatives[1]?.eScore || 0,
        [alternatives[2]?.name || '方案3']: alternatives[2]?.eScore || 0,
      },
      {
        criterion: '合规风控得分',
        fullMark: 100,
        [alternatives[0]?.name || '方案1']: alternatives[0]?.cScore || 0,
        [alternatives[1]?.name || '方案2']: alternatives[1]?.cScore || 0,
        [alternatives[2]?.name || '方案3']: alternatives[2]?.cScore || 0,
      },
    ];
  }, [alternatives]);

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Top Banner */}
      <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <Layers className="w-3.5 h-3.5 text-indigo-300" /> 切片 9 • 多目标与贝叶斯决策引擎
            </span>
            <h2 className="text-xl font-bold text-white pt-1">
              贝叶斯网络后验概率修正 & MCDA 多目标层次决策分析
            </h2>
            <p className="text-xs text-indigo-200/80">
              结合试销与市场调研情报通过贝叶斯公式迭代先验概率，动态联动计算不完全情报价值 (EVII)；同时突破单一货币 (EMV) 视界，整合品牌声誉、ESG 环保与合规风控等多维度加权效用评级。
            </p>
          </div>

          {/* Sub Tab Buttons */}
          <div className="flex items-center gap-1.5 bg-slate-950 p-1.5 rounded-xl border border-slate-800 shrink-0">
            <button
              onClick={() => setActiveSubTab('bayesian')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'bayesian'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <GitMerge className="w-3.5 h-3.5" />
              <span>贝叶斯概率修正 & EVII</span>
            </button>

            <button
              onClick={() => setActiveSubTab('mcda')}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                activeSubTab === 'mcda'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-900'
              }`}
            >
              <Target className="w-3.5 h-3.5" />
              <span>多目标 MCDA/AHP 评级</span>
            </button>
          </div>
        </div>
      </div>

      {/* SUB-TAB 1: BAYESIAN UPDATING & EVII ENGINE */}
      {activeSubTab === 'bayesian' && (
        <div className="space-y-6">
          {/* Section Overview Card */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left Column: Parameter Control Panel */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4 lg:col-span-1">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Sliders className="w-4 h-4 text-indigo-600" />
                1. 先验概率与调研可靠度设置
              </h3>

              {/* Prior Probabilities */}
              <div className="space-y-2 text-xs">
                <div className="flex justify-between font-semibold text-slate-700">
                  <span>先验概率 $P(S_1)$ [市场需求高/畅销]:</span>
                  <span className="font-mono text-indigo-600 font-bold">{(priorP1 * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0.05"
                  max="0.95"
                  step="0.05"
                  value={priorP1}
                  onChange={(e) => setPriorP1(parseFloat(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>$P(S_1) = {priorP1.toFixed(2)}$</span>
                  <span>$P(S_2) = {priorP2.toFixed(2)}$ [需求低/滞销]</span>
                </div>
              </div>

              {/* Reliability / Likelihood Matrix */}
              <div className="space-y-3 pt-2 border-t border-slate-100 text-xs">
                <label className="block font-semibold text-slate-800">
                  市场调研/试销信息可靠性矩阵 $P(I_k | S_j)$
                </label>

                {/* Sensitivity P(I1|S1) */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1.5">
                  <div className="flex justify-between text-slate-700 font-medium">
                    <span>敏锐度 $P(I_1|S_1)$ (高需求时报乐观):</span>
                    <span className="font-mono text-emerald-600 font-bold">{(pI1GivenS1 * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.5"
                    max="0.99"
                    step="0.05"
                    value={pI1GivenS1}
                    onChange={(e) => setPI1GivenS1(parseFloat(e.target.value))}
                    className="w-full accent-emerald-600 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">
                    假阴性 $P(I_2|S_1) = {pI2GivenS1.toFixed(2)}$ (高需求时误判悲观)
                  </p>
                </div>

                {/* False Positive P(I1|S2) */}
                <div className="bg-slate-50 p-2.5 rounded-lg border border-slate-200 space-y-1.5">
                  <div className="flex justify-between text-slate-700 font-medium">
                    <span>假阳性 $P(I_1|S_2)$ (低需求时误报乐观):</span>
                    <span className="font-mono text-amber-600 font-bold">{(pI1GivenS2 * 100).toFixed(0)}%</span>
                  </div>
                  <input
                    type="range"
                    min="0.01"
                    max="0.5"
                    step="0.05"
                    value={pI1GivenS2}
                    onChange={(e) => setPI1GivenS2(parseFloat(e.target.value))}
                    className="w-full accent-amber-600 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-500">
                    特异度 $P(I_2|S_2) = {pI2GivenS2.toFixed(2)}$ (低需求时正确报悲观)
                  </p>
                </div>
              </div>

              {/* Payoff Structure inputs */}
              <div className="space-y-2 pt-2 border-t border-slate-100 text-xs">
                <label className="block font-semibold text-slate-800">2. 核心方案节点收益结构 (万元)</label>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <span className="text-[11px] text-slate-500">大建厂 | 高需求 ($S_1$)</span>
                    <input
                      type="number"
                      value={payoffD1S1}
                      onChange={(e) => setPayoffD1S1(Number(e.target.value))}
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">大建厂 | 低需求 ($S_2$)</span>
                    <input
                      type="number"
                      value={payoffD1S2}
                      onChange={(e) => setPayoffD1S2(Number(e.target.value))}
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">小建厂 | 高需求 ($S_1$)</span>
                    <input
                      type="number"
                      value={payoffD2S1}
                      onChange={(e) => setPayoffD2S1(Number(e.target.value))}
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 font-mono"
                    />
                  </div>
                  <div>
                    <span className="text-[11px] text-slate-500">小建厂 | 低需求 ($S_2$)</span>
                    <input
                      type="number"
                      value={payoffD2S2}
                      onChange={(e) => setPayoffD2S2(Number(e.target.value))}
                      className="w-full px-2 py-1 bg-slate-50 border border-slate-200 rounded text-xs text-slate-800 font-mono"
                    />
                  </div>
                </div>

                <div className="pt-2">
                  <span className="text-[11px] text-slate-600 font-semibold">市场调研服务报价成本 C_survey (万元)</span>
                  <input
                    type="number"
                    value={surveyCost}
                    onChange={(e) => setSurveyCost(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 bg-amber-50 border border-amber-200 rounded text-xs text-amber-900 font-bold font-mono mt-1"
                  />
                </div>
              </div>
            </div>

            {/* Right 2 Columns: Mathematical Derivation & EVII Results */}
            <div className="lg:col-span-2 space-y-5">
              {/* Card 1: Posterior Probabilities Breakdown */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
                <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Calculator className="w-4 h-4 text-purple-600" />
                    贝叶斯后验概率更新推算结果 (Bayesian Posterior Updating)
                  </h3>
                  <span className="text-xs font-mono px-2.5 py-1 bg-purple-50 text-purple-700 rounded-md border border-purple-100">
                    {"P(S_j|I_k) = \\frac{P(S_j)P(I_k|S_j)}{P(I_k)}"}
                  </span>
                </div>

                {/* Marginal Probabilities Banner */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-500 font-medium">边缘概率 $P(I_1)$ [收到乐观调研报告]:</span>
                    <p className="font-mono text-base font-bold text-indigo-700">
                      {(bayesCalc.pI1 * 100).toFixed(1)}% <span className="text-xs font-normal text-slate-500">({bayesCalc.pI1.toFixed(3)})</span>
                    </p>
                  </div>
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-200 space-y-1">
                    <span className="text-slate-500 font-medium">边缘概率 $P(I_2)$ [收到悲观调研报告]:</span>
                    <p className="font-mono text-base font-bold text-slate-700">
                      {(bayesCalc.pI2 * 100).toFixed(1)}% <span className="text-xs font-normal text-slate-500">({bayesCalc.pI2.toFixed(3)})</span>
                    </p>
                  </div>
                </div>

                {/* Posterior Comparison Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                        <th className="p-2.5">自然状态 $S_j$</th>
                        <th className="p-2.5">先验概率 $P(S_j)$</th>
                        <th className="p-2.5 bg-emerald-50 text-emerald-900">乐观报告下后验 $P(S_j|I_1)$</th>
                        <th className="p-2.5 bg-red-50 text-red-900">悲观报告下后验 $P(S_j|I_2)$</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      <tr>
                        <td className="p-2.5 font-sans font-medium text-slate-800">高需求/畅销 ($S_1$)</td>
                        <td className="p-2.5 text-slate-600">{(priorP1 * 100).toFixed(1)}%</td>
                        <td className="p-2.5 bg-emerald-50/50 text-emerald-700 font-bold">
                          {(bayesCalc.pS1GivenI1 * 100).toFixed(1)}%
                          <span className="text-[10px] text-emerald-600 ml-1">
                            (↑ +{((bayesCalc.pS1GivenI1 - priorP1) * 100).toFixed(1)}%)
                          </span>
                        </td>
                        <td className="p-2.5 bg-red-50/50 text-red-700 font-bold">
                          {(bayesCalc.pS1GivenI2 * 100).toFixed(1)}%
                          <span className="text-[10px] text-red-600 ml-1">
                            (↓ -{((priorP1 - bayesCalc.pS1GivenI2) * 100).toFixed(1)}%)
                          </span>
                        </td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-sans font-medium text-slate-800">低需求/滞销 ($S_2$)</td>
                        <td className="p-2.5 text-slate-600">{(priorP2 * 100).toFixed(1)}%</td>
                        <td className="p-2.5 bg-emerald-50/50 text-emerald-700 font-bold">
                          {(bayesCalc.pS2GivenI1 * 100).toFixed(1)}%
                        </td>
                        <td className="p-2.5 bg-red-50/50 text-red-700 font-bold">
                          {(bayesCalc.pS2GivenI2 * 100).toFixed(1)}%
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                {/* Visual Bar Comparison */}
                <div className="space-y-2 pt-2">
                  <span className="text-xs font-semibold text-slate-700 block">先验 vs 试销报告下后验概率变化对比</span>
                  <div className="space-y-2">
                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>先验畅销概率 $P(S_1)$</span>
                        <span className="font-mono">{(priorP1 * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div className="bg-indigo-500 h-2.5 rounded-full" style={{ width: `${priorP1 * 100}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>乐观报告后的畅销概率 $P(S_1|I_1)$</span>
                        <span className="font-mono font-bold text-emerald-600">{(bayesCalc.pS1GivenI1 * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div className="bg-emerald-500 h-2.5 rounded-full" style={{ width: `${bayesCalc.pS1GivenI1 * 100}%` }}></div>
                      </div>
                    </div>

                    <div>
                      <div className="flex justify-between text-[11px] text-slate-600 mb-1">
                        <span>悲观报告后的畅销概率 $P(S_1|I_2)$</span>
                        <span className="font-mono font-bold text-red-600">{(bayesCalc.pS1GivenI2 * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                        <div className="bg-red-500 h-2.5 rounded-full" style={{ width: `${bayesCalc.pS1GivenI2 * 100}%` }}></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2: Value of Information (EVPI & EVII & ENVI) */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <TrendingUp className="w-4 h-4 text-emerald-600" />
                  完全/不完全情报价值 (EVPI & EVII) 联动分析
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {/* EVPI Card */}
                  <div className="bg-blue-50/70 border border-blue-200/80 p-3.5 rounded-xl text-xs space-y-1">
                    <span className="text-blue-700 font-semibold block">完全情报价值 (EVPI)</span>
                    <p className="font-mono text-lg font-bold text-blue-900">
                      +{bayesCalc.evpi.toFixed(2)} <span className="text-xs">万元</span>
                    </p>
                    <p className="text-[10px] text-blue-600 leading-tight">
                      预言家/100%完全情报上限
                    </p>
                  </div>

                  {/* EVII Card */}
                  <div className="bg-purple-50/70 border border-purple-200/80 p-3.5 rounded-xl text-xs space-y-1">
                    <span className="text-purple-700 font-semibold block">不完全情报价值 (EVII)</span>
                    <p className="font-mono text-lg font-bold text-purple-900">
                      +{bayesCalc.evii.toFixed(2)} <span className="text-xs">万元</span>
                    </p>
                    <p className="text-[10px] text-purple-600 leading-tight">
                      当前试销/调研能带来的期望增益
                    </p>
                  </div>

                  {/* ENVI Net Card */}
                  <div className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                    bayesCalc.envi >= 0 
                      ? 'bg-emerald-50/70 border-emerald-200/80' 
                      : 'bg-amber-50/70 border-amber-200/80'
                  }`}>
                    <span className={`font-semibold block ${bayesCalc.envi >= 0 ? 'text-emerald-700' : 'text-amber-700'}`}>
                      情报净价值 (ENVI = EVII - $C$)
                    </span>
                    <p className={`font-mono text-lg font-bold ${bayesCalc.envi >= 0 ? 'text-emerald-900' : 'text-amber-900'}`}>
                      {bayesCalc.envi >= 0 ? `+${bayesCalc.envi.toFixed(2)}` : bayesCalc.envi.toFixed(2)} <span className="text-xs">万元</span>
                    </p>
                    <p className={`text-[10px] leading-tight ${bayesCalc.envi >= 0 ? 'text-emerald-600' : 'text-amber-600'}`}>
                      {bayesCalc.envi >= 0 ? '满足 ENVI > 0，具备采购可行性' : '调研服务费用高于情报价值，不划算'}
                    </p>
                  </div>
                </div>

                {/* Strategy Guidance */}
                <div className="p-3.5 bg-slate-900 text-slate-100 rounded-xl text-xs flex items-start gap-3 justify-between">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <Sparkles className="w-4 h-4 text-amber-400 shrink-0" />
                      <span className="font-bold text-white">管理决策结论与策略动作:</span>
                    </div>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      若收到<strong className="text-emerald-300">乐观报告 $I_1$</strong>，推荐执行 <strong className="text-white">{bayesCalc.optChoiceI1}</strong> (期望收益 {bayesCalc.optValueI1.toFixed(1)} 万元)；
                      若收到<strong className="text-red-300">悲观报告 $I_2$</strong>，推荐执行 <strong className="text-white">{bayesCalc.optChoiceI2}</strong> (期望收益 {bayesCalc.optValueI2.toFixed(1)} 万元)。
                    </p>
                  </div>

                  {/* Sync to Sandbox Button */}
                  <button
                    onClick={handleApplyToSandbox}
                    className="px-3 py-2 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-lg text-xs transition-all shadow-sm active:scale-95 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    {syncApplied ? <Check className="w-3.5 h-3.5 text-emerald-300" /> : <GitMerge className="w-3.5 h-3.5" />}
                    <span>{syncApplied ? '已同步至沙盒!' : '后验概率写入沙盒'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* SUB-TAB 2: MULTI-CRITERIA DECISION ANALYSIS (MCDA / AHP) */}
      {activeSubTab === 'mcda' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            {/* Left Column: Criteria Weight Sliders */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4 lg:col-span-1">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2.5">
                <Target className="w-4 h-4 text-indigo-600" />
                1. 多维度权重配置 (Weighting)
              </h3>

              <p className="text-[11px] text-slate-500">
                系统将自动归一化各指标权重比例，满足 $\sum W_m = 100\%$。
              </p>

              {/* Weight 1: Financial */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span className="flex items-center gap-1 text-indigo-700">
                    <DollarSign className="w-3.5 h-3.5" /> 财务期望收益 (EMV):
                  </span>
                  <span className="font-mono text-indigo-700">{(normalizedWeights.f * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={wFinancial}
                  onChange={(e) => setWFinancial(Number(e.target.value))}
                  className="w-full accent-indigo-600 cursor-pointer"
                />
              </div>

              {/* Weight 2: Brand */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span className="flex items-center gap-1 text-emerald-700">
                    <Award className="w-3.5 h-3.5" /> 品牌声誉与影响力:
                  </span>
                  <span className="font-mono text-emerald-700">{(normalizedWeights.b * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={wBrand}
                  onChange={(e) => setWBrand(Number(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
              </div>

              {/* Weight 3: ESG */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span className="flex items-center gap-1 text-teal-700">
                    <Leaf className="w-3.5 h-3.5" /> ESG 环保与可持续:
                  </span>
                  <span className="font-mono text-teal-700">{(normalizedWeights.e * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={wEsg}
                  onChange={(e) => setWEsg(Number(e.target.value))}
                  className="w-full accent-teal-600 cursor-pointer"
                />
              </div>

              {/* Weight 4: Compliance */}
              <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 space-y-1.5">
                <div className="flex justify-between text-xs font-semibold text-slate-800">
                  <span className="flex items-center gap-1 text-blue-700">
                    <ShieldCheck className="w-3.5 h-3.5" /> 合规风控防御力:
                  </span>
                  <span className="font-mono text-blue-700">{(normalizedWeights.c * 100).toFixed(0)}%</span>
                </div>
                <input
                  type="range"
                  min="0"
                  max="100"
                  value={wCompliance}
                  onChange={(e) => setWCompliance(Number(e.target.value))}
                  className="w-full accent-blue-600 cursor-pointer"
                />
              </div>
            </div>

            {/* Right Column: Score Matrix & Visualizations */}
            <div className="lg:col-span-2 space-y-5">
              {/* Scoring Matrix Input Table */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
                <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 border-b border-slate-100 pb-2.5">
                  <Sliders className="w-4 h-4 text-purple-600" />
                  2. 备选方案多维度得分打分矩阵 (0 - 100 分)
                </h3>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-slate-700 font-bold">
                        <th className="p-2.5">备选决策方案</th>
                        <th className="p-2.5">财务收益 (EMV)</th>
                        <th className="p-2.5">品牌声誉</th>
                        <th className="p-2.5">ESG 环保</th>
                        <th className="p-2.5">合规风控</th>
                        <th className="p-2.5 bg-indigo-50 text-indigo-900">综合效用得分</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 font-mono">
                      {mcdaResults.map((alt, idx) => (
                        <tr key={alt.id} className={idx === 0 ? 'bg-amber-50/40' : ''}>
                          <td className="p-2.5 font-sans font-bold text-slate-800 flex items-center gap-1.5">
                            {idx === 0 && <span className="px-1.5 py-0.5 bg-amber-500 text-white rounded text-[10px]">1st</span>}
                            <span>{alt.name}</span>
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={alt.fScore}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setAlternatives(prev => prev.map(a => a.id === alt.id ? { ...a, fScore: val } : a));
                              }}
                              className="w-16 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={alt.bScore}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setAlternatives(prev => prev.map(a => a.id === alt.id ? { ...a, bScore: val } : a));
                              }}
                              className="w-16 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={alt.eScore}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setAlternatives(prev => prev.map(a => a.id === alt.id ? { ...a, eScore: val } : a));
                              }}
                              className="w-16 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                            />
                          </td>
                          <td className="p-2.5">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={alt.cScore}
                              onChange={(e) => {
                                const val = Number(e.target.value);
                                setAlternatives(prev => prev.map(a => a.id === alt.id ? { ...a, cScore: val } : a));
                              }}
                              className="w-16 px-1.5 py-1 bg-slate-50 border border-slate-200 rounded text-xs"
                            />
                          </td>
                          <td className="p-2.5 bg-indigo-50/60 font-bold text-indigo-700 text-sm">
                            {alt.compositeScore} 分
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Radar Chart Visualization */}
              <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                    <Target className="w-4 h-4 text-emerald-600" />
                    3. 方案多维度权衡雷达图 (Multi-Criteria Radar)
                  </h3>
                  <span className="text-[11px] text-slate-500 font-medium">基准极值: 0 - 100 分</span>
                </div>

                <div className="h-80 w-full pt-1">
                  <ResponsiveContainer width="100%" height="100%">
                    <RadarChart cx="50%" cy="50%" outerRadius="75%" data={radarData}>
                      <PolarGrid stroke="#e2e8f0" strokeDasharray="3 3" />
                      <PolarAngleAxis 
                        dataKey="criterion" 
                        stroke="#1e293b" 
                        tick={{ fontSize: 12, fill: '#000000', fontWeight: 800 }} 
                      />
                      <PolarRadiusAxis 
                        angle={90} 
                        domain={[0, 100]} 
                        stroke="#64748b" 
                        tick={{ fontSize: 10, fill: '#000000', fontWeight: 800 }}
                        tickCount={6}
                      />
                      <Radar 
                        name={alternatives[0]?.name || '方案1'} 
                        dataKey={alternatives[0]?.name || '方案1'} 
                        stroke="#6366f1" 
                        fill="#6366f1" 
                        fillOpacity={0.25}
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#6366f1', fillOpacity: 1 }}
                      />
                      <Radar 
                        name={alternatives[1]?.name || '方案2'} 
                        dataKey={alternatives[1]?.name || '方案2'} 
                        stroke="#10b981" 
                        fill="#10b981" 
                        fillOpacity={0.25}
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#10b981', fillOpacity: 1 }}
                      />
                      <Radar 
                        name={alternatives[2]?.name || '方案3'} 
                        dataKey={alternatives[2]?.name || '方案3'} 
                        stroke="#f59e0b" 
                        fill="#f59e0b" 
                        fillOpacity={0.25}
                        strokeWidth={2}
                        dot={{ r: 3, fill: '#f59e0b', fillOpacity: 1 }}
                      />
                      <Legend wrapperStyle={{ fontSize: '11px', paddingTop: '12px' }} />
                      <Tooltip 
                        contentStyle={{ 
                          backgroundColor: '#0f172a', 
                          borderColor: '#334155', 
                          borderRadius: '0.75rem', 
                          fontSize: '11px',
                          color: '#f8fafc',
                          boxShadow: '0 10px 15px -3px rgba(0, 0, 0, 0.3)' 
                        }} 
                        itemStyle={{ color: '#e2e8f0', padding: '2px 0' }}
                      />
                    </RadarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Final MCDA Executive Conclusion Card */}
              <div className="bg-indigo-950 border border-indigo-800 text-white rounded-xl p-5 shadow-sm flex items-start gap-3">
                <Award className="w-6 h-6 text-amber-400 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-amber-300">
                    多目标 MCDA 综合推荐方案: 【{mcdaResults[0]?.name}】 (综合得分: {mcdaResults[0]?.compositeScore} 分)
                  </h4>
                  <p className="text-xs text-indigo-200/90 leading-relaxed">
                    在当前财务收益 ({(normalizedWeights.f * 100).toFixed(0)}%) 与非财务指标 (ESG/品牌/合规共 {( (1 - normalizedWeights.f) * 100).toFixed(0)}%) 的加权体系下，【{mcdaResults[0]?.name}】展现出了最佳的综合适应性与风险防御力。
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
