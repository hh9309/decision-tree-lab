import { DecisionTree, DecisionTreeNode, NodeType, UtilityConfig, SensitivityPoint, CriticalPoint } from '../types/decisionTree';

// Calculate Utility value from Payoff based on Risk Preference
export function calculateUtility(value: number, config: UtilityConfig): number {
  const R = config.riskTolerance || 500;
  if (config.type === 'neutral') {
    return value;
  } else if (config.type === 'averse') {
    // Exponential utility function for risk aversion: U(x) = 1 - exp(-x / R)
    // Scaled for display
    return (1 - Math.exp(-value / R)) * R;
  } else {
    // Risk seeking convex utility: U(x) = exp(x / R) - 1
    return (Math.exp(value / R) - 1) * R;
  }
}

// Perform Rollback (Right-to-Left evaluation) on the Decision Tree
export function evaluateDecisionTree(
  tree: DecisionTree,
  utilityConfig: UtilityConfig = { type: 'neutral', riskTolerance: 500 }
): DecisionTree {
  // Deep clone tree to avoid direct mutations
  const newNodes: Record<string, DecisionTreeNode> = JSON.parse(JSON.stringify(tree.nodes));
  const rootId = tree.rootId;

  if (!newNodes[rootId]) {
    return tree;
  }

  // Recursive Rollback function
  function rollbackNode(nodeId: string): { emv: number; utility: number } {
    const node = newNodes[nodeId];
    if (!node) return { emv: 0, utility: 0 };

    // Reset marks
    node.isOptimal = false;
    node.isPruned = false;

    // Terminal Node
    if (node.type === 'terminal' || node.childrenIds.length === 0) {
      const netPayoff = node.payoff - (node.cost || 0);
      node.emv = netPayoff;
      node.utility = calculateUtility(netPayoff, utilityConfig);
      return { emv: node.emv, utility: node.utility };
    }

    // Chance Node: Sum of expected values across all branches
    if (node.type === 'chance') {
      let totalEMV = 0;
      let totalUtility = 0;

      for (const childId of node.childrenIds) {
        const child = newNodes[childId];
        if (!child) continue;
        const childRes = rollbackNode(childId);
        // Net branch value = child EMV minus branch cost
        const branchEMV = childRes.emv - (child.cost || 0);
        const branchUtility = childRes.utility - calculateUtility(child.cost || 0, utilityConfig);

        totalEMV += (child.prob || 0) * branchEMV;
        totalUtility += (child.prob || 0) * branchUtility;
      }

      node.emv = totalEMV - (node.cost || 0);
      node.utility = totalUtility - calculateUtility(node.cost || 0, utilityConfig);
      return { emv: node.emv, utility: node.utility };
    }

    // Decision Node: Choose the branch with maximum EMV or Utility
    if (node.type === 'decision') {
      let maxVal = -Infinity;
      let maxChildId: string | null = null;
      const useUtility = utilityConfig.type !== 'neutral';

      // First evaluate all children
      const childResults: Record<string, { emv: number; utility: number; netValue: number }> = {};

      for (const childId of node.childrenIds) {
        const child = newNodes[childId];
        if (!child) continue;
        const res = rollbackNode(childId);
        const netValue = useUtility
          ? res.utility - calculateUtility(child.cost || 0, utilityConfig)
          : res.emv - (child.cost || 0);

        childResults[childId] = {
          emv: res.emv,
          utility: res.utility,
          netValue,
        };

        if (netValue > maxVal) {
          maxVal = netValue;
          maxChildId = childId;
        }
      }

      // Mark optimal vs pruned children
      for (const childId of node.childrenIds) {
        const child = newNodes[childId];
        if (!child) continue;
        if (childId === maxChildId) {
          child.isOptimal = true;
          child.isPruned = false;
        } else {
          child.isOptimal = false;
          child.isPruned = true;
        }
      }

      const bestRes = maxChildId ? childResults[maxChildId] : { emv: 0, utility: 0, netValue: 0 };
      node.emv = bestRes.emv - (node.cost || 0);
      node.utility = bestRes.utility - calculateUtility(node.cost || 0, utilityConfig);
      return { emv: node.emv, utility: node.utility };
    }

    return { emv: 0, utility: 0 };
  }

  // Execute Rollback from root
  rollbackNode(rootId);
  const rootNode = newNodes[rootId];
  if (rootNode) {
    rootNode.isOptimal = true;
  }

  // Propagate isOptimal flag downwards along optimal choices
  function markOptimalPaths(nodeId: string) {
    const node = newNodes[nodeId];
    if (!node) return;

    if (node.type === 'decision') {
      for (const childId of node.childrenIds) {
        const child = newNodes[childId];
        if (child && child.isOptimal) {
          markOptimalPaths(childId);
        }
      }
    } else {
      for (const childId of node.childrenIds) {
        const child = newNodes[childId];
        if (child) {
          child.isOptimal = node.isOptimal && !child.isPruned;
          markOptimalPaths(childId);
        }
      }
    }
  }

  markOptimalPaths(rootId);

  return { rootId, nodes: newNodes };
}

