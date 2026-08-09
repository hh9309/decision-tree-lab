import express from "express";
import path from "path";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";

dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json());

// Initialize Gemini AI client safely on server
const getAiClient = () => {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return null;
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
};

// API Endpoint: Risk Diagnostics & Black Swan Analysis
app.post("/api/diagnose", async (req, res) => {
  try {
    const { treeData, riskPreference, utilityType, customPrompt, apiKey, selectedModel } = req.body;

    const activeKey = apiKey || process.env.GEMINI_API_KEY;

    if (!activeKey) {
      return res.status(400).json({
        error: "所有大模型调用必须输入 API-Key 后才能发起诊断！请在大模型设置中配置密钥。",
      });
    }

    const prompt = `
你是一位顶级高级管理决策与风险建模专家（Management Risk & Decision Science Specialist）。
请针对用户提交的风险决策树数据与风险偏好模式进行深度诊断与黑天鹅风险评估。

【决策树数据】:
${JSON.stringify(treeData, null, 2)}

【决策者风险偏好】: ${riskPreference || "中性 (Risk Neutral)"}
【效用函数类型】: ${utilityType || "线性 (Linear EMV)"}
${customPrompt ? `【用户特别关注的决策维度】: ${customPrompt}` : ""}

请以严格的 JSON 格式输出深度诊断结果，包含以下字段：
1. "riskProfile": 字符串，决策者的风险偏好诊断与特征概括。
2. "optimalStrategyAnalysis": 字符串，最优决策路径的战略合理性评估与潜在优势。
3. "blackSwanRisks": 字符串数组，识别出的尾部风险、极端亏损或可能导致项目/企业破产的黑天鹅分支，以及触发概率评估。
4. "utilityVsEmvComparison": 字符串，期望货币价值(EMV)与风险效用值(Utility)之间的决策分歧分析（如果有）。
5. "criticalVariablesToWatch": 字符串数组，管理层在执行方案过程中必须严密监控的 3-5 个关键自然状态或概率指标。
6. "executiveRecommendations": 字符串数组，3-4 条高管层风险对冲与策略优化建议。

只返回合法 JSON，不要包含 Markdown 格式块或多余字符。
`;

    let parsedData: any = null;

    if (selectedModel === "deepseek-v4-pro") {
      // Call DeepSeek API
      const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${activeKey}`,
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "You are a Risk & Decision Science Specialist. Output valid JSON only." },
            { role: "user", content: prompt },
          ],
          response_format: { type: "json_object" },
        }),
      });

      if (!dsRes.ok) {
        const errJson = await dsRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `DeepSeek API 调用失败 (Status: ${dsRes.status})`);
      }

      const dsData: any = await dsRes.json();
      const rawText = dsData.choices?.[0]?.message?.content || "{}";
      parsedData = JSON.parse(rawText);
    } else {
      // Call Gemini API via SDK
      const ai = new GoogleGenAI({
        apiKey: activeKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
        },
      });

      const resultText = response.text || "{}";
      parsedData = JSON.parse(resultText);
    }

    res.json({ success: true, diagnosis: parsedData });
  } catch (error: any) {
    console.error("AI Diagnosis Error:", error);
    res.status(500).json({ error: error?.message || "AI 诊断失败，请检查 API-Key 或稍后重试。" });
  }
});

// API Endpoint: Interactive Risk Decision QA Chat
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, treeData, riskPreference, utilityType, apiKey, selectedModel } = req.body;

    const activeKey = apiKey || process.env.GEMINI_API_KEY;

    if (!activeKey) {
      return res.status(400).json({
        error: "大模型问答对话必须输入 API-Key 后才能发起提问！请在大模型设置中配置密钥。",
      });
    }

    const systemInstruction = `
你是一位精通高级管理决策学、风险管理、概率图模型与决策树 Rollback 分析的 AI 咨询专家（Executive Risk & Decision Science Advisor）。
用户正向你咨询当前风险决策模型的战略分析、概率敏感性、黑天鹅对冲或方案选择问题。

【当前决策树模型结构与上下文】:
${JSON.stringify(treeData, null, 2)}

【决策者偏好与配置】:
- 风险偏好: ${riskPreference || "未指定"}
- 效用函数类型: ${utilityType || "线性 (EMV)"}

回答要求:
1. 用专业、清晰、富有高管洞察力（Executive Insights）的语言回答用户的提问。
2. 结合提供的决策树节点名称、期望货币价值 (EMV)、概率与投入成本进行针对性推算与剖析。
3. 如果涉及风险控制，请给出具体的对冲策略或监控触发点。
4. 语言使用中文，逻辑严谨，结构清晰，可适当使用 Markdown 格式（如列表、加粗、代码块）。
`;

    let responseText = "";

    if (selectedModel === "deepseek-v4-pro") {
      const formattedMessages = [
        { role: "system", content: systemInstruction },
        ...(messages || []).map((m: any) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.content,
        })),
      ];

      const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${activeKey}`,
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: formattedMessages,
        }),
      });

      if (!dsRes.ok) {
        const errJson = await dsRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `DeepSeek API 调用失败 (Status: ${dsRes.status})`);
      }

      const dsData: any = await dsRes.json();
      responseText = dsData.choices?.[0]?.message?.content || "";
    } else {
      const ai = new GoogleGenAI({
        apiKey: activeKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });

      // Construct conversation contents for Gemini
      const lastUserMsg = messages && messages.length > 0 ? messages[messages.length - 1].content : "请对当前决策树做出简要高管诊断。";
      const conversationHistoryPrompt = messages && messages.length > 1 
        ? messages.slice(0, -1).map((m: any) => `${m.role === 'user' ? 'User' : 'Assistant'}: ${m.content}`).join('\n')
        : '';

      const fullPrompt = `${conversationHistoryPrompt}\nUser: ${lastUserMsg}`;

      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: fullPrompt,
        config: {
          systemInstruction: systemInstruction,
        },
      });

      responseText = response.text || "";
    }

    res.json({ success: true, reply: responseText });
  } catch (error: any) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ error: error?.message || "大模型回答失败，请检查 API-Key 或稍后重试。" });
  }
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Decision Tree Lab server running at http://0.0.0.0:${PORT}`);
  });
}

startServer();
