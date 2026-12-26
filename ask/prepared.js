/* Public answers only. Match the question itself, so an edited or reordered suggestion
   can never silently inherit a different answer. The live service handles all other wording. */
window.AskPrepared = (function () {
  "use strict";

  var topics = [
    {
      id: "work",
      match: /\b(?:lenovo|ai (?:work|engineer(?:ing)?|systems?|experience)|customer master|nl[ -]to[ -]sql|data pipelines?|career|work experience)\b|联想|客户主数据|工作经历|人工智能工作/i,
      en: {
        question: "What kind of AI work does WenJun do?",
        answer: "WenJun builds AI tools that help people find answers in company data. At [Lenovo](https://wenjun78.github.io/portfolio/#approach), he led development of the Customer Master Data Assistant, which turns everyday questions into read-only SQL queries across more than 13 million customer records. He also works on the data pipelines and access controls behind these systems."
      },
      zh: {
        question: "WenJun 做哪些 AI 方面的工作？",
        answer: "WenJun 开发 AI 工具，帮助用户从企业数据中找到答案。在[联想](https://wenjun78.github.io/portfolio/#approach)，他主导开发了客户主数据助手，让用户用日常语言提问，系统会生成只读 SQL，查询超过 1,300 万条客户记录。他也负责相关的数据管道和访问权限控制。"
      },
    },
    {
      id: "rag",
      match: /\b(?:rag|retrieval[ -]augmented|llms?|agents?|langflow|langgraph|mcp|confluence|jira|copilot studio)\b|检索增强|智能体|大模型/i,
      en: {
        question: "What is WenJun's experience with RAG and LLM agents?",
        answer: "At Lenovo, WenJun built an MCP-enabled RAG assistant in Langflow that respects each user’s permissions and makes Jira and Confluence updates searchable within 30 seconds. He also tested a separate Copilot Studio agent on 100+ questions. His own [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) uses LangGraph to turn business questions into SQL."
      },
      zh: {
        question: "WenJun 在 RAG 和 LLM 智能体方面有什么经验？",
        answer: "在联想，WenJun 用 Langflow 搭建了支持 MCP 的 RAG 助手。Jira 和 Confluence 的更新在 30 秒内即可被有权限的用户检索到。他还用 100 多个问题测试了另一个 Copilot Studio 智能体。在个人项目 [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) 中，他用 LangGraph 将业务问题转为 SQL 查询。"
      },
    },
    {
      id: "certs",
      match: /\b(?:certifications?|certificates?|certs?|certified|credentials?|qualifications?)\b|认证|证书|资质/i,
      en: {
        question: "Which certifications does WenJun hold?",
        answer: "WenJun’s [certifications](https://wenjun78.github.io/portfolio/#approach) include AWS Certified Machine Learning – Specialty and Databricks Certified Data Engineer Associate. He also holds three Microsoft associate certifications in Azure AI Engineering, Azure Data Science and Power BI Data Analysis."
      },
      zh: {
        question: "WenJun 持有哪些认证？",
        answer: "WenJun 的[专业认证](https://wenjun78.github.io/portfolio/#approach)包括 AWS 机器学习专项认证和 Databricks 数据工程师助理级认证，以及微软的 Azure AI 工程师、Azure 数据科学家和 Power BI 数据分析师三项助理级认证。"
      },
    },
    {
      id: "paper",
      match: /\b(?:publications?|papers?|journals?|published|co[ -]?authored|shap|cgpa|academic performance|undergraduates?)\b|论文|发表|期刊|学业表现/i,
      en: {
        question: "Tell me about WenJun's publication",
        answer: "WenJun co-authored a [2026 paper in Asia Pacific Education Review](https://doi.org/10.1007/s12564-026-10124-y) on predicting university students’ academic performance. He led the machine learning analysis of 3,639 undergraduates across 20 model configurations. SHAP identified age, mental well-being, extraversion and conscientiousness as the strongest predictors of cumulative GPA."
      },
      zh: {
        question: "介绍一下 WenJun 的论文",
        answer: "WenJun 与合作者于 2026 年在《[Asia Pacific Education Review](https://doi.org/10.1007/s12564-026-10124-y)》发表了预测大学生学业表现的论文。他主导分析了 3,639 名本科生的数据，比较了 20 种模型配置。SHAP 分析显示，年龄、心理健康、外向性和尽责性是预测累计平均绩点最重要的因素。"
      },
    },
    {
      id: "projects",
      match: /\b(?:projects?|portfolio|demos?|driveguard|bi copilot|moloa|ask wj)\b|作品集|项目|演示/i,
      en: {
        question: "What projects are in WenJun's portfolio?",
        answer: "Four projects are a good starting point. [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) answers business questions with SQL, [DriveGuard](https://wenjun78.github.io/portfolio/driveguard.html) flags hard drives at risk of failure, and [MOLOA](https://wenjun78.github.io/portfolio/moloa.html) assesses mortgage risk. [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) is the assistant you’re using now."
      },
      zh: {
        question: "WenJun 的作品集里有哪些项目？",
        answer: "可以从四个项目看起。[BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) 用 SQL 回答业务问题，[DriveGuard](https://wenjun78.github.io/portfolio/driveguard.html) 识别可能发生故障的硬盘，[MOLOA](https://wenjun78.github.io/portfolio/moloa.html) 评估房贷风险。[Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) 就是你正在使用的问答助手。"
      },
    },
    {
      id: "contact",
      match: /\b(?:contact|reach|linkedin|e-?mail|connect|get in touch|message him)\b|联系|联络|领英|邮箱|电邮/i,
      en: {
        question: "How can I contact WenJun?",
        answer: "You can message WenJun on [LinkedIn](https://www.linkedin.com/in/wjun/). He welcomes conversations about AI engineering, machine learning and applied research."
      },
      zh: {
        question: "如何联系 WenJun？",
        answer: "可以通过 [LinkedIn](https://www.linkedin.com/in/wjun/) 给 WenJun 发消息。他很乐意交流 AI 工程、机器学习和应用研究方面的话题。"
      },
    },
  ];

  function normal(text) {
    return text.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/[?.!。！？]+$/, "").trim();
  }

  function exact(text) {
    var q = normal(text);
    for (var topic of topics) {
      for (var lang of ["en", "zh"]) {
        if (normal(topic[lang].question) === q) return topic[lang];
      }
    }
    return null;
  }

  // A loose match is only a labelled suggestion after live help fails, never a substitute for a live question.
  function related(text, lang) {
    if (/\b(?:salary|pay|age|family|personal|medical history|health|home address|street address|phone|private)\b|年龄|薪资|工资|家人|住址|电话|隐私/i.test(text)) return null;
    var matches = topics.filter(function (topic) { return topic.match.test(text); });
    if (matches.length > 1) matches = matches.filter(function (topic) { return topic.id !== "work"; });
    return matches.length === 1 ? matches[0][lang] : null;
  }

  return {
    exact: exact,
    related: related,
    questions: function (lang) { return topics.map(function (topic) { return topic[lang].question; }); },
  };
})();