// Check probability sum for chance nodes
export function validateProbabilities(tree: DecisionTree): { nodeId: string; name: string; sum: number }[] {
  const invalidNodes: { nodeId: string; name: string; sum: number }[] = [];

  Object.values(tree.nodes).forEach((node) => {
    if (node.type === 'chance' && node.childrenIds.length > 0) {
      const sum = node.childrenIds.reduce((acc, childId) => {
        const child = tree.nodes[childId];
        return acc + (child ? child.prob || 0 : 0);
      }, 0);

      // Check with floating point tolerance
      if (Math.abs(sum - 1.0) > 0.001) {
        invalidNodes.push({ nodeId: node.id, name: node.name, sum: Math.round(sum * 1000) / 1000 });
      }
    }
  });

  return invalidNodes;
}

// Auto normalize probabilities for a chance node
export function normalizeNodeProbabilities(tree: DecisionTree, nodeId: string): DecisionTree {
  const newTree: DecisionTree = JSON.parse(JSON.stringify(tree));
  const node = newTree.nodes[nodeId];

  if (node && node.type === 'chance' && node.childrenIds.length > 0) {
    const currentSum = node.childrenIds.reduce((acc, id) => acc + (newTree.nodes[id]?.prob || 0), 0);
    if (currentSum > 0) {
      node.childrenIds.forEach((id) => {
        if (newTree.nodes[id]) {
          newTree.nodes[id].prob = Math.round((newTree.nodes[id].prob / currentSum) * 1000) / 1000;
        }
      });
    } else {
      const equalProb = Math.round((1 / node.childrenIds.length) * 1000) / 1000;
      node.childrenIds.forEach((id) => {
        if (newTree.nodes[id]) {
          newTree.nodes[id].prob = equalProb;
        }
      });
    }
  }

  return evaluateDecisionTree(newTree);
}

// Step-by-step Rollback Generator for interactive observation
export interface RollbackStep {
  stepIndex: number;
  totalSteps: number;
  nodeId: string;
  nodeName: string;
  nodeType: NodeType;
  actionTitle: string;
  formulaDetail: string;
  resultValueStr: string;
  treeSnapshot: DecisionTree;
}

