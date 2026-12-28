/* Public answers only. Match the question itself, so an edited or reordered suggestion
   can never silently inherit a different answer. The live service handles all other wording. */
window.AskPrepared = (function () {
  "use strict";

  var topics = [
    {
      id: "work",
      match: /\b(?:lenovo|ai (?:work|engineer(?:ing)?|systems?|experience)|customer master|nl[ -]to[ -]sql|career|work experience)\b|联想|客户主数据|工作经历|人工智能工作/i,
      en: {
        question: "What did he ship at Lenovo?",
        answer: "At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), WenJun led the October 2026 launch of the Customer Master Data Assistant. It turns plain English into read-only SQL across over 13 million customer records. WenJun routed requests by intent, cutting sequential LLM calls by 67–71% to two per query."
      },
      zh: {
        question: "他在联想到底做了什么？",
        answer: "在[联想](https://wenjun78.github.io/portfolio/#lenovo)，WenJun 主导开发的客户主数据助手于 2026 年 10 月上线，它将日常语言转换为只读 SQL，供团队查询 1,300 多万条客户记录。他按问题选择所需的智能体，把每次查询的串行模型调用减少了 67–71%，降到两次。"
      },
    },
    {
      id: "rag",
      match: /\b(?:rag|retrieval[ -]augmented|llms?|agents?|langflow|langgraph|mcp|confluence|jira|copilot studio)\b|检索增强|智能体|大模型/i,
      en: {
        question: "What is WenJun's experience with RAG and LLM agents?",
        answer: "WenJun built a permission-aware search assistant in Langflow with MCP. Jira and Confluence updates became searchable within 30 seconds. He tested a separate Microsoft Copilot Studio agent against source documents using 100+ questions and follow-ups. His independent [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) uses LangGraph to answer business questions with SQL."
      },
      zh: {
        question: "WenJun 在 RAG 和 LLM 智能体方面有什么经验？",
        answer: "在联想，WenJun 用 Langflow 和 MCP 开发了按权限检索的助手。Jira 和 Confluence 的更新在 30 秒内即可检索到。他还用 100 多个问题和追问，对照原始文档测试了另一款 Copilot Studio 助手。个人项目 [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) 则用 LangGraph 和 SQL 回答业务问题。"
      },
    },
    {
      id: "certs",
      match: /\b(?:certifications?|certificates?|certs?|certified|credentials?)\b|认证|证书|资质/i,
      en: {
        question: "Which certifications does WenJun hold?",
        answer: "WenJun’s [credentials](https://wenjun78.github.io/portfolio/#credentials) include AWS Certified Machine Learning – Specialty and Databricks Certified Data Engineer Associate. He also holds Microsoft associate certifications in Azure AI engineering, data science, database administration and Power BI data analysis, plus Tableau and SAS credentials."
      },
      zh: {
        question: "WenJun 持有哪些认证？",
        answer: "WenJun 的[专业认证](https://wenjun78.github.io/portfolio/#credentials)包括 AWS 机器学习专项认证、Databricks 数据工程师助理级认证，以及微软 Azure AI 工程、数据科学、数据库管理和 Power BI 数据分析四项认证。他还持有 Tableau 和 SAS 认证。"
      },
    },
    {
      id: "paper",
      match: /\b(?:publications?|papers?|journals?|published|co[ -]?authored|shap|academic performance|undergraduates?)\b|论文|发表|期刊|学业表现/i,
      en: {
        question: "Tell me about WenJun's publication",
        answer: "WenJun is first author of a [2026 paper in Asia Pacific Education Review](https://doi.org/10.1007/s12564-026-10124-y). He compared 20 model configurations on data from 3,639 undergraduates. XGBoost with oversampling reached 73.1% F1. SHAP identified age, mental well-being, extraversion and conscientiousness as the strongest predictors of cumulative GPA."
      },
      zh: {
        question: "介绍一下 WenJun 的论文",
        answer: "WenJun 是这篇 [2026 年发表于《Asia Pacific Education Review》的论文](https://doi.org/10.1007/s12564-026-10124-y)的第一作者。他用 3,639 名本科生的数据比较了 20 种模型配置。过采样后的 XGBoost 取得了 73.1% 的 F1 分数。SHAP 分析显示，年龄、心理健康、外向性和尽责性是预测累计平均绩点最重要的因素。"
      },
    },
    {
      id: "projects",
      match: /\b(?:projects?|portfolio|demos?)\b|作品集|项目|演示/i,
      en: {
        question: "Which projects can I try?",
        answer: "Try [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) for sales and delivery questions or [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) for failure alerts on historical drive data. [MOLOA](https://wenjun78.github.io/portfolio/moloa.html) explores mortgage risk. [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) is this bilingual assistant."
      },
      zh: {
        question: "哪些项目可以让我试一试？",
        answer: "可以用 [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) 查询销售和配送数据，或在 [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 查看基于历史数据的硬盘故障预警。[MOLOA](https://wenjun78.github.io/portfolio/moloa.html) 研究房贷风险。[Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) 就是你正在使用的双语助手。"
      },
    },
    {
      id: "capy",
      match: /\b(?:ask[ _-]?wj|capy|capybara)\b|水豚/i,
      en: {
        question: "Capy, how did he build you?",
        answer: "My reading list is WenJun’s CV and project notes. He built [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) with FastAPI and LangGraph. I look up the relevant passages using keywords and meaning, then use them to answer in English or Chinese."
      },
      zh: {
        question: "Capy，他是怎么把你做出来的？",
        answer: "我的书单很短，只有 WenJun 的简历和项目笔记。他用 FastAPI 和 LangGraph 做了 [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html)。你提问时，我会结合关键词和语义找出相关段落，再用中文或英文回答。"
      },
    },
    {
      id: "contact",
      match: /\b(?:contact|reach|linkedin|connect|get in touch|message him)\b|联系|联络|领英/i,
      en: {
        question: "How can I contact WenJun?",
        answer: "You can message WenJun on [LinkedIn](https://www.linkedin.com/in/wjun/). I keep his email and phone number private."
      },
      zh: {
        question: "如何联系 WenJun？",
        answer: "可以通过 [LinkedIn](https://www.linkedin.com/in/wjun/) 给 WenJun 发消息。他的邮箱和电话号码不公开。"
      },
    },
    {
      id: "leadership",
      match: /\b(?:leadership|team size|led a team|team lead|supervis\w*|manage people|direct reports?|promot\w*|progression)\b|带队|管理团队|领导力|晋升|团队规模/i,
      en: {
        question: "What teams has WenJun led?",
        answer: "WenJun led [Lenovo’s Malaysia team of four](https://wenjun78.github.io/portfolio/#lenovo) on the North America and Fujitsu migrations. Both finished one sprint early. At [Brunei’s Ministry of Education](https://wenjun78.github.io/portfolio/#moe), he supervised two staff and co-led three national studies."
      },
      zh: {
        question: "WenJun 带过哪些团队？",
        answer: "WenJun 带领[联想马来西亚的四人团队](https://wenjun78.github.io/portfolio/#lenovo)完成了北美和富士通两项迁移，都提前一个迭代交付。在[文莱教育部](https://wenjun78.github.io/portfolio/#moe)，他指导两名员工，并共同领导了三项全国性研究。"
      },
    },
    {
      id: "engineering",
      match: /\b(?:data (?:engineer\w*|pipelines?)|esupport|feature stores?|training and serving|kafka|flink|apache doris)\b|特征库|特征存储|数据工程|数据管道/i,
      en: {
        question: "What data engineering work has WenJun done?",
        answer: "At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), WenJun maintained 60+ Kafka and Flink production pipelines with sub-minute synchronisation. For two releases of eSupport’s failure prediction model, he managed a Databricks feature store keyed by device and time, checking that training and serving used consistent inputs."
      },
      zh: {
        question: "WenJun 做过哪些数据工程工作？",
        answer: "在[联想](https://wenjun78.github.io/portfolio/#lenovo)，WenJun 维护了 60 多条 Kafka 和 Flink 生产管道，数据在一分钟内完成同步。他还为 eSupport 故障预测模型的两个版本管理 Databricks 特征库，按设备和时间组织特征，核对训练和在线推理的数据一致性。"
      },
    },
    {
      id: "tycheverse",
      match: /\b(?:tycheverse|transaction classification|isolation forest|campaign conversion)\b|交易分类|营销转化/i,
      en: {
        question: "What did WenJun achieve at Tycheverse?",
        answer: "At [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse), Isolation Forest classified 94.5% of all manually labelled transactions correctly, against 70% for a Z-score baseline. In separate A/B tests, campaigns targeting customers by past purchases increased conversion by 7 percentage points."
      },
      zh: {
        question: "WenJun 在 Tycheverse 取得了哪些成果？",
        answer: "在 [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse)，WenJun 使用孤立森林，对全部人工标注的交易进行分类，准确率为 94.5%，Z 分数基线为 70%。另一个项目按购买记录定位目标客户，A/B 测试中转化率提高了 7 个百分点。"
      },
    },
    {
      id: "moloa",
      match: /\b(?:moloa|mortgages?|freddie mac)\b|房贷|房貸|按揭/i,
      en: {
        question: "How does MOLOA assess mortgage risk?",
        answer: "[MOLOA](https://wenjun78.github.io/portfolio/moloa.html) combines the scores of five XGBoost agents when a loan starts. After six months, a Cox model reassesses risk using payment history. The highest-risk 5% of loans accounted for 37% of defaults over the next 18 months."
      },
      zh: {
        question: "MOLOA 如何评估房贷风险？",
        answer: "[MOLOA](https://wenjun78.github.io/portfolio/moloa.html) 在放款时综合五个 XGBoost 智能体的评分，六个月后再用 Cox 模型结合还款记录重新评估风险。风险最高的 5% 贷款占随后 18 个月违约贷款的 37%。"
      },
    },
    {
      id: "evaluation",
      match: /\bbi[ -]?copilot\b|商业智能助手/i,
      en: {
        question: "How did BI Copilot do on its SQL test?",
        answer: "On a held-out set, [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) matched 43 of 45 reference SQL results. The compiler alone matched 22. In separate development runs, p95 latency fell by 56% to 7.4 seconds. That timing describes those test runs."
      },
      zh: {
        question: "BI Copilot 的 SQL 测试考得怎么样？",
        answer: "在留出测试中，[BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html) 在 45 道 SQL 题中有 43 道与参考结果一致，单独使用编译器时为 22 道。在另一组开发测试中，p95 延迟下降了 56%，降至 7.4 秒。这个延迟只对应开发测试。"
      },
    },
    {
      id: "driveguard",
      match: /\b(?:driveguard|drive failure|failing drives?)\b|硬盘故障/i,
      en: {
        question: "How early did DriveGuard warn?",
        answer: "In a 90-day held-out test, [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) gave a median of 18 days’ warning for failures it detected. Daily alerts were capped at 0.5% of drives."
      },
      zh: {
        question: "DriveGuard 能提前多久预警硬盘故障？",
        answer: "在 90 天的留出测试中，[DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 对已识别的故障提前发出预警，预警时间的中位数为 18 天。每天最多对 0.5% 的硬盘发出警报。"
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

  // Contact privacy never depends on a live model or a remaining question allowance.
  var contact = topics.find(function (topic) { return topic.id === "contact"; });
  function contactReply(text, lang, previous) {
    var direct = /\b(?:e[ -]?mails?|mailbox|gmail|phone|cellphone|(?:contact|mobile|cell) number|whats ?app)\b|[邮郵]箱|[电電][邮郵话話]|[电電]子[邮郵]件|手[机機][号號碼码]/i;
    var followUp = previous && (previous === contact.en || previous === contact.zh) &&
      /\b(?:spell (?:it|that)|another way|his address|personal one|work one|share it)\b|地址|私人的|公司[的呢]|还有其他/i.test(text);
    if (!direct.test(text) && !contact.match.test(text) && !followUp) return null;
    return contact[/[\u4e00-\u9fff]/.test(text) ? "zh" : lang];
  }

  // A loose match is only a labelled suggestion after live help fails, never a substitute for a live question.
  function related(text, lang) {
    if (/\b(?:salary|pay|age|family|personal|medical history|health|home address|street address|phone|e[ -]?mail|private)\b|年龄|薪资|工资|家人|住址|电话|電話|邮箱|郵箱|電郵|电邮|隐私/i.test(text)) return null;
    var matches = topics.filter(function (topic) { return topic.match.test(text); });
    if (matches.length > 1) matches = matches.filter(function (topic) { return topic.id !== "work"; });
    return matches.length === 1 ? matches[0][lang] : null;
  }

  return {
    exact: exact,
    contactReply: contactReply,
    related: related,
    questions: function (lang) { return topics.map(function (topic) { return topic[lang].question; }); },
  };
})();
