import React, { useState } from 'react';
import { HeaderNav, TabType } from './components/HeaderNav';
import { RiskTheoryModule } from './components/RiskTheoryModule';
import { TreeSandboxModule } from './components/TreeSandboxModule';
import { RollbackEngineModule } from './components/RollbackEngineModule';
import { SensitivityModule } from './components/SensitivityModule';
import { CaseLibraryModule } from './components/CaseLibraryModule';
import { CodeEngineModule } from './components/CodeEngineModule';
import { AiDiagnosisModule } from './components/AiDiagnosisModule';
import { DecisionReportModule } from './components/DecisionReportModule';
import { MultiCriteriaModule } from './components/MultiCriteriaModule';
import { presetCases } from './data/presetCases';
import { DecisionTree, UtilityConfig } from './types/decisionTree';
import { evaluateDecisionTree } from './utils/treeEngine';

export default function App() {
  const [activeTab, setActiveTab] = useState<TabType>('sandbox');
  const [utilityConfig, setUtilityConfig] = useState<UtilityConfig>({
    type: 'neutral',
    riskTolerance: 500,
  });

  // Global active decision tree state
  const [tree, setTree] = useState<DecisionTree>(() => {
    return evaluateDecisionTree(presetCases[0].tree, { type: 'neutral', riskTolerance: 500 });
  });

  const handleResetTree = () => {
    const defaultCase = presetCases[0];
    setTree(evaluateDecisionTree(defaultCase.tree, utilityConfig));
  };

  const handleLoadCase = (newTree: DecisionTree) => {
    setTree(newTree);
  };

  const rootEmv = tree.nodes[tree.rootId]?.emv || 0;

  return (
    <div className="min-h-screen bg-slate-100 text-slate-800 font-sans flex flex-col antialiased">
      {/* Navigation Header */}
      <HeaderNav
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        onResetTree={handleResetTree}
        rootEmv={rootEmv}
      />

      {/* Main Container Slice */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6">
        {activeTab === 'theory' && <RiskTheoryModule />}

        {activeTab === 'sandbox' && (
          <TreeSandboxModule
            tree={tree}
            setTree={setTree}
            utilityConfig={utilityConfig}
            setUtilityConfig={setUtilityConfig}
            onOpenAi={() => setActiveTab('ai')}
          />
        )}

        {activeTab === 'rollback' && (
          <RollbackEngineModule tree={tree} utilityConfig={utilityConfig} />
        )}

        {activeTab === 'sensitivity' && (
          <SensitivityModule tree={tree} setTree={setTree} />
        )}

        {activeTab === 'cases' && (
          <CaseLibraryModule
            onLoadCase={handleLoadCase}
            setActiveTab={setActiveTab}
            setUtilityConfig={setUtilityConfig}
          />
        )}

        {activeTab === 'code' && <CodeEngineModule tree={tree} />}

        {activeTab === 'ai' && (
          <AiDiagnosisModule tree={tree} utilityConfig={utilityConfig} />
        )}

        {activeTab === 'report' && (
          <DecisionReportModule tree={tree} utilityConfig={utilityConfig} />
        )}

        {activeTab === 'multicriteria' && (
          <MultiCriteriaModule tree={tree} setTree={setTree} />
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 py-4 text-center text-xs text-slate-500">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>风险型决策树实验室 (Risk & Management Decision Tree Lab)</span>
          <span className="text-slate-400">管理决策与概率风险建模 • EMV • Rollback 剪枝 • EVPI • Gemini AI 诊断</span>
        </div>
      </footer>
    </div>
  );
}