export function generateStepByStepRollback(
  tree: DecisionTree,
  utilityConfig: UtilityConfig = { type: 'neutral', riskTolerance: 500 }
): RollbackStep[] {
  const visitedOrder: string[] = [];

  function collectPostOrder(nodeId: string) {
    const node = tree.nodes[nodeId];
    if (!node) return;
    node.childrenIds.forEach((cId) => collectPostOrder(cId));
    visitedOrder.push(nodeId);
  }

  collectPostOrder(tree.rootId);
  const totalSteps = visitedOrder.length;
  if (totalSteps === 0) return [];

  const steps: RollbackStep[] = [];
  const currentNodes: Record<string, DecisionTreeNode> = JSON.parse(JSON.stringify(tree.nodes));

  // Reset calculated properties for clean step evaluation
  Object.values(currentNodes).forEach((n) => {
    delete n.emv;
    delete n.utility;
    n.isOptimal = false;
    n.isPruned = false;
  });

  visitedOrder.forEach((nodeId, idx) => {
    const node = currentNodes[nodeId];
    if (!node) return;

    let actionTitle = '';
    let formulaDetail = '';
    let resultValueStr = '';

    if (node.type === 'terminal' || node.childrenIds.length === 0) {
      const netPayoff = node.payoff - (node.cost || 0);
      node.emv = netPayoff;
      node.utility = calculateUtility(netPayoff, utilityConfig);
      actionTitle = '底端叶子节点损益赋值';
      formulaDetail = `净收益 = 损益(${node.payoff}) - 成本(${node.cost || 0})`;
      resultValueStr = `${netPayoff.toFixed(2)} 万元`;
    } else if (node.type === 'chance') {
      let totalEMV = 0;
      let totalUtility = 0;
      const terms: string[] = [];

      node.childrenIds.forEach((childId) => {
        const child = currentNodes[childId];
        if (!child) return;
        const childEMV = (child.emv ?? 0) - (child.cost || 0);
        const childUtil = (child.utility ?? 0) - calculateUtility(child.cost || 0, utilityConfig);
        totalEMV += (child.prob || 0) * childEMV;
        totalUtility += (child.prob || 0) * childUtil;
        terms.push(`${child.prob}×(${childEMV.toFixed(1)})`);
      });

      node.emv = totalEMV - (node.cost || 0);
      node.utility = totalUtility - calculateUtility(node.cost || 0, utilityConfig);
      actionTitle = '机会节点概率期望加权汇总';
      formulaDetail = `E = ${terms.join(' + ')}${node.cost ? ` - 节点成本(${node.cost})` : ''}`;
      resultValueStr = `${node.emv.toFixed(2)} 万元`;
    } else if (node.type === 'decision') {
      let maxVal = -Infinity;
      let maxChildId: string | null = null;
      const useUtility = utilityConfig.type !== 'neutral';
      const childComparisons: { childId: string; name: string; val: number }[] = [];

      node.childrenIds.forEach((childId) => {
        const child = currentNodes[childId];
        if (!child) return;
        const val = useUtility
          ? (child.utility ?? 0) - calculateUtility(child.cost || 0, utilityConfig)
          : (child.emv ?? 0) - (child.cost || 0);

        childComparisons.push({ childId, name: child.name, val });

        if (val > maxVal) {
          maxVal = val;
          maxChildId = childId;
        }
      });

      node.childrenIds.forEach((childId) => {
        const child = currentNodes[childId];
        if (!child) return;
        if (childId === maxChildId) {
          child.isOptimal = true;
          child.isPruned = false;
        } else {
          child.isOptimal = false;
          child.isPruned = true;
        }
      });

      node.emv = (maxVal === -Infinity ? 0 : maxVal) - (node.cost || 0);
      node.utility = node.emv;
      actionTitle = '决策节点比对与逆向剪枝';
      const bestName = currentNodes[maxChildId || '']?.name || '无';
      formulaDetail = `Max(${childComparisons.map((c) => `${c.name}:${c.val.toFixed(1)}万`).join(', ')}) -> 保留【${bestName}】`;
      resultValueStr = `${node.emv.toFixed(2)} 万元`;
    }

    // Mark full optimal path if root evaluated
    if (idx === totalSteps - 1) {
      currentNodes[tree.rootId].isOptimal = true;
      function markOptimalPaths(nId: string) {
        const n = currentNodes[nId];
        if (!n) return;
        if (n.type === 'decision') {
          n.childrenIds.forEach((cId) => {
            const c = currentNodes[cId];
            if (c && c.isOptimal) markOptimalPaths(cId);
          });
        } else {
          n.childrenIds.forEach((cId) => {
            const c = currentNodes[cId];
            if (c) {
              c.isOptimal = n.isOptimal && !c.isPruned;
              markOptimalPaths(cId);
            }
          });
        }
      }
      markOptimalPaths(tree.rootId);
    }

    steps.push({
      stepIndex: idx + 1,
      totalSteps,
      nodeId,
      nodeName: node.name,
      nodeType: node.type,
      actionTitle,
      formulaDetail,
      resultValueStr,
      treeSnapshot: {
        rootId: tree.rootId,
        nodes: JSON.parse(JSON.stringify(currentNodes)),
      },
    });
  });

  return steps;
}

