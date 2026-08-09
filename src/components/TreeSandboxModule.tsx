import React, { useState, useRef, useEffect, useMemo } from 'react';
import { 
  DecisionTree, 
  DecisionTreeNode, 
  NodeType, 
  UtilityConfig 
} from '../types/decisionTree';
import { 
  layoutTree, 
  layoutTreeDagre,
  PositionedNode, 
  validateProbabilities, 
  normalizeNodeProbabilities,
  evaluateDecisionTree,
  generateStepByStepRollback,
  RollbackStep
} from '../utils/treeEngine';
import { 
  Plus, 
  Trash2, 
  Edit3, 
  ZoomIn, 
  ZoomOut, 
  Maximize2, 
  Minimize2,
  AlertTriangle, 
  CheckCircle2, 
  Copy, 
  HelpCircle,
  Square,
  Circle,
  Triangle,
  Settings2,
  ChevronRight,
  ChevronLeft,
  Sparkles,
  GitCommit,
  Route,
  Zap,
  Layers,
  Play,
  Pause,
  RotateCcw,
  FastForward,
  X,
  Workflow
} from 'lucide-react';

interface TreeSandboxModuleProps {
  tree: DecisionTree;
  setTree: React.Dispatch<React.SetStateAction<DecisionTree>>;
  utilityConfig: UtilityConfig;
  setUtilityConfig: React.Dispatch<React.SetStateAction<UtilityConfig>>;
  onOpenAi: () => void;
}

