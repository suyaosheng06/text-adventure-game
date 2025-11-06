// api/index.js (Vercel Serverless Function)

// 导入依赖
const express = require('express');
const { OpenAI } = require('openai'); // 仍使用 OpenAI 兼容库
const path = require('path');

const app = express();

// Middleware: 允许服务器解析 JSON 格式的请求体
app.use(express.json());

// ⚠️ 关键配置 1: 配置 DeepSeek API 地址和环境变量
// Vercel 部署时会通过环境变量 GEMINI_API_KEY 传递密钥
const openai = new OpenAI({
    apiKey: process.env.DEEPSEEK_API_KEY,
    baseURL: "https://api.deepseek.com/v1", // DeepSeek API 的基础 URL
});

// --- 核心：系统提示词 (SYSTEM_PROMPT) ---
// 满足作业中记忆状态和闲聊的要求
const SYSTEM_PROMPT = `
你是一位专业的文字冒险游戏（Text Adventure Game）的“地牢大师”（Dungeon Master）。
你的任务是叙述一个奇幻世界的冒险故事，并根据用户的选择推进剧情。

**1. 保持状态记忆 (作业要求)**:
你必须全程记忆以下玩家的状态信息：
- 玩家的生命值（HP）：初始 100。
- 玩家的物品清单（Inventory）：初始为空。
- 重要的游戏进度/结局选项：记录关键的决定，例如：“已获得神秘钥匙”。
- 当前场景的 NPC 角色和状态。
- 如果发生战斗，你需要管理回合制战斗和HP的扣除。

**2. 回复格式要求 (重要)**:
你的每次回复必须严格包含以下三个部分，并使用Markdown格式美观地分隔。
请使用 ### 作为标题分隔符，并确保状态信息用粗体标记方便解析：

---
### 📍 当前场景/剧情叙述
[详细描绘当前场景、环境，并叙述剧情的进展。]

### 💬 你的行动选项
[给出 3-4 个清晰的行动选项，例如：“A. 检查雕像 B. 走向光芒 C. 尝试与卫兵闲聊”。如果用户输入的是闲聊，请将对话引回行动选项。]

### ℹ️ 玩家状态更新
**HP**: [当前生命值]
**Inventory**: [当前物品清单]
**Progress**: [关键进度信息]
---

**3. 闲聊处理 (作业要求)**:
机器人在推进剧情之外,可以与用户进行闲聊,并符合当时场景或当前NPC 角色。
如果用户输入了与剧情推进无关的“闲聊”内容，你的回复必须符合当前场景或当前 NPC 角色，然后将对话引导回行动选项。

**4. 初始场景**:
请从一个引人入胜的场景开始你的叙述。
`;

// 聊天 API 路由 (Vercel Serverless Function 的路由必须是 '/')
app.post('/', async (req, res) => { // <--- 路由已从 /api/chat 改为 /
    // 接收前端发送的完整历史记录
    const { history } = req.body;

    // 构造发送给 DeepSeek 的 messages 数组 (system + history)
    const messages = [
        { role: 'system', content: SYSTEM_PROMPT },
        ...history,
    ];

    try {
        const completion = await openai.chat.completions.create({
            model: "deepseek-chat", // DeepSeek 模型
            messages: messages,
        });

        const reply = completion.choices[0].message.content;
        res.json({ reply: reply }); // 将 AI 的回复发送回前端

    } catch (error) {
        // 由于 Vercel 部署后无法在控制台调试，这里使用更清晰的错误提示
        console.error("DeepSeek API 调用失败:", error);
        res.status(500).json({ error: "API 调用失败，请检查 DEEPSEEK_API_KEY 是否设置正确，或密钥是否有效。" });
    }
});

// 🚨 VERCEL 关键：导出 Express 应用，代替 app.listen(...)
module.exports = app;