// Calculate tree visual coordinates for SVG rendering
export interface PositionedNode extends DecisionTreeNode {
  x: number;
  y: number;
  depth: number;
}

export function layoutTree(
  tree: DecisionTree,
  nodeWidth = 180,
  nodeHeight = 70,
  levelSpacing = 220,
  verticalSpacing = 90
): { nodes: Record<string, PositionedNode>; width: number; height: number } {
  const positionedNodes: Record<string, PositionedNode> = {};
  const rootId = tree.rootId;
  if (!tree.nodes[rootId]) return { nodes: {}, width: 800, height: 600 };

  let currentY = 40;

  // Post-order traversal to calculate Y coordinates cleanly
  function calculatePositions(nodeId: string, depth: number): number {
    const node = tree.nodes[nodeId];
    if (!node) return currentY;

    const x = depth * levelSpacing + 80;

    if (node.childrenIds.length === 0 || node.collapsed) {
      const y = currentY;
      currentY += verticalSpacing;
      positionedNodes[nodeId] = { ...node, x, y, depth };
      return y;
    }

    const childYPositions: number[] = [];
    for (const childId of node.childrenIds) {
      const childY = calculatePositions(childId, depth + 1);
      childYPositions.push(childY);
    }

    const minY = Math.min(...childYPositions);
    const maxY = Math.max(...childYPositions);
    const y = (minY + maxY) / 2;

    positionedNodes[nodeId] = { ...node, x, y, depth };
    return y;
  }

  calculatePositions(rootId, 0);

  // Compute bounding box
  let maxX = 0;
  let maxY = 0;
  Object.values(positionedNodes).forEach((node) => {
    if (node.x > maxX) maxX = node.x;
    if (node.y > maxY) maxY = node.y;
  });

  return {
    nodes: positionedNodes,
    width: maxX + nodeWidth + 120,
    height: maxY + nodeHeight + 80,
  };
}

// Dagre-style Hierarchical Auto Layout Engine for Complex Decision Trees
export function layoutTreeDagre(
  tree: DecisionTree,
  options?: {
    nodeWidth?: number;
    nodeHeight?: number;
    rankSep?: number; // Horizontal level separation
    nodeSep?: number; // Vertical node separation
  }
): {
  nodes: Record<string, PositionedNode>;
  width: number;
  height: number;
  optimalZoom: number;
  centerPan: { x: number; y: number };
} {
  const nodeWidth = options?.nodeWidth || 190;
  const nodeHeight = options?.nodeHeight || 75;

  // Scan tree depth and leaf density
  let maxDepth = 0;
  let totalLeaves = 0;

  function scanTree(nodeId: string, depth: number) {
    const node = tree.nodes[nodeId];
    if (!node) return;
    if (depth > maxDepth) maxDepth = depth;
    if (node.childrenIds.length === 0 || node.collapsed) {
      totalLeaves++;
    } else {
      node.childrenIds.forEach((cId) => scanTree(cId, depth + 1));
    }
  }

  scanTree(tree.rootId, 0);

  // Dynamic separation parameters tuned for Dagre hierarchical clarity
  const rankSep = options?.rankSep || (maxDepth > 4 ? 240 : 220);
  const nodeSep = options?.nodeSep || (totalLeaves > 8 ? 95 : 90);

  const layoutResult = layoutTree(tree, nodeWidth, nodeHeight, rankSep, nodeSep);

  // Compute optimal viewport zoom & centered pan coordinates
  const canvasViewportWidth = 800;
  const canvasViewportHeight = 560;

  const widthRatio = canvasViewportWidth / (layoutResult.width || 1000);
  const heightRatio = canvasViewportHeight / (layoutResult.height || 800);
  const optimalZoom = Math.min(1.1, Math.max(0.55, Math.min(widthRatio, heightRatio) * 0.95));

  const centerPan = {
    x: Math.max(20, Math.round((canvasViewportWidth - layoutResult.width * optimalZoom) / 2)),
    y: Math.max(20, Math.round((canvasViewportHeight - layoutResult.height * optimalZoom) / 2)),
  };

  return {
    ...layoutResult,
    optimalZoom,
    centerPan,
  };
}

