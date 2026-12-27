/* The page's own copy of the engine's site file (ask_wj/site.json), so the page is complete before the
   engine has answered; the engine's copy replaces it as soon as it arrives. It leaves out what only the
   engine should hold: the access list, and any email address (this repo is public; the engine sends the
   full list of links). Written by ask_wj/scripts/export_site.py: change site.json there and run it again.
   The page keeps matching starter answers for outages and exhausted daily limits. */
window.ASK_SITE = {
  "name": "Lau Wen Jun",
  "short_name": "WenJun",
  "tagline": "AI systems, data engineering and applied research",
  "intro": "I’m Capy, WenJun’s portfolio assistant. Ask what he built at Lenovo, how he tested it or what he led. I draw on his CV and portfolio. I don’t answer private questions about age, family, health or pay.",
  "suggestions": [
    "What kind of AI work does WenJun do?",
    "What is WenJun's experience with RAG and LLM agents?",
    "Which certifications does WenJun hold?",
    "Tell me about WenJun's publication",
    "What projects are in WenJun's portfolio?",
    "How can I contact WenJun?"
  ],
  "links": [
    {
      "label": "LinkedIn",
      "url": "https://www.linkedin.com/in/wjun/"
    }
  ],
  "disclosure": "Questions are logged so the answers can be improved. Please don't share sensitive details.",
  "mascot": "Capy",
  "translations": {
    "zh": {
      "tagline": "AI 系统、数据工程与应用研究",
      "intro": "我是 Capy，WenJun 的作品集助手。想了解他在联想开发了什么、如何验证结果，或带过哪些团队？我的回答基于他的简历和作品集。薪酬、家庭、健康和年龄等私人问题不在回答范围内。",
      "suggestions": [
        "WenJun 做哪些 AI 方面的工作？",
        "WenJun 在 RAG 和 LLM 智能体方面有什么经验？",
        "WenJun 持有哪些认证？",
        "介绍一下 WenJun 的论文",
        "WenJun 的作品集里有哪些项目？",
        "如何联系 WenJun？"
      ],
      "links": {
        "Email": "邮箱"
      },
      "disclosure": "提问内容会被记录，以便改进回答。请勿分享敏感信息。"
    }
  }
};
