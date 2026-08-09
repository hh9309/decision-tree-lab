import React, { useState } from 'react';
import { BookOpen, Calculator, HelpCircle, CheckCircle2, DollarSign, PieChart, ShieldAlert } from 'lucide-react';

export const RiskTheoryModule: React.FC = () => {
  // Calculator state
  const [probHigh, setProbHigh] = useState<number>(0.7);
  const [payoffAHigh, setPayoffAHigh] = useState<number>(200); // 方案A 高需求
  const [payoffALow, setPayoffALow] = useState<number>(-40);  // 方案A 低需求
  const [payoffBHigh, setPayoffBHigh] = useState<number>(100); // 方案B 高需求
  const [payoffBLow, setPayoffBLow] = useState<number>(20);   // 方案B 低需求

  const probLow = Math.round((1 - probHigh) * 100) / 100;

  // EMV Calculations
  const emvA = Math.round((probHigh * payoffAHigh + probLow * payoffALow) * 100) / 100;
  const emvB = Math.round((probHigh * payoffBHigh + probLow * payoffBLow) * 100) / 100;
  const maxEmv = Math.max(emvA, emvB);
  const bestAlt = emvA >= emvB ? '方案 A (扩建)' : '方案 B (稳健)';

  // EVPI Calculation (Expected Value of Perfect Information)
  // EVwPI = Sum( Prob_j * Max_i(Payoff_ij) )
  const evWPI = Math.round((probHigh * Math.max(payoffAHigh, payoffBHigh) + probLow * Math.max(payoffALow, payoffBLow)) * 100) / 100;
  const evpi = Math.round((evWPI - maxEmv) * 100) / 100;

  return (
    <div className="space-y-8 animate-fadeIn">
      {/* Hero Banner */}
      <div className="bg-indigo-900 border border-indigo-800 rounded-xl p-6 shadow-sm">
        <div className="max-w-3xl">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 mb-3">
            <BookOpen className="w-3.5 h-3.5" /> 风险决策理论导论
          </span>
          <h2 className="text-xl font-bold text-white mb-2">
            解析不确定性下的管理决策三要素与期望货币价值 (EMV)
          </h2>
          <p className="text-sm text-indigo-200/90 leading-relaxed">
            在现代企业管理中，风险型决策（Decision Under Risk）是指未来存在多种可能的自然状态，且每种自然状态发生的概率已知。
            理性的决策者通过对方案、自然状态与损益值的建模，借助逆向推算与情报价值计算，寻找最优风险补偿路径。
          </p>
        </div>
      </div>

      {/* Grid: 3 Elements & Key Concepts */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {/* Element 1 */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-sm">
              01
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">可供选择的方案 (Alternatives)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            决策者主动控制行动路径 A = {"{A₁, A₂, ..., Aₘ}"}，如“建大厂”、“建小厂”或“外包生产”。各个方案之间互斥且穷尽。
          </p>
        </div>

        {/* Element 2 */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center font-bold text-sm">
              02
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">未来的自然状态 (States of Nature)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            决策者无法直接干预的客观环境 S = {"{S₁, S₂, ..., Sₙ}"}，如“市场高需求”或“低需求”。每种状态附有发生概率 P(Sⱼ) 且 ∑ P(Sⱼ) = 1。
          </p>
        </div>

        {/* Element 3 */}
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs hover:shadow-md transition-shadow">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center font-bold text-sm">
              03
            </div>
            <h3 className="font-semibold text-slate-800 text-sm">结局损益值 (Payoffs)</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            在特定方案 Aᵢ 与自然状态 Sⱼ 共同作用下的最终损益结果 Vᵢⱼ。可以为净利润、投资回报率 (ROI) 或机会成本。
          </p>
        </div>
      </div>

      {/* Math Formulas Section */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* EMV & EVPI Formulas */}
        <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-emerald-400 font-semibold text-sm border-b border-slate-800 pb-2">
            <DollarSign className="w-4 h-4" /> 核心理论公式与准则
          </div>

          <div className="space-y-3">
            <div className="bg-slate-800/80 rounded-lg p-3.5 border border-slate-700/60">
              <div className="text-xs font-semibold text-slate-300 mb-1">1. 期望货币价值 (EMV - Expected Monetary Value)</div>
              <div className="font-mono text-sm text-emerald-300 my-1 bg-slate-900/80 p-2 rounded border border-slate-800 text-center">
                EMV(Aᵢ) = ∑ [ P(Sⱼ) × Vᵢⱼ ]
              </div>
              <p className="text-[11px] text-slate-400">
                以各自然状态的发生概率为权数，计算方案在长期多次重复中的加权平均损益。
              </p>
            </div>

            <div className="bg-slate-800/80 rounded-lg p-3.5 border border-slate-700/60">
              <div className="text-xs font-semibold text-slate-300 mb-1">2. 完全情报期望价值 (EVPI - Perfect Information)</div>
              <div className="font-mono text-sm text-amber-300 my-1 bg-slate-900/80 p-2 rounded border border-slate-800 text-center">
                EVPI = EVwPI - max(EMVᵢ)
              </div>
              <p className="text-[11px] text-slate-400">
                表示在决策前若能获得 100% 准确情报预测（消除所有不确定性）时，决策者愿意支付的最高情报购买上限费用。
              </p>
            </div>
          </div>
        </div>

        {/* Utility Theory & Risk Aversion */}
        <div className="bg-slate-900 border border-slate-800 text-slate-100 rounded-xl p-6 space-y-4">
          <div className="flex items-center gap-2 text-blue-400 font-semibold text-sm border-b border-slate-800 pb-2">
            <ShieldAlert className="w-4 h-4" /> 效用理论与风险偏好 (Utility Theory)
          </div>

          <p className="text-xs text-slate-300 leading-relaxed">
            EMV 假设决策者是“风险中性”的。然而在现实高管决策中，面对可能导致破产的巨额损失（如化工厂火灾或重大违约），决策者往往展现出“风险规避”属性：
          </p>

          <div className="space-y-2 text-xs">
            <div className="flex items-start gap-2 bg-slate-800/60 p-2.5 rounded border border-slate-700/50">
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-red-500/20 text-red-300 font-medium">风险规避</span>
              <span className="text-slate-300">凹效用函数 U(x) = 1 - e^(-x/R)。注重下行破产风险，愿意支付溢价购买保险。</span>
            </div>

            <div className="flex items-start gap-2 bg-slate-800/60 p-2.5 rounded border border-slate-700/50">
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-blue-500/20 text-blue-300 font-medium">风险中性</span>
              <span className="text-slate-300">线性效用函数 U(x) = x。严格按 EMV 决策，不在乎收益分布方差。</span>
            </div>

            <div className="flex items-start gap-2 bg-slate-800/60 p-2.5 rounded border border-slate-700/50">
              <span className="px-1.5 py-0.5 rounded text-[10px] bg-emerald-500/20 text-emerald-300 font-medium">风险偏好</span>
              <span className="text-slate-300">凸效用函数 U(x) = e^(x/R) - 1。为了追求极大爆款收益，甘愿承受极大亏损。</span>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Quick Calculator Slice */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-6">
          <div className="flex items-center gap-2">
            <Calculator className="w-5 h-5 text-emerald-600" />
            <h3 className="font-bold text-slate-800 text-base">即时理论计算沙盘：EMV 与 EVPI 测算</h3>
          </div>
          <span className="text-xs text-slate-400">调节下表参数，即时计算期望货币价值与情报价值</span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Inputs */}
          <div className="lg:col-span-7 space-y-5">
            {/* Probability Slider */}
            <div>
              <div className="flex justify-between text-xs font-semibold text-slate-700 mb-2">
                <span>高需求发生概率 P(高需求): {(probHigh * 100).toFixed(0)}%</span>
                <span className="text-slate-500">低需求概率 P(低需求): {(probLow * 100).toFixed(0)}%</span>
              </div>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={probHigh}
                onChange={(e) => setProbHigh(parseFloat(e.target.value))}
                className="w-full accent-emerald-600 cursor-pointer h-2 bg-slate-100 rounded-lg"
              />
            </div>

            {/* Payoff Table */}
            <div className="overflow-x-auto border border-slate-200 rounded-lg">
              <table className="w-full text-xs text-left">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200">
                  <tr>
                    <th className="p-3 font-semibold">决策方案</th>
                    <th className="p-3 font-semibold">高需求损益 (Vᵢ₁)</th>
                    <th className="p-3 font-semibold">低需求损益 (Vᵢ₂)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  <tr>
                    <td className="p-3 font-medium text-slate-800">方案 A (激进扩建)</td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={payoffAHigh}
                        onChange={(e) => setPayoffAHigh(Number(e.target.value))}
                        className="w-24 px-2 py-1 border border-slate-200 rounded font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      /> 万元
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={payoffALow}
                        onChange={(e) => setPayoffALow(Number(e.target.value))}
                        className="w-24 px-2 py-1 border border-slate-200 rounded font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      /> 万元
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-medium text-slate-800">方案 B (稳健扩建)</td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={payoffBHigh}
                        onChange={(e) => setPayoffBHigh(Number(e.target.value))}
                        className="w-24 px-2 py-1 border border-slate-200 rounded font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      /> 万元
                    </td>
                    <td className="p-2">
                      <input
                        type="number"
                        value={payoffBLow}
                        onChange={(e) => setPayoffBLow(Number(e.target.value))}
                        className="w-24 px-2 py-1 border border-slate-200 rounded font-mono text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      /> 万元
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Results Card */}
          <div className="lg:col-span-5 bg-slate-50 border border-slate-200/80 rounded-xl p-5 space-y-4">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">计算结果与决策解析</h4>

            <div className="space-y-3">
              <div className="flex justify-between items-center p-3 bg-white border border-slate-200 rounded-lg shadow-2xs">
                <div>
                  <div className="text-xs font-medium text-slate-600">方案 A 期望收益 (EMV_A)</div>
                  <div className="text-xs text-slate-400 font-mono">
                    {probHigh}×{payoffAHigh} + {probLow}×({payoffALow})
                  </div>
                </div>
                <div className="text-base font-bold font-mono text-slate-800">{emvA} 万元</div>
              </div>

              <div className="flex justify-between items-center p-3 bg-white border border-slate-200 rounded-lg shadow-2xs">
                <div>
                  <div className="text-xs font-medium text-slate-600">方案 B 期望收益 (EMV_B)</div>
                  <div className="text-xs text-slate-400 font-mono">
                    {probHigh}×{payoffBHigh} + {probLow}×{payoffBLow}
                  </div>
                </div>
                <div className="text-base font-bold font-mono text-slate-800">{emvB} 万元</div>
              </div>

              <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-lg space-y-1">
                <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-800">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" /> 最优理性和方案: {bestAlt}
                </div>
                <div className="text-xs text-emerald-700">
                  最大期望货币收益为 <span className="font-bold font-mono text-emerald-900">{maxEmv} 万元</span>。
                </div>
              </div>

              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-lg space-y-1">
                <div className="text-xs font-bold text-amber-900">
                  完全情报期望价值 (EVPI): <span className="font-mono text-sm">{evpi} 万元</span>
                </div>
                <div className="text-[11px] text-amber-800 leading-tight">
                  完美预测下的期望价值 EVwPI = {evWPI} 万元。企业购买准确情报/市场调研的预算封顶上限为 {evpi} 万元。
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