// Sensitivity Analysis Calculation Engine
export function computeSensitivityData(
  tree: DecisionTree,
  chanceNodeId: string,
  targetChildBranchId: string
): { data: SensitivityPoint[]; criticalPoints: CriticalPoint[]; alternativeNames: string[] } {
  const rootNode = tree.nodes[tree.rootId];
  if (!rootNode || rootNode.type !== 'decision') {
    return { data: [], criticalPoints: [], alternativeNames: [] };
  }

  const alternativeNames = rootNode.childrenIds.map((id) => tree.nodes[id]?.name || '未命名方案');
  const pointsCount = 51; // P from 0.00 to 1.00 in step of 0.02
  const data: SensitivityPoint[] = [];

  // Get sibling children of chanceNodeId to adjust complementary probabilities
  const chanceNode = tree.nodes[chanceNodeId];
  const siblingBranchIds = chanceNode ? chanceNode.childrenIds.filter((id) => id !== targetChildBranchId) : [];

  for (let i = 0; i < pointsCount; i++) {
    const pTarget = i / (pointsCount - 1);
    const remainingProb = 1 - pTarget;

    // Clone tree
    const tempTree: DecisionTree = JSON.parse(JSON.stringify(tree));
    const tempChanceNode = tempTree.nodes[chanceNodeId];

    if (tempChanceNode && tempTree.nodes[targetChildBranchId]) {
      tempTree.nodes[targetChildBranchId].prob = pTarget;

      // Distribute remaining probability proportionally among siblings
      const currentSiblingSum = siblingBranchIds.reduce(
        (acc, id) => acc + (tree.nodes[id]?.prob || 0),
        0
      );

      siblingBranchIds.forEach((sibId) => {
        if (tempTree.nodes[sibId]) {
          if (currentSiblingSum > 0) {
            tempTree.nodes[sibId].prob = (tree.nodes[sibId].prob / currentSiblingSum) * remainingProb;
          } else {
            tempTree.nodes[sibId].prob = remainingProb / siblingBranchIds.length;
          }
        }
      });
    }

    // Evaluate temp tree
    const evaluated = evaluateDecisionTree(tempTree);
    const point: SensitivityPoint = { prob: Math.round(pTarget * 100) / 100 };

    rootNode.childrenIds.forEach((altId) => {
      const altNode = evaluated.nodes[altId];
      if (altNode) {
        point[altNode.name] = Math.round((altNode.emv || 0) * 100) / 100;
      }
    });

    data.push(point);
  }

  // Find Critical / Intersection Points (Break-even P*)
  const criticalPoints: CriticalPoint[] = [];
  if (alternativeNames.length >= 2) {
    for (let i = 0; i < alternativeNames.length; i++) {
      for (let j = i + 1; j < alternativeNames.length; j++) {
        const nameA = alternativeNames[i];
        const nameB = alternativeNames[j];

        for (let k = 0; k < data.length - 1; k++) {
          const diff1 = data[k][nameA] - data[k][nameB];
          const diff2 = data[k + 1][nameA] - data[k + 1][nameB];

          if (diff1 * diff2 <= 0 && diff1 !== diff2) {
            // Linear interpolation to find precise intersection P*
            const p1 = data[k].prob;
            const p2 = data[k + 1].prob;
            const pStar = p1 + (0 - diff1) * (p2 - p1) / (diff2 - diff1);
            const valStar = data[k][nameA] + (pStar - p1) * (data[k + 1][nameA] - data[k][nameA]) / (p2 - p1);

            const roundedP = Math.round(pStar * 1000) / 10; // percentage with 1 decimal
            const roundedVal = Math.round(valStar * 100) / 100;

            criticalPoints.push({
              prob: Math.round(pStar * 1000) / 1000,
              alternativeA: nameA,
              alternativeB: nameB,
              value: roundedVal,
              description: `当该概率 P = ${roundedP}% 时，【${nameA}】与【${nameB}】期望收益相等 (${roundedVal} 万)。`,
            });
          }
        }
      }
    }
  }

  return { data, criticalPoints, alternativeNames };
}

