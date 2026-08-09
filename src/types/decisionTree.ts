export type NodeType = 'decision' | 'chance' | 'terminal';

export interface DecisionTreeNode {
  id: string;
  name: string;
  type: NodeType;
  parentId: string | null;
  childrenIds: string[];
  prob: number; // Branch probability Pi for chance node children (0.0 - 1.0)
  payoff: number; // Payoff Vi at terminal node
  cost: number; // Direct branch cost / investment cost
  notes?: string;
  
  // Calculated properties during Rollback
  emv?: number;
  utility?: number;
  isOptimal?: boolean;
  isPruned?: boolean;
  collapsed?: boolean;
}

export interface DecisionTree {
  rootId: string;
  nodes: Record<string, DecisionTreeNode>;
}

export type RiskPreferenceType = 'neutral' | 'averse' | 'seeking';

export interface UtilityConfig {
  type: RiskPreferenceType;
  riskTolerance: number; // R factor (e.g. 1000)
}

export interface RiskCase {
  id: string;
  title: string;
  category: string;
  description: string;
  background: string;
  tree: DecisionTree;
  evpiNotes?: string;
  keyInsights: string[];
}

export interface SensitivityPoint {
  prob: number;
  [alternativeName: string]: number;
}

export interface CriticalPoint {
  prob: number;
  alternativeA: string;
  alternativeB: string;
  value: number;
  description: string;
}

export interface AiDiagnosisResult {
  riskProfile: string;
  optimalStrategyAnalysis: string;
  blackSwanRisks: string[];
  utilityVsEmvComparison: string;
  criticalVariablesToWatch: string[];
  executiveRecommendations: string[];
}
