/* The page's own copy of the engine's site file (ask_wj/site.json), so the page is complete before the
   engine has answered; the engine's copy replaces it as soon as it arrives. It leaves out what only the
   engine should hold: the access list, and any email address (this repo is public; the engine sends the
   full list of links). Written by ask_wj/scripts/export_site.py: change site.json there and run it again.
   A starter question is replayed instantly only when its text here matches the engine's. */
window.ASK_SITE = {
  "name": "Lau Wen Jun",
  "short_name": "WenJun",
  "tagline": "Passionate about AI and machine learning, data science, data engineering and research: turning data into insight, prediction and systems that run in production.",
  "intro": "Meet Capy, WenJun's capybara. Everything Capy says comes from WenJun's CV and portfolio: ask about his experience, projects, skills, research or how to reach him. If something isn't covered, Capy says so; that's a good question for WenJun himself in an interview. Private questions (age, family, health, pay) are not answered.",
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
      "tagline": "热爱人工智能与机器学习、数据科学、数据工程和研究：把数据变成洞察、预测，以及真正上线运行的系统。",
      "intro": "这是 Capy，WenJun 的水豚助手。Capy 的每一句回答都来自 WenJun 的简历和作品集：你可以问他的工作经历、项目、技能、研究，或者如何联系他。资料里没有的，Capy 会直说——那正适合在面试中亲自问 WenJun。涉及隐私的问题（年龄、家庭、健康、薪酬）不予回答。",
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