// Generate Graphviz DOT diagram string
export function generateGraphvizDot(tree: DecisionTree): string {
  let dot = `digraph DecisionTree {\n`;
  dot += `  rankdir=LR;\n`;
  dot += `  node [fontname="Microsoft YaHei, Arial", fontsize=10];\n`;
  dot += `  edge [fontname="Microsoft YaHei, Arial", fontsize=9];\n\n`;

  Object.values(tree.nodes).forEach((node) => {
    let shape = 'box';
    let style = 'filled';
    let fillColor = '#e2e8f0';
    let color = '#475569';

    if (node.type === 'decision') {
      shape = 'box';
      fillColor = '#3b82f6';
      color = '#1d4ed8';
    } else if (node.type === 'chance') {
      shape = 'circle';
      fillColor = '#10b981';
      color = '#047857';
    } else if (node.type === 'terminal') {
      shape = 'triangle';
      fillColor = '#f59e0b';
      color = '#b45309';
    }

    const emvLabel = node.emv !== undefined ? `\\nEMV: ${Math.round(node.emv * 10) / 10}` : '';
    dot += `  "${node.id}" [label="${node.name}${emvLabel}", shape=${shape}, style=${style}, fillcolor="${fillColor}", color="${color}", fontcolor="${node.type === 'terminal' ? '#000' : '#fff'}"];\n`;
  });

  dot += `\n`;

  Object.values(tree.nodes).forEach((node) => {
    node.childrenIds.forEach((childId) => {
      const child = tree.nodes[childId];
      if (!child) return;

      let edgeLabel = child.name;
      if (node.type === 'chance') {
        edgeLabel += ` (P=${child.prob})`;
      }
      if (child.cost) {
        edgeLabel += ` [Cost:${child.cost}]`;
      }

      let edgeStyle = node.isOptimal && child.isOptimal ? 'bold' : 'solid';
      let edgeColor = child.isPruned ? '#cbd5e1' : child.isOptimal ? '#059669' : '#64748b';

      dot += `  "${node.id}" -> "${child.id}" [label="${edgeLabel}", style="${edgeStyle}", color="${edgeColor}"];\n`;
    });
  });

  dot += `}\n`;
  return dot;
}

