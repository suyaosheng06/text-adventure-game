// script.js

const form = document.getElementById('input-form');
const input = document.getElementById('user-input');
const messagesDiv = document.getElementById('messages');

// **关键：聊天历史记录**
// 每次发送请求时，我们将完整的 history 数组发送给后端，
// 后端将其与 SYSTEM_PROMPT 一起发送给 OpenAI API，实现上下文记忆。
let chatHistory = [];

// 自动在界面上发送“开始游戏”指令，触发 AI 的第一个场景
window.onload = () => {
  // 确保页面加载完成
  setTimeout(() => {
    sendMessage("开始游戏");
  }, 500); // 稍微延迟，确保服务器已准备好
};

form.addEventListener('submit', function (e) {
  e.preventDefault();
  const userMessage = input.value.trim();

  if (userMessage) {
    // 1. 在界面上显示用户消息
    appendMessage(userMessage, 'user');

    // 2. 将用户消息加入历史记录 (重要!)
    chatHistory.push({ role: 'user', content: userMessage });

    // 3. 发送消息并获取回复
    sendMessage(userMessage);

    // 4. 清空输入框
    input.value = '';
  }
});

/**
 * 将消息添加到聊天窗口
 * @param {string} content 消息内容
 * @param {string} sender 'user' 或 'bot'
 */
function appendMessage(content, sender) {
  const p = document.createElement('div');
  p.classList.add('message', `${sender}-message`);
  // 使用 innerHTML 以便浏览器解析 AI 返回的 Markdown 格式（如 ###, ** 等）
  // 注意：我们将 AI 返回的 \n 转换为 <br>，但更重要的是 CSS 的 pre-wrap 属性来保持格式。
  p.innerHTML = content;
  messagesDiv.appendChild(p);
  // 自动滚动到最新消息
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

/**
 * 调用后端 API 发送请求
 */
async function sendMessage(message) {
  const loadingText = message === "开始游戏" ? "AI正在构建世界..." : "AI正在思考中...";
  appendMessage(`<em>${loadingText}</em>`, 'bot'); // 显示加载提示
  const thinkingMessage = messagesDiv.lastChild; // 获取加载提示元素

  try {
    const response = await fetch('/api/chat', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ history: chatHistory }), // 发送完整的历史记录
    });

    if (!response.ok) {
      // 如果HTTP状态码不是200-299
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();

    // 移除加载提示
    messagesDiv.removeChild(thinkingMessage);

    const reply = data.reply;

    // 1. 在界面上显示 AI 回复
    appendMessage(reply, 'bot');

    // 2. 将 AI 回复加入历史记录 (重要!)
    chatHistory.push({ role: 'assistant', content: reply });

  } catch (error) {
    console.error("发送消息失败:", error);
    // 移除加载提示并显示错误
    if (thinkingMessage) messagesDiv.removeChild(thinkingMessage);
    appendMessage(`[系统错误]：无法连接到服务器或API出错。请检查您的API密钥和网络连接。`, 'bot');
  }
}