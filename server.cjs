var __create = Object.create;
var __defProp = Object.defineProperty;
var __getOwnPropDesc = Object.getOwnPropertyDescriptor;
var __getOwnPropNames = Object.getOwnPropertyNames;
var __getProtoOf = Object.getPrototypeOf;
var __hasOwnProp = Object.prototype.hasOwnProperty;
var __copyProps = (to, from, except, desc) => {
  if (from && typeof from === "object" || typeof from === "function") {
    for (let key of __getOwnPropNames(from))
      if (!__hasOwnProp.call(to, key) && key !== except)
        __defProp(to, key, { get: () => from[key], enumerable: !(desc = __getOwnPropDesc(from, key)) || desc.enumerable });
  }
  return to;
};
var __toESM = (mod, isNodeMode, target) => (target = mod != null ? __create(__getProtoOf(mod)) : {}, __copyProps(
  // If the importer is in node compatibility mode or this is not an ESM
  // file that has been converted to a CommonJS file using a Babel-
  // compatible transform (i.e. "__esModule" has not been set), then set
  // "default" to the CommonJS "module.exports" for node compatibility.
  isNodeMode || !mod || !mod.__esModule ? __defProp(target, "default", { value: mod, enumerable: true }) : target,
  mod
));

// server.ts
var import_express = __toESM(require("express"), 1);
var import_path = __toESM(require("path"), 1);
var import_vite = require("vite");
var import_genai = require("@google/genai");
var import_dotenv = __toESM(require("dotenv"), 1);
import_dotenv.default.config();
var app = (0, import_express.default)();
var PORT = 3e3;
app.use(import_express.default.json());
app.post("/api/diagnose", async (req, res) => {
  try {
    const { treeData, riskPreference, utilityType, customPrompt, apiKey, selectedModel } = req.body;
    const activeKey = apiKey || process.env.GEMINI_API_KEY;
    if (!activeKey) {
      return res.status(400).json({
        error: "\u6240\u6709\u5927\u6A21\u578B\u8C03\u7528\u5FC5\u987B\u8F93\u5165 API-Key \u540E\u624D\u80FD\u53D1\u8D77\u8BCA\u65AD\uFF01\u8BF7\u5728\u5927\u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\u5BC6\u94A5\u3002"
      });
    }
    const prompt = `
\u4F60\u662F\u4E00\u4F4D\u9876\u7EA7\u9AD8\u7EA7\u7BA1\u7406\u51B3\u7B56\u4E0E\u98CE\u9669\u5EFA\u6A21\u4E13\u5BB6\uFF08Management Risk & Decision Science Specialist\uFF09\u3002
\u8BF7\u9488\u5BF9\u7528\u6237\u63D0\u4EA4\u7684\u98CE\u9669\u51B3\u7B56\u6811\u6570\u636E\u4E0E\u98CE\u9669\u504F\u597D\u6A21\u5F0F\u8FDB\u884C\u6DF1\u5EA6\u8BCA\u65AD\u4E0E\u9ED1\u5929\u9E45\u98CE\u9669\u8BC4\u4F30\u3002

\u3010\u51B3\u7B56\u6811\u6570\u636E\u3011:
${JSON.stringify(treeData, null, 2)}

\u3010\u51B3\u7B56\u8005\u98CE\u9669\u504F\u597D\u3011: ${riskPreference || "\u4E2D\u6027 (Risk Neutral)"}
\u3010\u6548\u7528\u51FD\u6570\u7C7B\u578B\u3011: ${utilityType || "\u7EBF\u6027 (Linear EMV)"}
${customPrompt ? `\u3010\u7528\u6237\u7279\u522B\u5173\u6CE8\u7684\u51B3\u7B56\u7EF4\u5EA6\u3011: ${customPrompt}` : ""}

\u8BF7\u4EE5\u4E25\u683C\u7684 JSON \u683C\u5F0F\u8F93\u51FA\u6DF1\u5EA6\u8BCA\u65AD\u7ED3\u679C\uFF0C\u5305\u542B\u4EE5\u4E0B\u5B57\u6BB5\uFF1A
1. "riskProfile": \u5B57\u7B26\u4E32\uFF0C\u51B3\u7B56\u8005\u7684\u98CE\u9669\u504F\u597D\u8BCA\u65AD\u4E0E\u7279\u5F81\u6982\u62EC\u3002
2. "optimalStrategyAnalysis": \u5B57\u7B26\u4E32\uFF0C\u6700\u4F18\u51B3\u7B56\u8DEF\u5F84\u7684\u6218\u7565\u5408\u7406\u6027\u8BC4\u4F30\u4E0E\u6F5C\u5728\u4F18\u52BF\u3002
3. "blackSwanRisks": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF0C\u8BC6\u522B\u51FA\u7684\u5C3E\u90E8\u98CE\u9669\u3001\u6781\u7AEF\u4E8F\u635F\u6216\u53EF\u80FD\u5BFC\u81F4\u9879\u76EE/\u4F01\u4E1A\u7834\u4EA7\u7684\u9ED1\u5929\u9E45\u5206\u652F\uFF0C\u4EE5\u53CA\u89E6\u53D1\u6982\u7387\u8BC4\u4F30\u3002
4. "utilityVsEmvComparison": \u5B57\u7B26\u4E32\uFF0C\u671F\u671B\u8D27\u5E01\u4EF7\u503C(EMV)\u4E0E\u98CE\u9669\u6548\u7528\u503C(Utility)\u4E4B\u95F4\u7684\u51B3\u7B56\u5206\u6B67\u5206\u6790\uFF08\u5982\u679C\u6709\uFF09\u3002
5. "criticalVariablesToWatch": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF0C\u7BA1\u7406\u5C42\u5728\u6267\u884C\u65B9\u6848\u8FC7\u7A0B\u4E2D\u5FC5\u987B\u4E25\u5BC6\u76D1\u63A7\u7684 3-5 \u4E2A\u5173\u952E\u81EA\u7136\u72B6\u6001\u6216\u6982\u7387\u6307\u6807\u3002
6. "executiveRecommendations": \u5B57\u7B26\u4E32\u6570\u7EC4\uFF0C3-4 \u6761\u9AD8\u7BA1\u5C42\u98CE\u9669\u5BF9\u51B2\u4E0E\u7B56\u7565\u4F18\u5316\u5EFA\u8BAE\u3002

\u53EA\u8FD4\u56DE\u5408\u6CD5 JSON\uFF0C\u4E0D\u8981\u5305\u542B Markdown \u683C\u5F0F\u5757\u6216\u591A\u4F59\u5B57\u7B26\u3002
`;
    let parsedData = null;
    if (selectedModel === "deepseek-v4-pro") {
      const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${activeKey}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: [
            { role: "system", content: "You are a Risk & Decision Science Specialist. Output valid JSON only." },
            { role: "user", content: prompt }
          ],
          response_format: { type: "json_object" }
        })
      });
      if (!dsRes.ok) {
        const errJson = await dsRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `DeepSeek API \u8C03\u7528\u5931\u8D25 (Status: ${dsRes.status})`);
      }
      const dsData = await dsRes.json();
      const rawText = dsData.choices?.[0]?.message?.content || "{}";
      parsedData = JSON.parse(rawText);
    } else {
      const ai = new import_genai.GoogleGenAI({
        apiKey: activeKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: prompt,
        config: {
          responseMimeType: "application/json"
        }
      });
      const resultText = response.text || "{}";
      parsedData = JSON.parse(resultText);
    }
    res.json({ success: true, diagnosis: parsedData });
  } catch (error) {
    console.error("AI Diagnosis Error:", error);
    res.status(500).json({ error: error?.message || "AI \u8BCA\u65AD\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 API-Key \u6216\u7A0D\u540E\u91CD\u8BD5\u3002" });
  }
});
app.post("/api/chat", async (req, res) => {
  try {
    const { messages, treeData, riskPreference, utilityType, apiKey, selectedModel } = req.body;
    const activeKey = apiKey || process.env.GEMINI_API_KEY;
    if (!activeKey) {
      return res.status(400).json({
        error: "\u5927\u6A21\u578B\u95EE\u7B54\u5BF9\u8BDD\u5FC5\u987B\u8F93\u5165 API-Key \u540E\u624D\u80FD\u53D1\u8D77\u63D0\u95EE\uFF01\u8BF7\u5728\u5927\u6A21\u578B\u8BBE\u7F6E\u4E2D\u914D\u7F6E\u5BC6\u94A5\u3002"
      });
    }
    const systemInstruction = `
\u4F60\u662F\u4E00\u4F4D\u7CBE\u901A\u9AD8\u7EA7\u7BA1\u7406\u51B3\u7B56\u5B66\u3001\u98CE\u9669\u7BA1\u7406\u3001\u6982\u7387\u56FE\u6A21\u578B\u4E0E\u51B3\u7B56\u6811 Rollback \u5206\u6790\u7684 AI \u54A8\u8BE2\u4E13\u5BB6\uFF08Executive Risk & Decision Science Advisor\uFF09\u3002
\u7528\u6237\u6B63\u5411\u4F60\u54A8\u8BE2\u5F53\u524D\u98CE\u9669\u51B3\u7B56\u6A21\u578B\u7684\u6218\u7565\u5206\u6790\u3001\u6982\u7387\u654F\u611F\u6027\u3001\u9ED1\u5929\u9E45\u5BF9\u51B2\u6216\u65B9\u6848\u9009\u62E9\u95EE\u9898\u3002

\u3010\u5F53\u524D\u51B3\u7B56\u6811\u6A21\u578B\u7ED3\u6784\u4E0E\u4E0A\u4E0B\u6587\u3011:
${JSON.stringify(treeData, null, 2)}

\u3010\u51B3\u7B56\u8005\u504F\u597D\u4E0E\u914D\u7F6E\u3011:
- \u98CE\u9669\u504F\u597D: ${riskPreference || "\u672A\u6307\u5B9A"}
- \u6548\u7528\u51FD\u6570\u7C7B\u578B: ${utilityType || "\u7EBF\u6027 (EMV)"}

\u56DE\u7B54\u8981\u6C42:
1. \u7528\u4E13\u4E1A\u3001\u6E05\u6670\u3001\u5BCC\u6709\u9AD8\u7BA1\u6D1E\u5BDF\u529B\uFF08Executive Insights\uFF09\u7684\u8BED\u8A00\u56DE\u7B54\u7528\u6237\u7684\u63D0\u95EE\u3002
2. \u7ED3\u5408\u63D0\u4F9B\u7684\u51B3\u7B56\u6811\u8282\u70B9\u540D\u79F0\u3001\u671F\u671B\u8D27\u5E01\u4EF7\u503C (EMV)\u3001\u6982\u7387\u4E0E\u6295\u5165\u6210\u672C\u8FDB\u884C\u9488\u5BF9\u6027\u63A8\u7B97\u4E0E\u5256\u6790\u3002
3. \u5982\u679C\u6D89\u53CA\u98CE\u9669\u63A7\u5236\uFF0C\u8BF7\u7ED9\u51FA\u5177\u4F53\u7684\u5BF9\u51B2\u7B56\u7565\u6216\u76D1\u63A7\u89E6\u53D1\u70B9\u3002
4. \u8BED\u8A00\u4F7F\u7528\u4E2D\u6587\uFF0C\u903B\u8F91\u4E25\u8C28\uFF0C\u7ED3\u6784\u6E05\u6670\uFF0C\u53EF\u9002\u5F53\u4F7F\u7528 Markdown \u683C\u5F0F\uFF08\u5982\u5217\u8868\u3001\u52A0\u7C97\u3001\u4EE3\u7801\u5757\uFF09\u3002
`;
    let responseText = "";
    if (selectedModel === "deepseek-v4-pro") {
      const formattedMessages = [
        { role: "system", content: systemInstruction },
        ...(messages || []).map((m) => ({
          role: m.role === "user" ? "user" : "assistant",
          content: m.content
        }))
      ];
      const dsRes = await fetch("https://api.deepseek.com/chat/completions", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${activeKey}`
        },
        body: JSON.stringify({
          model: "deepseek-chat",
          messages: formattedMessages
        })
      });
      if (!dsRes.ok) {
        const errJson = await dsRes.json().catch(() => ({}));
        throw new Error(errJson.error?.message || `DeepSeek API \u8C03\u7528\u5931\u8D25 (Status: ${dsRes.status})`);
      }
      const dsData = await dsRes.json();
      responseText = dsData.choices?.[0]?.message?.content || "";
    } else {
      const ai = new import_genai.GoogleGenAI({
        apiKey: activeKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build"
          }
        }
      });
      const lastUserMsg = messages && messages.length > 0 ? messages[messages.length - 1].content : "\u8BF7\u5BF9\u5F53\u524D\u51B3\u7B56\u6811\u505A\u51FA\u7B80\u8981\u9AD8\u7BA1\u8BCA\u65AD\u3002";
      const conversationHistoryPrompt = messages && messages.length > 1 ? messages.slice(0, -1).map((m) => `${m.role === "user" ? "User" : "Assistant"}: ${m.content}`).join("\n") : "";
      const fullPrompt = `${conversationHistoryPrompt}
User: ${lastUserMsg}`;
      const response = await ai.models.generateContent({
        model: "gemini-3.6-flash",
        contents: fullPrompt,
        config: {
          systemInstruction
        }
      });
      responseText = response.text || "";
    }
    res.json({ success: true, reply: responseText });
  } catch (error) {
    console.error("AI Chat Error:", error);
    res.status(500).json({ error: error?.message || "\u5927\u6A21\u578B\u56DE\u7B54\u5931\u8D25\uFF0C\u8BF7\u68C0\u67E5 API-Key \u6216\u7A0D\u540E\u91CD\u8BD5\u3002" });
  }
});
async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await (0, import_vite.createServer)({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  } else {
    const distPath = import_path.default.join(process.cwd(), "dist");
    app.use(import_express.default.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(import_path.default.join(distPath, "index.html"));
    });
  }
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Decision Tree Lab server running at http://0.0.0.0:${PORT}`);
  });
}
startServer();
//# sourceMappingURL=server.cjs.map