// Generate Python EMV Solver & Monte Carlo Code
export function generatePythonScript(tree: DecisionTree): string {
  // Convert JS object to valid Python dictionary string with True/False/None
  const rawJson = JSON.stringify(tree, null, 4);
  const pythonDictStr = rawJson
    .replace(/:\s*null/g, ': None')
    .replace(/:\s*true/g, ': True')
    .replace(/:\s*false/g, ': False');

  const code = `"""
风险型决策树实验室 - Python 期望货币价值 (EMV) 与 蒙特卡洛 (Monte Carlo) 模拟引擎
自动由 风险型决策树实验室 (Risk & Management Decision Tree Lab) 生成
可在任意 Python 3 环境下直接运行 (依赖: numpy, matplotlib)
"""

import numpy as np
import matplotlib.pyplot as plt

# 兼容性定义 (防止任何命名冲突)
null = None
true = True
false = False

# 1. 决策树节点数据结构
tree_data = ${pythonDictStr}

def evaluate_node(node_id, nodes):
    node = nodes[node_id]
    children_ids = node.get('childrenIds') or []
    node_cost = node.get('cost') or 0
    
    # 终局节点 (Terminal Node)
    if node.get('type') == 'terminal' or len(children_ids) == 0:
        payoff = node.get('payoff') or 0
        net_payoff = payoff - node_cost
        node['emv'] = net_payoff
        return net_payoff

    # 机会节点 (Chance Node): E = sum(P_i * (V_i - Cost_i)) - Node_Cost
    if node.get('type') == 'chance':
        total_emv = 0.0
        for child_id in children_ids:
            child = nodes[child_id]
            child_emv = evaluate_node(child_id, nodes)
            child_cost = child.get('cost') or 0
            child_prob = child.get('prob') or 0
            total_emv += child_prob * (child_emv - child_cost)
        node['emv'] = total_emv - node_cost
        return node['emv']

    # 决策节点 (Decision Node): max(EMV_i - Cost_i) - Node_Cost
    if node.get('type') == 'decision':
        max_emv = -float('inf')
        best_child_id = None
        for child_id in children_ids:
            child = nodes[child_id]
            child_emv = evaluate_node(child_id, nodes)
            child_cost = child.get('cost') or 0
            net_val = child_emv - child_cost
            if net_val > max_emv:
                max_emv = net_val
                best_child_id = child_id
        
        # 记录最佳路径与剪枝标记
        for child_id in children_ids:
            nodes[child_id]['isOptimal'] = (child_id == best_child_id)
            nodes[child_id]['isPruned'] = (child_id != best_child_id)

        node['emv'] = (max_emv if max_emv != -float('inf') else 0.0) - node_cost
        return node['emv']

    return 0.0

# 2. 执行 Rollback 剪枝计算
root_id = tree_data['rootId']
root_emv = evaluate_node(root_id, tree_data['nodes'])

print("=" * 60)
print(f"【决策树 Rollback 计算完成】")
print(f"全局最优期望货币价值 (EMV): {root_emv:.2f} 万元")
print("=" * 60)

root_node = tree_data['nodes'][root_id]
print("第一级决策方案比较:")
for child_id in (root_node.get('childrenIds') or []):
    child = tree_data['nodes'][child_id]
    status = "[最优选择 ★]" if child.get('isOptimal') else "[已剪枝 X]"
    print(f"  - 方案【{child.get('name', child_id)}】: EMV = {(child.get('emv') or 0):.2f} 万元 | {status}")

# 3. 蒙特卡洛 (Monte Carlo) 风险概率分布模拟 (10,000 次)
def run_monte_carlo(simulations=10000):
    print("\\n正在运行 10,000 次蒙特卡洛风险模拟...")
    np.random.seed(42)
    
    results = {}
    root_children = root_node.get('childrenIds') or []
    for child_id in root_children:
        child = tree_data['nodes'][child_id]
        alt_name = child.get('name', child_id)
        child_cost = child.get('cost') or 0
        
        # 如果子节点是机会节点，根据其概率分布进行采样
        if child.get('type') == 'chance':
            outcomes = []
            probs = []
            leaf_ids = child.get('childrenIds') or []
            for leaf_id in leaf_ids:
                leaf = tree_data['nodes'][leaf_id]
                leaf_payoff = leaf.get('payoff') or 0
                leaf_cost = leaf.get('cost') or 0
                outcomes.append(leaf_payoff - leaf_cost - child_cost)
                probs.append(leaf.get('prob') or 0)
            
            if outcomes:
                probs_arr = np.array(probs, dtype=float)
                prob_sum = np.sum(probs_arr)
                if prob_sum > 0:
                    probs_arr = probs_arr / prob_sum
                else:
                    probs_arr = np.ones(len(outcomes)) / len(outcomes)
                
                # 使用加权概率分布采样
                samples = np.random.choice(outcomes, size=simulations, p=probs_arr)
                results[alt_name] = samples
            else:
                results[alt_name] = np.zeros(simulations)
        else:
            payoff = (child.get('payoff') or 0) - child_cost
            results[alt_name] = np.full(simulations, payoff)

    # 打印风险分布指标
    print("各方案风险分布与极值指标:")
    for name, samples in results.items():
        p_loss = np.mean(samples < 0) * 100
        p95 = np.percentile(samples, 5) # 5% VaR (Value at Risk)
        print(f"方案【{name}】:")
        print(f"  ▸ 均值 EMV: {np.mean(samples):.2f} 万元 | 标准差: {np.std(samples):.2f}")
        print(f"  ▸ 亏损概率 P(Loss < 0): {p_loss:.1f}% | 5% 极值 VaR: {p95:.2f} 万元")

if __name__ == "__main__":
    run_monte_carlo()
`;

  return code;
}
