import React, { useState, useEffect, useRef } from 'react';
import { DecisionTree, UtilityConfig, AiDiagnosisResult } from '../types/decisionTree';
import { 
  Sparkles, 
  AlertOctagon, 
  CheckCircle2, 
  ShieldAlert, 
  Activity, 
  FileText,
  Loader2,
  Sliders,
  Send,
  Settings2,
  Key,
  Eye,
  EyeOff,
  Cpu,
  X,
  Check,
  AlertTriangle,
  MessageSquare,
  Bot,
  User,
  Copy,
  RotateCcw,
  Trash2,
  HelpCircle,
  Lightbulb,
  CornerDownLeft
} from 'lucide-react';

interface AiDiagnosisModuleProps {
  tree: DecisionTree;
  utilityConfig: UtilityConfig;
}

interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export const AiDiagnosisModule: React.FC<AiDiagnosisModuleProps> = ({ tree, utilityConfig }) => {
  const [riskPref, setRiskPref] = useState<string>('风险规避 (Risk Averse)');
  const [customPrompt, setCustomPrompt] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<AiDiagnosisResult | null>(null);

  // AI Model Settings State
  const [apiKey, setApiKey] = useState<string>('');
  const [selectedModel, setSelectedModel] = useState<string>('gemini-3.6-flash');
  const [isSettingsOpen, setIsSettingsOpen] = useState<boolean>(false);
  const [showApiKey, setShowApiKey] = useState<boolean>(false);
  const [keyNotice, setKeyNotice] = useState<string | null>(null);

  // Q&A Chat Dialog State
  const [chatMessages, setChatMessages] = useState<ChatMessage[]>([]);
  const [chatInput, setChatInput] = useState<string>('');
  const [chatLoading, setChatLoading] = useState<boolean>(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const chatBottomRef = useRef<HTMLDivElement>(null);

  // Load API Key & Model choice from localStorage on mount
  useEffect(() => {
    const savedKey = localStorage.getItem('ai_studio_api_key') || '';
    const savedModel = localStorage.getItem('ai_studio_model') || 'gemini-3.6-flash';
    if (savedKey) setApiKey(savedKey);
    if (savedModel) setSelectedModel(savedModel);

    // Initial Welcome Message
    setChatMessages([
      {
        id: 'welcome',
        role: 'assistant',
        content: `你好！我是大模型风险与决策专家助手。已实时同步当前决策树数据【${tree.title || '当前决策树'}】（包含 ${tree.nodes.length} 个节点）。

你可以随时向我提出任何关于该决策树模型的问题，例如：
• **推荐方案分析**：为什么系统优先推荐某个分支路径？
• **极端黑天鹅评估**：恶化状态下可能的极端亏损与退路？
• **敏感性分析启示**：参数改变如何影响临界点 $P^*$？
• **风险对冲对策**：在风险规避态度下有何具体的商业保险与期权对冲措施？`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  }, [tree.title, tree.nodes.length]);

  // Auto-scroll chat to bottom
  useEffect(() => {
    chatBottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatMessages, chatLoading]);

  // Save Settings Modal Handler
  const handleSaveSettings = () => {
    const trimmedKey = apiKey.trim();
    localStorage.setItem('ai_studio_api_key', trimmedKey);
    localStorage.setItem('ai_studio_model', selectedModel);
    setKeyNotice(null);
    setIsSettingsOpen(false);
  };

  const handleRunDiagnosis = async () => {
    const activeKey = apiKey.trim() || localStorage.getItem('ai_studio_api_key') || '';
    
    // Strict requirement check: Must enter API Key before execution
    if (!activeKey) {
      setKeyNotice('所有大模型调用必须在设置中输入 API-Key 后才能发起诊断！');
      setIsSettingsOpen(true);
      return;
    }

    setLoading(true);
    setError(null);

    const prompt = `
你是一位顶级高级管理决策与风险建模专家（Management Risk & Decision Science Specialist）。
请针对用户提交的风险决策树数据与风险偏好模式进行深度诊断与黑天鹅风险评估。

【决策树数据】:
${JSON.stringify(tree, null, 2)}

【决策者风险偏好】: ${riskPref || "中性 (Risk Neutral)"}
【效用函数类型】: ${utilityConfig.type || "线性 (Linear EMV)"}
${customPrompt ? `【用户特别关注的决策维度】: ${customPrompt}` : ""}

请以严格的 JSON 格式输出深度诊断结果，包含以下字段：
1. "riskProfile": 字符串，决策者的风险偏好诊断与特征概括。
2. "optimalStrategyAnalysis": 字符串，最优决策路径的战略合理性评估与潜在优势。
3. "blackSwanRisks": 字符串数组，识别出的尾部风险、极端亏损或可能导致项目/企业破产的黑天鹅分支，以及触发概率评估。
4. "utilityVsEmvComparison": 字符串，期望货币价值(EMV)与风险效用值(Utility)之间的决策分歧分析（如果有）。
5. "criticalVariablesToWatch": 字符串数组，管理层在执行方案过程中必须严密监控的 3-5 个关键自然状态或概率指标。
6. "executiveRecommendations": 字符串数组，3-4 条高管层风险对冲与策略优化建议。

只返回合法 JSON，不要包含 Markdown 格式标记或多余注释。
`;

    try {
      let parsedData: AiDiagnosisResult | null = null;

      // Primary Attempt: Backend API route
      try {
        const res = await fetch('/api/diagnose', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            treeData: tree,
            riskPreference: riskPref,
            utilityType: utilityConfig.type,
            customPrompt: customPrompt,
            apiKey: activeKey,
            selectedModel: selectedModel,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.diagnosis) {
            parsedData = data.diagnosis;
          }
        }
      } catch (e) {
        // Fallback to direct client browser fetch for GitHub Pages / Netlify static deployments
      }

      // Client Browser Fetch Fallback
      if (!parsedData) {
        if (selectedModel === 'deepseek-v4-pro') {
          const res = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`,
            },
            body: JSON.stringify({
              model: 'deepseek-chat',
              messages: [
                { role: 'system', content: 'You are a Risk & Decision Science Specialist. Return strictly valid JSON object.' },
                { role: 'user', content: prompt },
              ],
              response_format: { type: 'json_object' },
            }),
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error?.message || `DeepSeek API 调用失败 (Status: ${res.status})，请检查 API-Key 是否正确。`);
          }

          const data = await res.json();
          const rawText = data.choices?.[0]?.message?.content || '{}';
          parsedData = JSON.parse(rawText);
        } else {
          const targetGeminiModel = selectedModel.includes('gemini') ? 'gemini-2.5-flash' : selectedModel;
          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${targetGeminiModel}:generateContent?key=${activeKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: 'application/json' },
            }),
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error?.message || `Gemini API 调用失败 (Status: ${res.status})，请检查 API-Key 是否有效。`);
          }

          const data = await res.json();
          const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text || '{}';
          parsedData = JSON.parse(rawText);
        }
      }

      if (parsedData) {
        setResult(parsedData);
        // Auto add diagnosis notice into Q&A conversation
        const diagNoticeMsg: ChatMessage = {
          id: Date.now().toString(),
          role: 'assistant',
          content: `📊 **【AI 风险深度诊断已完成】**\n\n• **决策者画像**: ${parsedData.riskProfile}\n• **推荐优势**: ${parsedData.optimalStrategyAnalysis}\n• **核心关注指标**: ${parsedData.criticalVariablesToWatch.join('、')}\n\n如有具体细节疑问，请在下方直接提问！`,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
        };
        setChatMessages(prev => [...prev, diagNoticeMsg]);
      } else {
        throw new Error('未能从 AI 模型获取合法响应，请检查 API-Key 或稍后重试。');
      }
    } catch (err: any) {
      setError(err?.message || '网络连接或 AI 诊断请求失败，请检查 API-Key 或网络。');
    } finally {
      setLoading(false);
    }
  };

  // Send Message to Large Model Q&A Chat
  const handleSendMessage = async (customText?: string) => {
    const textToSend = customText || chatInput;
    if (!textToSend.trim() || chatLoading) return;

    const activeKey = apiKey.trim() || localStorage.getItem('ai_studio_api_key') || '';
    if (!activeKey) {
      setKeyNotice('发起大模型对话问答前，请先在设置中配置 API-Key！');
      setIsSettingsOpen(true);
      return;
    }

    const userMsg: ChatMessage = {
      id: Date.now().toString(),
      role: 'user',
      content: textToSend,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    const updatedMessages = [...chatMessages, userMsg];
    setChatMessages(updatedMessages);
    if (!customText) setChatInput('');
    setChatLoading(true);

    try {
      let replyText = '';

      // Primary Attempt: Backend API route
      try {
        const res = await fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: updatedMessages,
            treeData: tree,
            riskPreference: riskPref,
            utilityType: utilityConfig.type,
            apiKey: activeKey,
            selectedModel: selectedModel,
          }),
        });

        if (res.ok) {
          const data = await res.json();
          if (data.success && data.reply) {
            replyText = data.reply;
          }
        }
      } catch (e) {
        // Fallback to client fetch
      }

      // Client Browser Fetch Fallback
      if (!replyText) {
        const systemInstruction = `
你是一位精通高级管理决策学、风险管理、概率图模型与决策树 Rollback 分析的 AI 咨询专家（Executive Risk & Decision Science Advisor）。
用户正向你咨询当前风险决策模型的战略分析、概率敏感性、黑天鹅对冲或方案选择问题。

【当前决策树模型结构与上下文】:
${JSON.stringify(tree, null, 2)}

【决策者偏好与配置】:
- 风险偏好: ${riskPref || "未指定"}
- 效用函数类型: ${utilityConfig.type || "线性 (EMV)"}

回答要求:
1. 用专业、清晰、富有高管洞察力（Executive Insights）的语言回答用户的提问。
2. 结合提供的决策树节点名称、期望货币价值 (EMV)、概率与投入成本进行针对性推算与剖析。
3. 如果涉及风险控制，请给出具体的对冲策略或监控触发点。
4. 语言使用中文，逻辑严谨，结构清晰，使用清晰换行与 Markdown 列表。
`;

        if (selectedModel === 'deepseek-v4-pro') {
          const formattedMessages = [
            { role: 'system', content: systemInstruction },
            ...updatedMessages.map(m => ({
              role: m.role === 'user' ? 'user' : 'assistant',
              content: m.content,
            })),
          ];

          const dsRes = await fetch('https://api.deepseek.com/chat/completions', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${activeKey}`,
            },
            body: JSON.stringify({
              model: 'deepseek-chat',
              messages: formattedMessages,
            }),
          });

          if (!dsRes.ok) {
            const errData = await dsRes.json().catch(() => ({}));
            throw new Error(errData.error?.message || `DeepSeek API 调用失败 (Status: ${dsRes.status})`);
          }

          const dsData = await dsRes.json();
          replyText = dsData.choices?.[0]?.message?.content || '';
        } else {
          const targetGeminiModel = selectedModel.includes('gemini') ? 'gemini-2.5-flash' : selectedModel;
          const promptContext = `${systemInstruction}\n\n【对话历史】:\n${updatedMessages.map(m => `${m.role === 'user' ? '用户' : 'AI专家'}: ${m.content}`).join('\n')}\nAI专家:`;

          const res = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${targetGeminiModel}:generateContent?key=${activeKey}`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: promptContext }] }],
            }),
          });

          if (!res.ok) {
            const errData = await res.json().catch(() => ({}));
            throw new Error(errData.error?.message || `Gemini API 调用失败 (Status: ${res.status})`);
          }

          const data = await res.json();
          replyText = data.candidates?.[0]?.content?.parts?.[0]?.text || '';
        }
      }

      if (replyText) {
        const assistantMsg: ChatMessage = {
          id: (Date.now() + 1).toString(),
          role: 'assistant',
          content: replyText,
          timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        };
        setChatMessages(prev => [...prev, assistantMsg]);
      }
    } catch (err: any) {
      const errorMsg: ChatMessage = {
        id: (Date.now() + 1).toString(),
        role: 'assistant',
        content: `⚠️ 回答生成过程中出错: ${err?.message || '网络连接或 API-Key 校验失败。'}`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setChatMessages(prev => [...prev, errorMsg]);
    } finally {
      setChatLoading(false);
    }
  };

  const handleCopyMessage = (id: string, content: string) => {
    navigator.clipboard.writeText(content);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleClearChat = () => {
    setChatMessages([
      {
        id: 'reset',
        role: 'assistant',
        content: `对话历史已重置。我已重新加载当前决策树【${tree.title || '当前决策树'}】最新的节点与概率上下文。请问有什么可以帮助您？`,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      }
    ]);
  };

  return (
    <div className="space-y-6 animate-fadeIn">
      {/* Header Slice with Gear Settings Icon */}
      <div className="bg-indigo-900 border border-indigo-800 text-slate-100 rounded-xl p-6 shadow-sm relative overflow-hidden">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
              <Sparkles className="w-3.5 h-3.5 text-indigo-300" /> AI 风险偏好与黑天鹅诊断 ({selectedModel})
            </span>
            <h2 className="text-xl font-bold text-white pt-1">
              基于 AI 智能体的大模型决策风险诊断与黑天鹅 (Black Swan) 极值预警
            </h2>
            <p className="text-xs text-indigo-200/80">
              整合大模型高阶推理能力，深度剖析当前决策树拓扑。识别可能被传统 EMV 掩盖的低概率极值破产风险，支持实时 AI 对话交互。
            </p>
          </div>

          {/* Gear Settings Button */}
          <button
            onClick={() => setIsSettingsOpen(true)}
            className="p-2.5 bg-indigo-800/90 hover:bg-indigo-700/90 text-indigo-200 hover:text-white rounded-xl border border-indigo-700/80 shadow-md transition-all active:scale-95 shrink-0 flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            title="配置大模型 API-Key 与模型引擎"
          >
            <Settings2 className="w-4 h-4 text-amber-300 animate-pulse" />
            <span>大模型设置</span>
          </button>
        </div>
      </div>

      {/* Settings Modal Dialog */}
      {isSettingsOpen && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-4 animate-fadeIn">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-5 text-slate-100 relative">
            {/* Modal Header */}
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div className="flex items-center gap-2">
                <Settings2 className="w-5 h-5 text-amber-400" />
                <h3 className="text-base font-bold text-white">AI 大模型参数与 API-Key 密钥设置</h3>
              </div>
              <button
                onClick={() => setIsSettingsOpen(false)}
                className="p-1 hover:bg-slate-800 rounded-lg text-slate-400 hover:text-slate-200 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Warning Alert if Key Missing */}
            {keyNotice && (
              <div className="p-3 bg-amber-500/10 border border-amber-500/30 rounded-xl text-amber-300 text-xs flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
                <span>{keyNotice}</span>
              </div>
            )}

            {/* Input 1: API-Key */}
            <div className="space-y-1.5">
              <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Key className="w-3.5 h-3.5 text-indigo-400" /> 1. 手工输入 API-Key (Required):
              </label>
              <div className="relative">
                <input
                  type={showApiKey ? 'text' : 'password'}
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  placeholder="请输入您的 API Key (例如: AIzaSy... 或 sk-...)"
                  className="w-full px-3.5 py-2.5 bg-slate-950 border border-slate-700 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 font-mono pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowApiKey(!showApiKey)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-200"
                >
                  {showApiKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                密钥将本地保存在浏览器的 localStorage 中，供页面部署调用使用。
              </p>
            </div>

            {/* Input 2: Choose Model */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                <Cpu className="w-3.5 h-3.5 text-sky-400" /> 2. 选择调用的 AI 大模型 (Model Engine):
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedModel('gemini-3.6-flash')}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    selectedModel === 'gemini-3.6-flash'
                      ? 'bg-indigo-950/80 border-indigo-500 text-indigo-100 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="font-bold text-xs">gemini-3.6-flash</span>
                    {selectedModel === 'gemini-3.6-flash' && <Check className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <span className="text-[10px] text-slate-400">Google Gemini 极速多模态大模型</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedModel('deepseek-v4-pro')}
                  className={`p-3 rounded-xl border text-left transition-all flex flex-col justify-between ${
                    selectedModel === 'deepseek-v4-pro'
                      ? 'bg-indigo-950/80 border-indigo-500 text-indigo-100 shadow-sm'
                      : 'bg-slate-950 border-slate-800 text-slate-400 hover:border-slate-700'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="font-bold text-xs">deepseek-v4-pro</span>
                    {selectedModel === 'deepseek-v4-pro' && <Check className="w-4 h-4 text-indigo-400" />}
                  </div>
                  <span className="text-[10px] text-slate-400">DeepSeek 高阶推理思考大模型</span>
                </button>
              </div>
            </div>

            {/* Input 3: Confirm Button */}
            <div className="pt-2 flex justify-end gap-2 border-t border-slate-800">
              <button
                type="button"
                onClick={() => setIsSettingsOpen(false)}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-semibold transition-colors"
              >
                取消
              </button>
              <button
                type="button"
                onClick={handleSaveSettings}
                className="px-5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95 flex items-center gap-1.5"
              >
                <Check className="w-4 h-4" /> 确认大模型设置
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Control Panel */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div>
            <label className="block font-semibold text-slate-700 mb-1">决策者的风险偏好姿态</label>
            <select
              value={riskPref}
              onChange={(e) => setRiskPref(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:ring-2 focus:ring-purple-500 focus:outline-none"
            >
              <option value="风险规避 (Risk Averse)">风险规避 (Risk Averse) - 优先防范巨额亏损与资金链断裂</option>
              <option value="风险中性 (Risk Neutral)">风险中性 (Risk Neutral) - 纯粹追求期望货币价值 (EMV) 最大化</option>
              <option value="风险偏好 (Risk Seeking)">风险偏好 (Risk Seeking) - 追求爆发式极值回报</option>
            </select>
          </div>

          <div>
            <label className="block font-semibold text-slate-700 mb-1">管理层特别关注维度 / 诊断 Prompt 补充</label>
            <input
              type="text"
              placeholder="例如：重点关注对企业下半年现金流与研发预算的影响..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-md focus:ring-2 focus:ring-purple-500 focus:outline-none"
            />
          </div>
        </div>

        <div className="flex items-center justify-between pt-2">
          <div className="text-xs text-slate-500 flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-indigo-500" />
            <span>当前已选引擎: <strong className="text-slate-800">{selectedModel}</strong></span>
            {apiKey ? (
              <span className="text-emerald-600 font-semibold ml-2 text-[11px]">✓ Key 已配置</span>
            ) : (
              <span className="text-amber-600 font-semibold ml-2 text-[11px]">⚠️ 未配置 Key</span>
            )}
          </div>

          <button
            onClick={handleRunDiagnosis}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors disabled:opacity-50 cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Sparkles className="w-4 h-4" />}
            {loading ? 'AI 智能体诊断建模中...' : '生成 AI 风险诊断与黑天鹅报告'}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
          <strong>诊断生成错误:</strong> {error}
        </div>
      )}

      {/* Result View */}
      {result && (
        <div className="space-y-6 animate-fadeIn">
          {/* Top 2 Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {/* Risk Profile Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 text-purple-700">
                <Sliders className="w-4 h-4" /> 决策者风险画像 (Risk Profile)
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-purple-50/50 p-3 rounded-lg border border-purple-100">
                {result.riskProfile}
              </p>
            </div>

            {/* Optimal Strategy Analysis */}
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-2">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 text-emerald-700">
                <CheckCircle2 className="w-4 h-4" /> 最优路线战略评估 (Strategy Fit)
              </h3>
              <p className="text-xs text-slate-700 leading-relaxed bg-emerald-50/50 p-3 rounded-lg border border-emerald-100">
                {result.optimalStrategyAnalysis}
              </p>
            </div>
          </div>

          {/* Black Swan Risks Radar */}
          <div className="bg-red-950/90 border border-red-800 text-white rounded-xl p-6 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-red-300 flex items-center gap-2">
              <AlertOctagon className="w-5 h-5 text-red-400" /> 黑天鹅与极端尾部风险预警 (Black Swan Risk Radar)
            </h3>

            <div className="space-y-2 text-xs">
              {result.blackSwanRisks.map((bs, idx) => (
                <div key={idx} className="p-3 bg-red-900/60 border border-red-700/80 rounded-lg text-red-100 leading-relaxed flex items-start gap-2">
                  <span className="w-4 h-4 rounded-full bg-red-800 text-red-200 font-mono text-[10px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {idx + 1}
                  </span>
                  <span>{bs}</span>
                </div>
              ))}
            </div>
          </div>

          {/* Critical Variables & Executive Recommendations */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <Activity className="w-4 h-4 text-amber-600" /> 管理层必须严密监控的关键指标 (Watchlist)
              </h3>
              <ul className="space-y-2 text-xs">
                {result.criticalVariablesToWatch.map((item, idx) => (
                  <li key={idx} className="p-2.5 bg-amber-50/60 border border-amber-200/80 rounded-md text-slate-800">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-2xs space-y-3">
              <h3 className="font-bold text-slate-800 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-blue-600" /> 高管层风险对冲建议 (Executive Guidance)
              </h3>
              <ul className="space-y-2 text-xs">
                {result.executiveRecommendations.map((rec, idx) => (
                  <li key={idx} className="p-2.5 bg-blue-50/60 border border-blue-200/80 rounded-md text-slate-800">
                    ✓ {rec}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Large Model Interactive Q&A Chat Dialog (大模型回答问题对话框) */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl shadow-xl overflow-hidden flex flex-col text-slate-100">
        {/* Chat Dialog Header */}
        <div className="px-6 py-4 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-600/30 border border-indigo-500/40 rounded-xl text-indigo-400">
              <Bot className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-bold text-white">大模型风险诊断与智能决策对话框</h3>
                <span className="px-2 py-0.5 text-[10px] font-semibold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded-full flex items-center gap-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span>
                  上下文已同步
                </span>
              </div>
              <p className="text-[11px] text-slate-400 pt-0.5">
                基于 <strong className="text-indigo-300">{selectedModel}</strong> 对话引擎，针对当前决策树方案、概率敏感性、极值黑天鹅随时发问。
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleClearChat}
              className="px-2.5 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer"
              title="清空对话记录"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>清空历史</span>
            </button>
          </div>
        </div>

        {/* Quick Suggestion Chips (快问快答短语) */}
        <div className="px-6 py-2.5 bg-slate-900/90 border-b border-slate-800/80 flex items-center gap-2 overflow-x-auto text-xs no-scrollbar">
          <span className="text-[11px] font-bold text-slate-400 shrink-0 flex items-center gap-1">
            <Lightbulb className="w-3.5 h-3.5 text-amber-400" /> 快捷提问:
          </span>
          <button
            onClick={() => handleSendMessage("请分析当前系统推荐的最优决策方案，并解释其关键获胜逻辑。")}
            className="px-3 py-1 bg-slate-800/90 hover:bg-indigo-900/60 border border-slate-700 hover:border-indigo-500/50 rounded-full text-slate-300 hover:text-indigo-200 whitespace-nowrap transition-all cursor-pointer text-[11px]"
          >
            💡 推荐方案胜出逻辑
          </button>
          <button
            onClick={() => handleSendMessage("如果在最差的黑天鹅极值状态下，企业可能面临的最大亏损是多少？有什么退路对冲方案？")}
            className="px-3 py-1 bg-slate-800/90 hover:bg-red-900/60 border border-slate-700 hover:border-red-500/50 rounded-full text-slate-300 hover:text-red-200 whitespace-nowrap transition-all cursor-pointer text-[11px]"
          >
            ⚡ 黑天鹅极端防范对策
          </button>
          <button
            onClick={() => handleSendMessage("请解释概率敏感性分析中，关键临界概率 P* 对管理层决策意味着什么？")}
            className="px-3 py-1 bg-slate-800/90 hover:bg-amber-900/60 border border-slate-700 hover:border-amber-500/50 rounded-full text-slate-300 hover:text-amber-200 whitespace-nowrap transition-all cursor-pointer text-[11px]"
          >
            📈 临界概率 P* 决策启示
          </button>
          <button
            onClick={() => handleSendMessage("如果决策者属于强风险规避（Risk Averse），应如何权衡 EMV 与效用值不一致的分歧？")}
            className="px-3 py-1 bg-slate-800/90 hover:bg-emerald-900/60 border border-slate-700 hover:border-emerald-500/50 rounded-full text-slate-300 hover:text-emerald-200 whitespace-nowrap transition-all cursor-pointer text-[11px]"
          >
            🛡️ 风险规避与效用分歧
          </button>
        </div>

        {/* Chat Messages Log Area */}
        <div className="p-6 space-y-4 max-h-[420px] min-h-[260px] overflow-y-auto font-sans text-xs bg-slate-950/40">
          {chatMessages.map((msg) => (
            <div
              key={msg.id}
              className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}
            >
              {/* Avatar Icon */}
              <div
                className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 text-xs font-bold ${
                  msg.role === 'user'
                    ? 'bg-indigo-600 text-white shadow-md'
                    : 'bg-purple-600/30 text-purple-300 border border-purple-500/40'
                }`}
              >
                {msg.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
              </div>

              {/* Message Content Bubble */}
              <div className={`max-w-[85%] space-y-1 ${msg.role === 'user' ? 'text-right' : ''}`}>
                <div className="flex items-center gap-2 text-[10px] text-slate-400 px-1">
                  <span>{msg.role === 'user' ? '使用者提问' : `AI 决策专家 (${selectedModel})`}</span>
                  <span>•</span>
                  <span>{msg.timestamp}</span>
                </div>

                <div
                  className={`p-4 rounded-2xl text-xs leading-relaxed whitespace-pre-wrap relative group shadow-sm ${
                    msg.role === 'user'
                      ? 'bg-indigo-600 text-white rounded-tr-none'
                      : 'bg-slate-900 border border-slate-800 text-slate-200 rounded-tl-none'
                  }`}
                >
                  {msg.content}

                  {/* Copy Button for Assistant */}
                  {msg.role === 'assistant' && (
                    <button
                      onClick={() => handleCopyMessage(msg.id, msg.content)}
                      className="absolute top-2 right-2 p-1 bg-slate-800/80 hover:bg-slate-700 text-slate-400 hover:text-white rounded transition-opacity opacity-0 group-hover:opacity-100"
                      title="复制此回答"
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}

          {/* Typing Indicator */}
          {chatLoading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-xl bg-purple-600/30 border border-purple-500/40 text-purple-300 flex items-center justify-center shrink-0">
                <Bot className="w-4 h-4 animate-bounce" />
              </div>
              <div className="bg-slate-900 border border-slate-800 p-4 rounded-2xl rounded-tl-none text-slate-400 text-xs flex items-center gap-2 shadow-sm">
                <Loader2 className="w-4 h-4 animate-spin text-indigo-400" />
                <span>AI 大模型正在分析决策树拓扑并生成解答...</span>
              </div>
            </div>
          )}

          <div ref={chatBottomRef} />
        </div>

        {/* Chat Input Bar */}
        <div className="p-4 bg-slate-950 border-t border-slate-800">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleSendMessage();
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={chatInput}
              onChange={(e) => setChatInput(e.target.value)}
              placeholder="请输入关于当前决策树、风险对冲或概率敏感性的问题..."
              disabled={chatLoading}
              className="flex-1 px-4 py-3 bg-slate-900 border border-slate-800 rounded-xl text-xs text-slate-100 placeholder:text-slate-500 focus:outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!chatInput.trim() || chatLoading}
              className="px-5 py-3 bg-indigo-600 hover:bg-indigo-500 text-white font-bold rounded-xl text-xs transition-all shadow-md disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-1.5 active:scale-95 cursor-pointer shrink-0"
            >
              {chatLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
              <span>发送提问</span>
            </button>
          </form>
          <div className="mt-2 flex items-center justify-between text-[11px] text-slate-500 px-1">
            <span>按 Enter 直接发送提问，支持结合当前决策树全节点上下文回答</span>
            <span>引擎: {selectedModel}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