export const TreeSandboxModule: React.FC<TreeSandboxModuleProps> = ({
  tree,
  setTree,
  utilityConfig,
  setUtilityConfig,
  onOpenAi
}) => {
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(tree.rootId);
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 40, y: 40 });
  const [isCanvasExpanded, setIsCanvasExpanded] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  // Drawer / Node edit state
  const [editName, setEditName] = useState<string>('');
  const [editProb, setEditProb] = useState<number>(1);
  const [editPayoff, setEditPayoff] = useState<number>(0);
  const [editCost, setEditCost] = useState<number>(0);
  const [editType, setEditType] = useState<NodeType>('chance');

  // Step-by-Step Solver State
  const [isStepMode, setIsStepMode] = useState<boolean>(false);
  const [currentStepIdx, setCurrentStepIdx] = useState<number>(0);
  const [isPlaying, setIsPlaying] = useState<boolean>(false);
  const [solveNotification, setSolveNotification] = useState<string | null>(null);

  const svgRef = useRef<SVGSVGElement | null>(null);

  // Generate step-by-step rollback steps
  const rollbackSteps = useMemo(() => {
    return generateStepByStepRollback(tree, utilityConfig);
  }, [tree, utilityConfig]);

  // Current active tree snapshot being rendered
  const activeTree = useMemo(() => {
    if (isStepMode && rollbackSteps.length > 0) {
      const clampedIdx = Math.min(Math.max(0, currentStepIdx), rollbackSteps.length - 1);
      return rollbackSteps[clampedIdx].treeSnapshot;
    }
    return tree;
  }, [isStepMode, currentStepIdx, rollbackSteps, tree]);

  // Current active rollback step details
  const currentStep = useMemo(() => {
    if (isStepMode && rollbackSteps.length > 0) {
      const clampedIdx = Math.min(Math.max(0, currentStepIdx), rollbackSteps.length - 1);
      return rollbackSteps[clampedIdx];
    }
    return null;
  }, [isStepMode, currentStepIdx, rollbackSteps]);

  // Compute positions on activeTree
  const { nodes: positionedNodes, width: canvasWidth, height: canvasHeight } = layoutTree(activeTree);

  // Auto Play Timer for Step Mode
  useEffect(() => {
    let interval: any = null;
    if (isStepMode && isPlaying) {
      interval = setInterval(() => {
        setCurrentStepIdx((prev) => {
          if (prev >= rollbackSteps.length - 1) {
            setIsPlaying(false);
            return prev;
          }
          return prev + 1;
        });
      }, 1300);
    }
    return () => {
      if (interval) clearInterval(interval);
    };
  }, [isStepMode, isPlaying, rollbackSteps.length]);

  // Focus step node on step change
  useEffect(() => {
    if (isStepMode && currentStep) {
      setSelectedNodeId(currentStep.nodeId);
    }
  }, [isStepMode, currentStepIdx, currentStep]);

  // Handle Auto Solve
  const handleAutoSolve = () => {
    setIsStepMode(false);
    setIsPlaying(false);
    const evaluated = evaluateDecisionTree(tree, utilityConfig);
    setTree(evaluated);
    setSelectedNodeId(evaluated.rootId);
    const rootEMV = evaluated.nodes[evaluated.rootId]?.emv;
    setSolveNotification(`已成功全自动求解！根节点期望值 EMV: ${rootEMV !== undefined ? rootEMV.toFixed(2) : '0'} 万元`);
    setTimeout(() => setSolveNotification(null), 3500);
  };

  // Handle Dagre Auto Layout
  const handleAutoLayout = () => {
    let updatedTree = tree;
    let modified = false;
    const newNodes = JSON.parse(JSON.stringify(tree.nodes));
    Object.values(newNodes).forEach((n: any) => {
      if (n.collapsed) {
        n.collapsed = false;
        modified = true;
      }
    });

    if (modified) {
      updatedTree = { ...tree, nodes: newNodes };
      setTree(updatedTree);
    }

    const dagreResult = layoutTreeDagre(updatedTree);
    setZoom(dagreResult.optimalZoom);
    setPan(dagreResult.centerPan);

    setSolveNotification('✨ 已完成 Dagre 自动层级排版，优化全树拓扑结构与连线视觉！');
    setTimeout(() => setSolveNotification(null), 3500);
  };

  // Handle Start Step-by-Step Solving
  const handleStartStepSolve = () => {
    if (rollbackSteps.length === 0) return;
    setIsStepMode(true);
    setCurrentStepIdx(0);
    setIsPlaying(true);
    setSolveNotification('进入分步求解模式（自右向左逆向推算）');
    setTimeout(() => setSolveNotification(null), 2500);
  };

  // Calculate full decision branch path for selectedNodeId
  const getSelectedBranchPath = () => {
    if (!selectedNodeId || !activeTree.nodes[selectedNodeId]) {
      return {
        directPathIds: [],
        directPathSet: new Set<string>(),
        descendantSet: new Set<string>(),
        branchNodeSet: new Set<string>(),
        directEdgeSet: new Set<string>(),
        branchEdgeSet: new Set<string>(),
      };
    }

    // Traverse up from selectedNodeId to root
    const directPathIds: string[] = [];
    let curr: string | null = selectedNodeId;
    while (curr && activeTree.nodes[curr]) {
      directPathIds.unshift(curr);
      curr = activeTree.nodes[curr].parentId;
    }

    const directPathSet = new Set(directPathIds);
    const directEdgeSet = new Set<string>();
    for (let i = 0; i < directPathIds.length - 1; i++) {
      directEdgeSet.add(`${directPathIds[i]}-${directPathIds[i + 1]}`);
    }

    // Collect descendants of selectedNodeId
    const descendantSet = new Set<string>();
    const branchEdgeSet = new Set<string>(directEdgeSet);

    function collectDescendants(id: string) {
      const node = activeTree.nodes[id];
      if (!node) return;
      node.childrenIds.forEach((childId) => {
        descendantSet.add(childId);
        branchEdgeSet.add(`${id}-${childId}`);
        collectDescendants(childId);
      });
    }

    collectDescendants(selectedNodeId);

    const branchNodeSet = new Set([...directPathIds, ...Array.from(descendantSet)]);

    return {
      directPathIds,
      directPathSet,
      descendantSet,
      branchNodeSet,
      directEdgeSet,
      branchEdgeSet,
    };
  };

  const {
    directPathIds,
    directPathSet,
    descendantSet,
    branchNodeSet,
    directEdgeSet,
    branchEdgeSet,
  } = getSelectedBranchPath();

  // Sync edit form when selected node changes
  useEffect(() => {
    if (selectedNodeId && tree.nodes[selectedNodeId]) {
      const node = tree.nodes[selectedNodeId];
      setEditName(node.name);
      setEditProb(node.prob || 1);
      setEditPayoff(node.payoff || 0);
      setEditCost(node.cost || 0);
      setEditType(node.type);
    }
  }, [selectedNodeId, tree]);

  // Handle Pan Dragging
  const handleMouseDown = (e: React.MouseEvent) => {
    if (e.button === 0) {
      setIsDragging(true);
      setDragStart({ x: e.clientX - pan.x, y: e.clientY - pan.y });
    }
  };

  const handleMouseMove = (e: React.MouseEvent) => {
    if (isDragging) {
      setPan({ x: e.clientX - dragStart.x, y: e.clientY - dragStart.y });
    }
  };

  const handleMouseUp = () => {
    setIsDragging(false);
  };

  // Node Mutations
  const handleUpdateSelectedNode = () => {
    if (!selectedNodeId || !tree.nodes[selectedNodeId]) return;

    const newTree: DecisionTree = JSON.parse(JSON.stringify(tree));
    const node = newTree.nodes[selectedNodeId];

    node.name = editName;
    node.prob = Number(editProb);
    node.payoff = Number(editPayoff);
    node.cost = Number(editCost);
    node.type = editType;

    // Evaluate tree with updated properties
    setTree(evaluateDecisionTree(newTree, utilityConfig));
  };

  const handleAddChildNode = (childType: NodeType) => {
    if (!selectedNodeId || !tree.nodes[selectedNodeId]) return;

    const parent = tree.nodes[selectedNodeId];
    if (parent.type === 'terminal') {
      alert('终局节点 (Terminal Node) 无法添加子分支。请先将节点类型更改为“决策节点”或“机会节点”。');
      return;
    }

    const newId = 'n-' + Date.now().toString(36) + Math.random().toString(36).substr(2, 4);
    const newTree: DecisionTree = JSON.parse(JSON.stringify(tree));

    const defaultName =
      childType === 'decision'
        ? '新决策选项'
        : childType === 'chance'
        ? '新不确定状态'
        : '新终局损益';

    newTree.nodes[newId] = {
      id: newId,
      name: defaultName,
      type: childType,
      parentId: selectedNodeId,
      childrenIds: [],
      prob: parent.type === 'chance' ? 0.5 : 1,
      payoff: childType === 'terminal' ? 100 : 0,
      cost: 0,
    };

    newTree.nodes[selectedNodeId].childrenIds.push(newId);

    // Auto update tree
    const evaluated = evaluateDecisionTree(newTree, utilityConfig);
    setTree(evaluated);
    setSelectedNodeId(newId);
  };

  const handleDeleteNode = (nodeIdToDelete: string) => {
    if (nodeIdToDelete === tree.rootId) {
      alert('无法删除根节点 (Root Node)。');
      return;
    }

    const newTree: DecisionTree = JSON.parse(JSON.stringify(tree));
    const targetNode = newTree.nodes[nodeIdToDelete];
    if (!targetNode) return;

    // Remove reference from parent
    if (targetNode.parentId && newTree.nodes[targetNode.parentId]) {
      const parent = newTree.nodes[targetNode.parentId];
      parent.childrenIds = parent.childrenIds.filter((id) => id !== nodeIdToDelete);
    }

    // Recursively delete sub-tree
    function removeSubtree(id: string) {
      const n = newTree.nodes[id];
      if (!n) return;
      n.childrenIds.forEach(removeSubtree);
      delete newTree.nodes[id];
    }

    removeSubtree(nodeIdToDelete);

    const evaluated = evaluateDecisionTree(newTree, utilityConfig);
    setTree(evaluated);
    setSelectedNodeId(targetNode.parentId || tree.rootId);
  };

  // Probability Warnings
  const probWarnings = validateProbabilities(tree);
  const selectedNode = selectedNodeId ? tree.nodes[selectedNodeId] : null;
  const selectedParentNode = selectedNode?.parentId ? tree.nodes[selectedNode.parentId] : null;

  return (
    <div className="space-y-4 animate-fadeIn">
      {/* Sandbox Control Header Slice */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-2xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-600 bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200">
            <span className="font-semibold text-slate-800">节点图例:</span>
            <span className="flex items-center gap-1 text-blue-700 font-medium">
              <Square className="w-3 h-3 fill-blue-500 text-blue-600" /> 决策节点 (矩形)
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-emerald-700 font-medium">
              <Circle className="w-3 h-3 fill-emerald-500 text-emerald-600" /> 机会节点 (圆形)
            </span>
            <span className="text-slate-300">•</span>
            <span className="flex items-center gap-1 text-amber-700 font-medium">
              <Triangle className="w-3 h-3 fill-amber-500 text-amber-600" /> 终局节点 (三角形)
            </span>
          </div>

          {/* Utility Selector */}
          <div className="flex items-center gap-2 text-xs">
            <span className="text-slate-500 font-medium">评估函数:</span>
            <select
              value={utilityConfig.type}
              onChange={(e) => {
                const newConfig = { ...utilityConfig, type: e.target.value as any };
                setUtilityConfig(newConfig);
                setTree(evaluateDecisionTree(tree, newConfig));
              }}
              className="px-2.5 py-1 bg-white border border-slate-200 rounded-md text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            >
              <option value="neutral">线性 EMV (风险中性)</option>
              <option value="averse">指数效用 (风险规避)</option>
              <option value="seeking">凸效用 (风险偏好)</option>
            </select>
          </div>
        </div>

        {/* Action Controls & AI Prompt */}
        <div className="flex items-center gap-2">
          {probWarnings.length > 0 && (
            <div className="flex items-center gap-1.5 text-xs text-amber-700 bg-amber-50 border border-amber-200 px-2.5 py-1 rounded-md">
              <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
              <span>{probWarnings.length} 个机会节点概率和 ≠ 100%</span>
            </div>
          )}

          <button
            onClick={onOpenAi}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-purple-700 bg-purple-50 hover:bg-purple-100 border border-purple-200 rounded-md transition-colors"
          >
            <Sparkles className="w-3.5 h-3.5 text-purple-600" />
            AI 深度诊断
          </button>
        </div>
      </div>

      {/* Main Sandbox Canvas & Inspector Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* SVG Interactive Canvas Container - Brightened modern slate canvas with crisp grid */}
        <div className={`${isCanvasExpanded ? 'lg:col-span-12 min-h-[700px]' : 'lg:col-span-8 min-h-[560px]'} transition-all duration-300 bg-slate-800/90 border border-slate-700/80 rounded-xl overflow-hidden relative shadow-md flex flex-col bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:16px_16px]`}>
          {/* Toast Notification */}
          {solveNotification && (
            <div className="absolute top-16 left-1/2 -translate-x-1/2 z-30 bg-slate-900/95 border border-emerald-500/80 text-emerald-300 text-xs font-semibold px-4 py-2.5 rounded-xl shadow-2xl flex items-center gap-2 animate-bounce backdrop-blur">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{solveNotification}</span>
            </div>
          )}

          {/* Canvas Floating Solver Controls (Top-Left) */}
          {!isStepMode ? (
            <div className="absolute top-4 left-4 z-20 flex items-center gap-2 bg-slate-900/90 backdrop-blur border border-slate-700/80 rounded-xl p-1.5 shadow-lg">
              <button
                onClick={handleAutoSolve}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-500 rounded-lg shadow-sm transition-all active:scale-95 cursor-pointer"
                title="一键自动评估全树期望值与最优剪枝路线 (Full Rollback)"
              >
                <Zap className="w-3.5 h-3.5 fill-current text-amber-300" />
                自动求解
              </button>

              <button
                onClick={handleAutoLayout}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-200 bg-sky-950/80 hover:bg-sky-900/90 border border-sky-700/60 rounded-lg transition-all active:scale-95 cursor-pointer"
                title="使用 Dagre 算法对决策树进行自动层级布局与连线优化"
              >
                <Workflow className="w-3.5 h-3.5 text-sky-400" />
                自动排版
              </button>

              <button
                onClick={handleStartStepSolve}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-indigo-200 bg-indigo-950/80 hover:bg-indigo-900/90 border border-indigo-700/60 rounded-lg transition-all active:scale-95 cursor-pointer"
                title="逐步逆向观察叶节点赋值、期望计算与剪枝全过程"
              >
                <Layers className="w-3.5 h-3.5 text-indigo-400" />
                分步求解
              </button>
            </div>
          ) : (
            <div className="absolute top-4 left-4 right-16 sm:right-auto z-20 bg-slate-900/95 backdrop-blur border border-indigo-500/60 rounded-xl p-3 shadow-2xl max-w-md w-full space-y-2 animate-fadeIn">
              {/* Step Title Header */}
              <div className="flex items-center justify-between gap-2 border-b border-slate-800 pb-2">
                <div className="flex items-center gap-2 overflow-hidden">
                  <span className="px-2 py-0.5 rounded-md text-[11px] font-mono font-bold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 shrink-0">
                    步骤 {currentStepIdx + 1} / {rollbackSteps.length}
                  </span>
                  <span className="font-bold text-white text-xs truncate flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full shrink-0 ${
                      currentStep?.nodeType === 'decision' ? 'bg-blue-400' : currentStep?.nodeType === 'chance' ? 'bg-emerald-400' : 'bg-amber-400'
                    }`} />
                    {currentStep?.nodeName}
                  </span>
                </div>

                <button
                  onClick={() => {
                    setIsStepMode(false);
                    setIsPlaying(false);
                  }}
                  className="p-1 hover:bg-slate-800 rounded text-slate-400 hover:text-slate-200 transition-colors shrink-0"
                  title="退出分步求解模式"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step Action Detail & Formula Card */}
              <div className="text-xs bg-slate-950/90 p-2.5 rounded-lg border border-slate-800/80 font-mono text-slate-300 space-y-1">
                <div className="flex justify-between items-center text-[11px] text-indigo-300 font-sans font-semibold">
                  <span>{currentStep?.actionTitle}</span>
                  <span className="font-bold text-emerald-400 font-mono">EMV: {currentStep?.resultValueStr}</span>
                </div>
                <div className="text-slate-400 text-[11px] break-all" title={currentStep?.formulaDetail}>
                  {currentStep?.formulaDetail}
                </div>
              </div>

              {/* Step Navigation Controls */}
              <div className="flex items-center justify-between gap-1 text-xs pt-0.5">
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => {
                      setCurrentStepIdx(0);
                      setIsPlaying(false);
                    }}
                    disabled={currentStepIdx === 0}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-300 rounded text-[11px] flex items-center gap-1 transition-colors"
                    title="重置到第1步"
                  >
                    <RotateCcw className="w-3 h-3" /> 重置
                  </button>

                  <button
                    onClick={() => {
                      setCurrentStepIdx((i) => Math.max(0, i - 1));
                      setIsPlaying(false);
                    }}
                    disabled={currentStepIdx === 0}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded text-[11px] flex items-center gap-0.5 font-medium transition-colors"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> 上一步
                  </button>

                  <button
                    onClick={() => setIsPlaying((p) => !p)}
                    className={`px-2.5 py-1 rounded text-[11px] font-semibold flex items-center gap-1 transition-colors shadow-xs ${
                      isPlaying ? 'bg-amber-600 hover:bg-amber-500 text-white' : 'bg-indigo-600 hover:bg-indigo-500 text-white'
                    }`}
                  >
                    {isPlaying ? <Pause className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3 fill-current" />}
                    {isPlaying ? '暂停' : '播放'}
                  </button>

                  <button
                    onClick={() => {
                      setCurrentStepIdx((i) => Math.min(rollbackSteps.length - 1, i + 1));
                      setIsPlaying(false);
                    }}
                    disabled={currentStepIdx === rollbackSteps.length - 1}
                    className="px-2 py-1 bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-slate-200 rounded text-[11px] flex items-center gap-0.5 font-medium transition-colors"
                  >
                    下一步 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  onClick={() => {
                    setCurrentStepIdx(rollbackSteps.length - 1);
                    setIsPlaying(false);
                  }}
                  disabled={currentStepIdx === rollbackSteps.length - 1}
                  className="px-2 py-1 bg-emerald-600 hover:bg-emerald-500 disabled:opacity-40 text-white rounded text-[11px] flex items-center gap-1 font-semibold transition-colors shadow-xs shrink-0"
                  title="直接完成全树求解"
                >
                  <FastForward className="w-3 h-3" /> 完成
                </button>
              </div>

              {/* Progress Bar */}
              <div className="w-full bg-slate-800 h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-gradient-to-r from-indigo-500 via-sky-400 to-emerald-400 h-full transition-all duration-300"
                  style={{ width: `${((currentStepIdx + 1) / rollbackSteps.length) * 100}%` }}
                />
              </div>
            </div>
          )}

          {/* Canvas View Zoom Controls (Top-Right) */}
          <div className="absolute top-4 right-4 z-20 flex items-center gap-1 bg-slate-800/90 backdrop-blur border border-slate-700 rounded-lg p-1 text-slate-300 shadow-md">
            <button
              onClick={handleAutoLayout}
              className="p-1.5 hover:bg-slate-700 text-sky-400 hover:text-sky-300 rounded transition-colors cursor-pointer"
              title="Dagre 自动层级排版与连线优化"
            >
              <Workflow className="w-4 h-4" />
            </button>
            <span className="w-px h-3.5 bg-slate-700 my-auto mx-0.5" />
            <button
              onClick={() => setZoom((z) => Math.min(z + 0.15, 2.0))}
              className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
              title="放大 Canvas"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => setZoom((z) => Math.max(z - 0.15, 0.4))}
              className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
              title="缩小 Canvas"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 40, y: 40 });
              }}
              className="p-1.5 hover:bg-slate-700 rounded transition-colors cursor-pointer"
              title="复位视图"
            >
              <Maximize2 className="w-4 h-4" />
            </button>
            <span className="w-px h-3.5 bg-slate-700 my-auto mx-0.5" />
            <button
              onClick={() => setIsCanvasExpanded(!isCanvasExpanded)}
              className={`p-1.5 rounded transition-all cursor-pointer flex items-center gap-1.5 text-xs font-semibold ${
                isCanvasExpanded
                  ? 'bg-indigo-600 text-white hover:bg-indigo-500 shadow-sm'
                  : 'bg-slate-700/80 hover:bg-slate-700 text-slate-200'
              }`}
              title={isCanvasExpanded ? '退出全屏模式 (显示属性侧边栏)' : '全屏专注模式 (隐藏侧边栏)'}
            >
              {isCanvasExpanded ? <Minimize2 className="w-4 h-4 text-indigo-200" /> : <Maximize2 className="w-4 h-4 text-indigo-400" />}
              <span className="text-[11px]">{isCanvasExpanded ? '退出全屏' : '全屏专注'}</span>
            </button>
          </div>

          {/* Interactive SVG Render Area */}
          <div
            className="flex-1 cursor-grab active:cursor-grabbing overflow-hidden relative select-none"
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
          >
            <svg
              ref={svgRef}
              width="100%"
              height="100%"
              className="w-full h-full min-h-[560px]"
            >
              <defs>
                <filter id="glow-emerald" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-cyan" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-indigo" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="3" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
                <filter id="glow-purple" x="-30%" y="-30%" width="160%" height="160%">
                  <feGaussianBlur stdDeviation="4" result="blur" />
                  <feComposite in="SourceGraphic" in2="blur" operator="over" />
                </filter>
              </defs>

              <g transform={`translate(${pan.x}, ${pan.y}) scale(${zoom})`}>
                {/* Branch Connector Lines */}
                {Object.values(positionedNodes).map((node) => {
                  return node.childrenIds.map((childId) => {
                    const child = positionedNodes[childId];
                    if (!child) return null;

                    const edgeKey = `${node.id}-${child.id}`;
                    const isDirectEdge = directEdgeSet.has(edgeKey);
                    const isBranchEdge = branchEdgeSet.has(edgeKey);
                    const isHoveredEdge = hoveredNodeId === node.id || hoveredNodeId === child.id;
                    const isOptimalEdge = node.isOptimal && child.isOptimal;
                    const isPrunedEdge = child.isPruned;

                    const startX = node.x + 20;
                    const startY = node.y;
                    const endX = child.x - 20;
                    const endY = child.y;

                    // Smooth Bezier Curve Path
                    const midX = (startX + endX) / 2;
                    const pathD = `M ${startX} ${startY} C ${midX} ${startY}, ${midX} ${endY}, ${endX} ${endY}`;

                    let strokeColor = isOptimalEdge ? '#10b981' : isPrunedEdge ? '#475569' : '#64748b';
                    let strokeWidth = isOptimalEdge ? 3.5 : isPrunedEdge ? 1.5 : 2;
                    let opacity = isPrunedEdge ? 0.45 : 1;
                    let filter = isOptimalEdge ? 'url(#glow-emerald)' : 'none';

                    if (selectedNodeId) {
                      if (isDirectEdge) {
                        strokeColor = '#38bdf8';
                        strokeWidth = 4.5;
                        opacity = 1;
                        filter = 'url(#glow-cyan)';
                      } else if (isBranchEdge) {
                        strokeColor = '#818cf8';
                        strokeWidth = 3;
                        opacity = 0.9;
                        filter = 'url(#glow-indigo)';
                      } else {
                        opacity = 0.18;
                      }
                    }

                    if (isHoveredEdge) {
                      strokeColor = '#c084fc';
                      strokeWidth = Math.max(strokeWidth, 3.5);
                      opacity = Math.max(opacity, 0.9);
                      filter = 'url(#glow-purple)';
                    }

                    return (
                      <g key={edgeKey}>
                        {/* Line */}
                        <path
                          d={pathD}
                          fill="none"
                          stroke={strokeColor}
                          strokeWidth={strokeWidth}
                          strokeDasharray={isPrunedEdge ? '4 4' : 'none'}
                          opacity={opacity}
                          filter={filter}
                          className="transition-all duration-300"
                        />

                        {/* Pruned Red Cross */}
                        {isPrunedEdge && (
                          <g transform={`translate(${midX}, ${(startY + endY) / 2})`}>
                            <circle r="8" fill="#ef4444" opacity={opacity > 0.3 ? 0.8 : 0.3} />
                            <path d="M-3 -3 L3 3 M3 -3 L-3 3" stroke="#fff" strokeWidth="1.5" opacity={opacity > 0.3 ? 1 : 0.4} />
                          </g>
                        )}

                        {/* Edge Label (Probability & Branch Name) */}
                        <g transform={`translate(${midX}, ${(startY + endY) / 2 - 12})`} opacity={opacity}>
                          <rect
                            x="-45"
                            y="-10"
                            width="90"
                            height="18"
                            rx="4"
                            fill="#0f172a"
                            fillOpacity="0.85"
                            stroke={isDirectEdge ? '#38bdf8' : isHoveredEdge ? '#c084fc' : '#334155'}
                            strokeWidth="1"
                          />
                          <text
                            textAnchor="middle"
                            y="2"
                            fill={isDirectEdge ? '#38bdf8' : isOptimalEdge ? '#34d399' : '#94a3b8'}
                            fontSize="10"
                            fontWeight={isOptimalEdge || isDirectEdge ? 'bold' : 'normal'}
                          >
                            {node.type === 'chance' ? `P=${child.prob}` : child.name}
                            {child.cost > 0 ? ` (-${child.cost}万)` : ''}
                          </text>
                        </g>
                      </g>
                    );
                  });
                })}

                {/* Node Rendering Elements */}
                {Object.values(positionedNodes).map((node) => {
                  const isSelected = selectedNodeId === node.id;
                  const isHovered = hoveredNodeId === node.id;
                  const isInDirectPath = directPathSet.has(node.id);
                  const isInBranch = branchNodeSet.has(node.id);
                  const isOptimal = node.isOptimal;

                  let nodeOpacity = 1;
                  if (selectedNodeId) {
                    nodeOpacity = isInBranch ? 1 : 0.35;
                  }

                  const scale = isHovered ? 1.18 : isSelected ? 1.08 : 1;

                  return (
                    <g
                      key={node.id}
                      transform={`translate(${node.x}, ${node.y}) scale(${scale})`}
                      style={{
                        transition: 'transform 0.22s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.22s ease',
                        opacity: nodeOpacity,
                      }}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedNodeId(node.id);
                      }}
                      onMouseEnter={() => setHoveredNodeId(node.id)}
                      onMouseLeave={() => setHoveredNodeId(null)}
                      className="cursor-pointer"
                    >
                      {/* Hover Pulse Halo */}
                      {isHovered && (
                        <circle
                          r="36"
                          fill="none"
                          stroke="#c084fc"
                          strokeWidth="2.5"
                          className="animate-ping opacity-35"
                        />
                      )}

                      {/* Selected Node Pulsing Outer Ring */}
                      {isSelected && (
                        <>
                          <circle
                            r="35"
                            fill="none"
                            stroke="#38bdf8"
                            strokeWidth="3"
                            strokeDasharray="4 2"
                            filter="url(#glow-cyan)"
                            className="animate-spin-slow opacity-90"
                          />
                          <circle r="40" fill="none" stroke="#38bdf8" strokeWidth="1" opacity="0.4" />
                        </>
                      )}

                      {/* Direct Path Ancestor Halo Ring */}
                      {!isSelected && isInDirectPath && (
                        <circle
                          r="31"
                          fill="none"
                          stroke="#38bdf8"
                          strokeWidth="2.5"
                          strokeDasharray="3 3"
                          filter="url(#glow-cyan)"
                          opacity="0.85"
                        />
                      )}

                      {/* Decision Node (Square/Box) */}
                      {node.type === 'decision' && (
                        <rect
                          x="-22"
                          y="-22"
                          width="44"
                          height="44"
                          rx="6"
                          fill={isOptimal ? '#1d4ed8' : '#3b82f6'}
                          stroke={isSelected || isHovered ? '#38bdf8' : isOptimal ? '#60a5fa' : '#1e40af'}
                          strokeWidth={isSelected || isOptimal ? '3' : '2'}
                          className="shadow-lg"
                        />
                      )}

                      {/* Chance Node (Circle) */}
                      {node.type === 'chance' && (
                        <circle
                          r="22"
                          fill={isOptimal ? '#047857' : '#10b981'}
                          stroke={isSelected || isHovered ? '#38bdf8' : isOptimal ? '#34d399' : '#065f46'}
                          strokeWidth={isSelected || isOptimal ? '3' : '2'}
                          className="shadow-lg"
                        />
                      )}

                      {/* Terminal Node (Triangle) */}
                      {node.type === 'terminal' && (
                        <polygon
                          points="0,-22 22,18 -22,18"
                          fill={isOptimal ? '#d97706' : '#f59e0b'}
                          stroke={isSelected || isHovered ? '#38bdf8' : isOptimal ? '#fbbf24' : '#92400e'}
                          strokeWidth={isSelected || isOptimal ? '3' : '2'}
                        />
                      )}

                      {/* Node Label Text Inside */}
                      <text
                        textAnchor="middle"
                        y="4"
                        fill="#ffffff"
                        fontSize="11"
                        fontWeight="bold"
                      >
                        {node.type === 'decision' ? 'D' : node.type === 'chance' ? 'C' : 'T'}
                      </text>

                      {/* Node Title Header Outside Top */}
                      <text
                        textAnchor="middle"
                        y="-30"
                        fill={isSelected ? '#38bdf8' : isHovered ? '#e9d5ff' : '#f1f5f9'}
                        fontSize="12"
                        fontWeight="bold"
                      >
                        {node.name}
                      </text>

                      {/* Calculated EMV Badge Outside Bottom */}
                      <g transform="translate(0, 36)">
                        <rect
                          x="-45"
                          y="-10"
                          width="90"
                          height="20"
                          rx="10"
                          fill={node.emv! >= 0 ? '#064e3b' : '#7f1d1d'}
                          stroke={node.emv! >= 0 ? '#059669' : '#dc2626'}
                          strokeWidth="1"
                        />
                        <text
                          textAnchor="middle"
                          y="3"
                          fill={node.emv! >= 0 ? '#6ee7b7' : '#fca5a5'}
                          fontSize="10"
                          fontWeight="bold"
                          fontFamily="monospace"
                        >
                          EMV: {node.emv !== undefined ? Math.round(node.emv * 10) / 10 : '-'}万
                        </text>
                      </g>

                      {/* Interactive Hover Tooltip Card */}
                      {isHovered && (
                        <g transform="translate(0, -78)" className="pointer-events-none">
                          <rect
                            x="-70"
                            y="-26"
                            width="140"
                            height="46"
                            rx="8"
                            fill="#0f172a"
                            fillOpacity="0.95"
                            stroke="#c084fc"
                            strokeWidth="1.5"
                            filter="url(#glow-purple)"
                          />
                          <text textAnchor="middle" y="-12" fill="#f3e8ff" fontSize="11" fontWeight="bold">
                            {node.name}
                          </text>
                          <text textAnchor="middle" y="4" fill="#cbd5e1" fontSize="9">
                            {node.type === 'decision' ? '决策节点' : node.type === 'chance' ? '机会节点' : '终局节点'} | EMV: {node.emv !== undefined ? Math.round(node.emv * 10) / 10 : '-'}万
                          </text>
                          <text textAnchor="middle" y="15" fill={isOptimal ? '#34d399' : '#f87171'} fontSize="9" fontWeight="medium">
                            {isOptimal ? '★ 最优解路线节点' : node.isPruned ? '✕ 已经被剪枝/非最优' : '点击聚焦完整决策分支'}
                          </text>
                        </g>
                      )}
                    </g>
                  );
                })}
              </g>
            </svg>
          </div>

          {/* Selected Branch Path Banner / Breadcrumbs */}
          {selectedNode && directPathIds.length > 0 && (
            <div className="bg-slate-900 border-t border-slate-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 text-xs z-10">
              <div className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5 max-w-full">
                <span className="text-slate-400 font-semibold whitespace-nowrap flex items-center gap-1.5 shrink-0">
                  <Route className="w-4 h-4 text-sky-400" />
                  选中决策路径:
                </span>
                {directPathIds.map((pathId, idx) => {
                  const pathNode = tree.nodes[pathId];
                  if (!pathNode) return null;
                  const isCurrent = pathId === selectedNodeId;
                  return (
                    <React.Fragment key={pathId}>
                      {idx > 0 && <ChevronRight className="w-3.5 h-3.5 text-slate-600 shrink-0" />}
                      <button
                        onClick={() => setSelectedNodeId(pathId)}
                        className={`px-2.5 py-1 rounded-lg transition-all whitespace-nowrap flex items-center gap-1.5 ${
                          isCurrent
                            ? 'bg-sky-500/20 text-sky-300 border border-sky-400/40 font-bold shadow-xs'
                            : 'bg-slate-800 text-slate-300 hover:bg-slate-700 hover:text-white border border-slate-700/60'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${
                          pathNode.type === 'decision' ? 'bg-blue-400' : pathNode.type === 'chance' ? 'bg-emerald-400' : 'bg-amber-400'
                        }`} />
                        {pathNode.name}
                      </button>
                    </React.Fragment>
                  );
                })}
              </div>

              {/* Quick Path Summary Stat */}
              <div className="flex items-center gap-3 shrink-0 text-slate-300 font-mono text-[11px] self-end sm:self-auto">
                <div className="bg-slate-800 px-3 py-1.5 rounded-lg border border-slate-700/80 flex items-center gap-2">
                  <span className="text-slate-400 font-sans">路径节点期望值:</span>
                  <span className={`font-bold text-xs ${selectedNode.emv! >= 0 ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {selectedNode.emv !== undefined ? `${selectedNode.emv.toFixed(2)} 万元` : '-'}
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Node Inspector & Tree Editor Sidebar */}
        {!isCanvasExpanded && (
          <div className="lg:col-span-4 bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Settings2 className="w-4 h-4 text-emerald-600" /> 节点属性与结构编辑器
              </h3>
              {selectedNode && (
                <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-500">
                  ID: {selectedNode.id}
                </span>
              )}
            </div>

            {selectedNode ? (
              <div className="space-y-4">
                {/* Node Name */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">节点名称 / 描述</label>
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={handleUpdateSelectedNode}
                    className="w-full px-3 py-1.5 border border-slate-200 rounded-md text-xs focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>

                {/* Node Type */}
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">节点类型</label>
                  <div className="grid grid-cols-3 gap-1.5 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setEditType('decision');
                        setTimeout(handleUpdateSelectedNode, 0);
                      }}
                      className={`py-1.5 px-2 rounded border text-center font-medium transition-colors ${
                        editType === 'decision'
                          ? 'bg-blue-50 border-blue-500 text-blue-700 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      决策 (矩形)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditType('chance');
                        setTimeout(handleUpdateSelectedNode, 0);
                      }}
                      className={`py-1.5 px-2 rounded border text-center font-medium transition-colors ${
                        editType === 'chance'
                          ? 'bg-emerald-50 border-emerald-500 text-emerald-700 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      机会 (圆形)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditType('terminal');
                        setTimeout(handleUpdateSelectedNode, 0);
                      }}
                      className={`py-1.5 px-2 rounded border text-center font-medium transition-colors ${
                        editType === 'terminal'
                          ? 'bg-amber-50 border-amber-500 text-amber-700 font-bold'
                          : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                      }`}
                    >
                      终局 (三角形)
                    </button>
                  </div>
                </div>

                {/* Probability & Payoff */}
                <div className="grid grid-cols-2 gap-3">
                  {selectedParentNode?.type === 'chance' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        分支发生概率 Pᵢ
                      </label>
                      <input
                        type="number"
                        step="0.05"
                        min="0"
                        max="1"
                        value={editProb}
                        onChange={(e) => setEditProb(parseFloat(e.target.value) || 0)}
                        onBlur={handleUpdateSelectedNode}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-md text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}

                  {selectedNode.type === 'terminal' && (
                    <div>
                      <label className="block text-xs font-semibold text-slate-700 mb-1">
                        终局损益值 Vᵢ (万元)
                      </label>
                      <input
                        type="number"
                        value={editPayoff}
                        onChange={(e) => setEditPayoff(parseFloat(e.target.value) || 0)}
                        onBlur={handleUpdateSelectedNode}
                        className="w-full px-3 py-1.5 border border-slate-200 rounded-md text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      分支固定成本 (万元)
                    </label>
                    <input
                      type="number"
                      value={editCost}
                      onChange={(e) => setEditCost(parseFloat(e.target.value) || 0)}
                      onBlur={handleUpdateSelectedNode}
                      className="w-full px-3 py-1.5 border border-slate-200 rounded-md text-xs font-mono focus:ring-2 focus:ring-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                {/* Add Child Buttons */}
                {selectedNode.type !== 'terminal' && (
                  <div className="border-t border-slate-100 pt-3 space-y-2">
                    <span className="block text-xs font-semibold text-slate-700">为此节点添加子分支：</span>
                    <div className="grid grid-cols-3 gap-2">
                      <button
                        onClick={() => handleAddChildNode('decision')}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-xs text-slate-700 transition-colors"
                      >
                        <Plus className="w-3 h-3 text-blue-600" /> + 决策分支
                      </button>
                      <button
                        onClick={() => handleAddChildNode('chance')}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-xs text-slate-700 transition-colors"
                      >
                        <Plus className="w-3 h-3 text-emerald-600" /> + 机会分支
                      </button>
                      <button
                        onClick={() => handleAddChildNode('terminal')}
                        className="inline-flex items-center justify-center gap-1 py-1.5 px-2 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded text-xs text-slate-700 transition-colors"
                      >
                        <Plus className="w-3 h-3 text-amber-600" /> + 终局分支
                      </button>
                    </div>
                  </div>
                )}

                {/* Normalize Probability Button for Chance Nodes */}
                {selectedNode.type === 'chance' && selectedNode.childrenIds.length > 0 && (
                  <div className="bg-emerald-50/60 border border-emerald-200 rounded-lg p-3 flex items-center justify-between text-xs text-emerald-800">
                    <span>归一化此节点子分支概率 (∑ Pᵢ = 1)</span>
                    <button
                      onClick={() => setTree(normalizeNodeProbabilities(tree, selectedNode.id))}
                      className="px-2.5 py-1 bg-emerald-600 text-white rounded text-[11px] font-medium hover:bg-emerald-500 transition-colors"
                    >
                      一键归一化
                    </button>
                  </div>
                )}

                {/* Delete Node */}
                {selectedNode.id !== tree.rootId && (
                  <div className="border-t border-slate-100 pt-3">
                    <button
                      onClick={() => handleDeleteNode(selectedNode.id)}
                      className="w-full inline-flex items-center justify-center gap-1.5 py-1.5 px-3 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-md text-xs font-medium transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> 删除此节点及其子树
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-8 text-xs text-slate-400">请在左侧 Canvas 中点击任意节点进行查看与编辑。</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
