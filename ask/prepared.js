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
        answer: "At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), Wen Jun led the October 2026 launch of the Customer Master Data Assistant. It turns plain English into read-only SQL across over 13 million customer records. Wen Jun routed requests by intent, cutting sequential LLM calls by 67–71% to two per query."
      },
      zh: {
        question: "他在联想到底做了什么？",
        answer: "在[联想](https://wenjun78.github.io/portfolio/#lenovo)，Wen Jun 主导开发的客户主数据助手于 2026 年 10 月上线，它将日常语言转换为只读 SQL，供团队查询 1,300 多万条客户记录。他按问题选择所需的智能体，把每次查询的串行模型调用减少了 67–71%，降到两次。"
      },
    },
    {
      id: "rag",
      match: /\b(?:rag|retrieval[ -]augmented|llms?|agents?|langflow|langgraph|mcp|confluence|jira|copilot studio)\b|检索增强|智能体|大模型/i,
      en: {
        question: "What is Wen Jun's experience with RAG and LLM agents?",
        answer: "Wen Jun built a permission-aware search assistant in Langflow with MCP. Jira and Confluence updates became searchable within 30 seconds. He tested a separate Microsoft Copilot Studio agent against source documents using 100+ questions and follow-ups. His independent [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) uses LangGraph to answer business questions with SQL."
      },
      zh: {
        question: "Wen Jun 在 RAG 和 LLM 智能体方面有什么经验？",
        answer: "在联想，Wen Jun 用 Langflow 和 MCP 开发了按权限检索的助手。Jira 和 Confluence 的更新在 30 秒内即可检索到。他还用 100 多个问题和追问，对照原始文档测试了另一款 Copilot Studio 助手。个人项目 [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) 则用 LangGraph 和 SQL 回答业务问题。"
      },
    },
    {
      id: "certs",
      match: /\b(?:certifications?|certificates?|certs?|certified|credentials?)\b|认证|证书|资质/i,
      en: {
        question: "Which certifications does Wen Jun hold?",
        answer: "Wen Jun’s [credentials](https://wenjun78.github.io/portfolio/#credentials) include AWS Certified Machine Learning – Specialty and Databricks Certified Data Engineer Associate. He also holds Microsoft associate certifications in Azure AI engineering, data science, database administration and Power BI data analysis, plus Tableau and SAS credentials."
      },
      zh: {
        question: "Wen Jun 持有哪些认证？",
        answer: "Wen Jun 的[专业认证](https://wenjun78.github.io/portfolio/#credentials)包括 AWS 机器学习专项认证、Databricks 数据工程师助理级认证，以及微软 Azure AI 工程、数据科学、数据库管理和 Power BI 数据分析四项认证。他还持有 Tableau 和 SAS 认证。"
      },
    },
    {
      id: "paper",
      match: /\b(?:publications?|papers?|journals?|published|co[ -]?authored|shap|academic performance|undergraduates?)\b|论文|发表|期刊|学业表现/i,
      en: {
        question: "Tell me about Wen Jun's publication",
        answer: "Wen Jun is first author of a [2026 paper in Asia Pacific Education Review](https://doi.org/10.1007/s12564-026-10124-y). He compared 20 model configurations on data from 3,639 undergraduates. XGBoost with oversampling reached 73.1% F1. SHAP identified age, mental well-being, extraversion and conscientiousness as the strongest predictors of cumulative GPA."
      },
      zh: {
        question: "介绍一下 Wen Jun 的论文",
        answer: "Wen Jun 是这篇 [2026 年发表于《Asia Pacific Education Review》的论文](https://doi.org/10.1007/s12564-026-10124-y)的第一作者。他用 3,639 名本科生的数据比较了 20 种模型配置。过采样后的 XGBoost 取得了 73.1% 的 F1 分数。SHAP 分析显示，年龄、心理健康、外向性和尽责性是预测累计平均绩点最重要的因素。"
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
        answer: "My reading list is Wen Jun’s CV and project notes. He built [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html) with FastAPI and LangGraph. I look up the relevant passages using keywords and meaning, then use them to answer in English or Chinese."
      },
      zh: {
        question: "Capy，他是怎么把你做出来的？",
        answer: "我的书单很短，只有 Wen Jun 的简历和项目笔记。他用 FastAPI 和 LangGraph 做了 [Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html)。你提问时，我会结合关键词和语义找出相关段落，再用中文或英文回答。"
      },
    },
    {
      id: "contact",
      match: /\b(?:contact|reach|linkedin|connect|get in touch|message him)\b|联系|联络|领英/i,
      en: {
        question: "How can I contact Wen Jun?",
        answer: "You can message Wen Jun on [LinkedIn](https://www.linkedin.com/in/wjun/). I keep his email and phone number private."
      },
      zh: {
        question: "如何联系 Wen Jun？",
        answer: "可以通过 [LinkedIn](https://www.linkedin.com/in/wjun/) 给 Wen Jun 发消息。他的邮箱和电话号码不公开。"
      },
    },
    {
      id: "leadership",
      match: /\b(?:leadership|team size|led a team|team lead|supervis\w*|manage people|direct reports?|promot\w*|progression)\b|带队|管理团队|领导力|晋升|团队规模/i,
      en: {
        question: "What teams has Wen Jun led?",
        answer: "Wen Jun led [Lenovo’s Malaysia team of four](https://wenjun78.github.io/portfolio/#lenovo) on the North America and Fujitsu migrations. Both finished one sprint early. At [Brunei’s Ministry of Education](https://wenjun78.github.io/portfolio/#moe), he supervised two staff and co-led three national studies."
      },
      zh: {
        question: "Wen Jun 带过哪些团队？",
        answer: "Wen Jun 带领[联想马来西亚的四人团队](https://wenjun78.github.io/portfolio/#lenovo)完成了北美和富士通两项迁移，都提前一个迭代交付。在[文莱教育部](https://wenjun78.github.io/portfolio/#moe)，他指导两名员工，并共同领导了三项全国性研究。"
      },
    },
    {
      id: "engineering",
      match: /\b(?:data (?:engineer\w*|pipelines?)|esupport|feature stores?|training and serving|kafka|flink|apache doris)\b|特征库|特征存储|数据工程|数据管道/i,
      en: {
        question: "What data engineering work has Wen Jun done?",
        answer: "At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), Wen Jun maintained 60+ Kafka and Flink production pipelines with sub-minute synchronisation. For two releases of eSupport’s failure prediction model, he managed a Databricks feature store keyed by device and time, checking that training and serving used consistent inputs."
      },
      zh: {
        question: "Wen Jun 做过哪些数据工程工作？",
        answer: "在[联想](https://wenjun78.github.io/portfolio/#lenovo)，Wen Jun 维护了 60 多条 Kafka 和 Flink 生产管道，数据在一分钟内完成同步。他还为 eSupport 故障预测模型的两个版本管理 Databricks 特征库，按设备和时间组织特征，核对训练和在线推理的数据一致性。"
      },
    },
    {
      id: "tycheverse",
      match: /\b(?:tycheverse|transaction classification|isolation forest|campaign conversion)\b|交易分类|营销转化/i,
      en: {
        question: "What did Wen Jun achieve at Tycheverse?",
        answer: "At [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse), Isolation Forest classified 94.5% of all manually labelled transactions correctly, against 70% for a Z-score baseline. In separate A/B tests, campaigns targeting customers by past purchases increased conversion by 7 percentage points."
      },
      zh: {
        question: "Wen Jun 在 Tycheverse 取得了哪些成果？",
        answer: "在 [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse)，Wen Jun 使用孤立森林，对全部人工标注的交易进行分类，准确率为 94.5%，Z 分数基线为 70%。另一个项目按购买记录定位目标客户，A/B 测试中转化率提高了 7 个百分点。"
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
        answer: "[DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) gave a median of 18 days’ warning for failures its XGBoost model detected. In a 90-day test, XGBoost flagged 70.8% of failing drives versus 5% for a simple SMART rule. Both methods could flag 0.5% of active drives each day."
      },
      zh: {
        question: "DriveGuard 能提前多久预警硬盘故障？",
        answer: "[DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 的 XGBoost 模型对识别出的故障提前预警，中位数为 18 天。在 90 天的测试中，XGBoost 提前识别了 70.8% 的故障硬盘，简单的 SMART 规则则识别了 5%。两者每天最多可标记 0.5% 的在用硬盘。"
      },
    },
  ];

  // Each follow-up names its subject so it works even after a local answer the server never saw.
  // Keep the full offline menu to one overview per topic.
  function follow(id, en, answer, zh, translation, match) {
    return { id: id, match: match, en: { question: en, answer: answer }, zh: { question: zh, answer: translation } };
  }

  // These broader questions connect several projects without lengthening the offline menu.
  var expertise = [
    follow("intro", "What does Wen Jun work on?",
      "Wen Jun builds AI systems and studies how machine learning can help people make decisions. In [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/), he turns sales questions into database queries. In [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/), he uses sensor data to flag hard drives that may fail.",
      "Wen Jun 主要做什么？",
      "Wen Jun 开发 AI 系统，也研究如何用机器学习辅助决策。他开发的 [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) 能把销售问题转换成数据库查询。[DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 则利用传感器数据，找出可能出现故障的硬盘。",
      /\b(?:who is (?:lau )?wen\s*jun|tell me about (?:lau )?wen\s*jun|what does (?:he|wen\s*jun) do|expertise|speciali[sz]e|background|skills)\b|介绍一下\s*wen\s*jun|主要做什么|擅长什么|他是谁|文俊是谁/i),
    follow("models", "Where has he used machine learning?",
      "Wen Jun used machine learning to spot unusual transactions at Tycheverse and estimate hard drive failure risk in [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/). In [MOLOA](https://wenjun78.github.io/portfolio/moloa.html), he studied how a borrower’s first six months of repayments can change a mortgage risk estimate.",
      "他在哪些项目中用过机器学习？",
      "Wen Jun 在 Tycheverse 用机器学习识别异常交易，也在 [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 中预测硬盘故障风险。他还在 [MOLOA](https://wenjun78.github.io/portfolio/moloa.html) 中研究了如何用借款人前六个月的还款记录重新评估房贷风险。",
      /\b(?:machine learning|ml|predictive model(?:s|ling|ing)?)\b|机器学习|機器學習|预测模型/i),
    follow("research", "What questions has his research explored?",
      "Which factors help a model predict a student’s cumulative GPA? Wen Jun compared 20 model configurations in his [study of student performance](https://doi.org/10.1007/s12564-026-10124-y). In [MOLOA](https://wenjun78.github.io/portfolio/moloa.html), he asked how mortgage risk changes once repayment history becomes available.",
      "他的研究探讨了哪些问题？",
      "哪些因素有助于预测学生的累计平均绩点？Wen Jun 在[学生学业表现研究](https://doi.org/10.1007/s12564-026-10124-y)中比较了 20 种模型配置。在 [MOLOA](https://wenjun78.github.io/portfolio/moloa.html) 中，他研究了如何利用还款记录更新房贷风险评估。",
      /\bresearch(?:er|es)?\b|研究/i),
    follow("applied", "Which applied AI projects has Wen Jun built?",
      "Wen Jun builds tools that answer questions using company data. [BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) turns sales questions into SQL and helps prepare a weekly briefing. At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), he built a search assistant that finds Jira and Confluence updates while respecting each user’s access permissions.",
      "Wen Jun 在应用 AI 方面做过什么？",
      "Wen Jun 用 AI 帮助团队查询业务数据。[BI Copilot](https://wenjun78.github.io/portfolio/bicopilot/) 把销售问题转成 SQL，还能协助生成销售周报。在[联想](https://wenjun78.github.io/portfolio/#lenovo)，他开发了检索助手，让用户查找权限范围内的 Jira 和 Confluence 更新。",
      /\bapplied[ -](?:ai|artificial intelligence)\b|[应應]用\s*(?:AI|人工智能)|(?:AI|人工智能)\s*[应應]用/i),
    follow("science", "What data science work has Wen Jun done?",
      "Wen Jun uses experiments and predictive models to guide decisions. At [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse), A/B tests showed that targeting campaigns by purchase history raised conversion by 7 percentage points. In [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/), he used sensor readings to rank hard drives by their risk of failure within 30 days.",
      "Wen Jun 做过哪些数据科学项目？",
      "Wen Jun 通过实验和预测模型帮助团队做决策。在 [Tycheverse](https://wenjun78.github.io/portfolio/#tycheverse)，A/B 测试显示，根据用户的购买记录推送营销信息，使转化率提高了 7 个百分点。在 [DriveGuard](https://wenjun78.github.io/portfolio/driveguard/) 项目中，他用传感器读数预测硬盘在未来 30 天内发生故障的风险，并按风险高低排序。",
      /\bdata[ -]scien(?:ce|tists?)\b|数据科学|數據科學/i),
  ];

  var cards = topics.concat(expertise, [
    follow("work", "How does Lenovo’s SQL assistant limit access?",
      "At [Lenovo](https://wenjun78.github.io/portfolio/#lenovo), the assistant checks regional permissions and masks restricted fields. It also limits SQL to read-only operations and approved joins.",
      "联想的 SQL 助手如何控制数据访问？",
      "[联想](https://wenjun78.github.io/portfolio/#lenovo)的助手会核对区域权限，遮蔽受限字段。它只允许只读查询，并限制可用的表关联方式。"),
    follow("work", "How did Lenovo’s assistant cut model calls?",
      "Wen Jun routed each question to just the agents it needed. That cut sequential calls from six or seven to two per query. Measuring response time would require a separate test.",
      "联想的助手如何减少模型调用？",
      "Wen Jun 按问题分配任务，只调用必要的智能体。每次查询的串行模型调用从六七次降至两次。这个数字衡量的是调用次数。"),
    follow("work", "How does Lenovo’s assistant find the right fields?",
      "Wen Jun used text-embedding-3-small and pgvector to match questions to database schema definitions. Python and LangChain route each request.",
      "联想的助手如何找到正确的字段？",
      "Wen Jun 用 text-embedding-3-small 和 pgvector 将问题与数据库结构定义匹配，再由 Python 和 LangChain 分配处理任务。"),
    follow("rag", "How did he test the Copilot Studio agent?",
      "He used more than 100 questions and follow-ups, checking the answers against the original SharePoint and Confluence documents.",
      "他如何评测 Copilot Studio 智能体？",
      "他用 100 多个问题和追问来测试，并对照 SharePoint 和 Confluence 的原始文档核实回答。"),
    follow("rag", "How did he make Jira updates searchable?",
      "He built a Langflow assistant with MCP. It made updates from Jira and Confluence searchable within 30 seconds while respecting each user’s permissions.",
      "他如何让用户快速查到 Jira 更新？",
      "他用 Langflow 和 MCP 搭建助手。用户可在 30 秒内搜到 Jira 和 Confluence 的更新，检索结果受用户权限限制。"),
    follow("rag", "Did he try LoRA and QLoRA at Lenovo?",
      "At Lenovo he compared LoRA and 4-bit QLoRA on 7B models, training less than 1% of the parameters. For serving, he used vLLM to batch concurrent requests.",
      "他在联想用过 LoRA 和 QLoRA 吗？",
      "在联想，他用 70 亿参数的模型对比了 LoRA 和 4 位 QLoRA，训练的参数不到 1%。部署时，他使用 vLLM 批量处理并发请求。"),
    follow("engineering", "How did he speed up Lenovo’s migration?",
      "Bash and bulk SQL replaced a Pentaho transfer. Copying the main table went from 4–6 hours to under a minute. Moving and reconciling all 60+ tables took about two hours.",
      "他如何加快联想的数据迁移？",
      "他用 Bash 和批量 SQL 替代 Pentaho 传输，将主表复制时间从 4 至 6 小时缩短至一分钟以内。迁移并核对全部 60 多张表约用两小时。"),
    follow("engineering", "How did he check the Databricks features?",
      "For eSupport he keyed features by device and time. PySpark and SQL checks compared the Bronze, Silver and Gold tables to keep training and serving inputs consistent.",
      "他如何检查 Databricks 中的特征？",
      "在 eSupport 项目中，他按设备和时间组织特征，用 PySpark 和 SQL 核对 Bronze、Silver 和 Gold 各层表，确保训练与在线推理的输入一致。"),
    follow("engineering", "How did he trace pipeline errors?",
      "He compared PostgreSQL records with Apache Doris history to find broker failures and broken links between records. Two tables tracked which countries contributed most to regional validation errors.",
      "他如何排查数据管道错误？",
      "他将 PostgreSQL 记录与 Apache Doris 历史数据对照，排查消息代理故障和记录关联问题。两张统计表帮助他找到各区域校验错误最多的国家。"),
    follow("leadership", "What did he lead in Brunei?",
      "At [Brunei’s Ministry of Education](https://wenjun78.github.io/portfolio/#moe), he supervised two staff and co-led national studies on enrolment, graduate employment and employer satisfaction.",
      "他在文莱带队做过哪些研究？",
      "他在[文莱教育部](https://wenjun78.github.io/portfolio/#moe)指导两名员工，共同牵头开展全国性的入学、毕业生就业和雇主满意度研究。"),
    follow("leadership", "What did his team migrate at Lenovo?",
      "Wen Jun led the Malaysian team on the North America and Fujitsu data migrations. His work included standardising country, currency and tax data and masking customer details under regional rules.",
      "他在联想带队迁移了哪些数据？",
      "Wen Jun 带领马来西亚团队完成了北美和富士通的数据迁移。他的工作包括统一国家、货币和税务数据，并按地区规则对客户信息脱敏。"),
    follow("tycheverse", "How did Tycheverse flag unusual transactions?",
      "Wen Jun tracked experiments in MLflow and deployed an Isolation Forest–LSTM ensemble with Docker and FastAPI. The 94.5% classification result was for Isolation Forest on manually labelled transactions.",
      "Tycheverse 如何发现异常交易？",
      "Wen Jun 用 MLflow 跟踪实验，并通过 Docker 和 FastAPI 部署了孤立森林与 LSTM 的组合模型。94.5% 是孤立森林在人工标注交易上的分类准确率。"),
    follow("tycheverse", "What did he build on AWS at Tycheverse?",
      "His AWS Glue and Lambda pipelines processed over a million records a week. He also combined over 30 sources into eight Tableau dashboards for more than 50 stakeholders.",
      "他在 Tycheverse 如何使用 AWS？",
      "他用 AWS Glue 和 Lambda 搭建的管道每周处理超过一百万条记录。他还整合了 30 多个数据源，制作了八个 Tableau 看板，供 50 多名业务人员使用。"),
    follow("paper", "What predicted GPA in his study?",
      "In the [study of 3,639 undergraduates](https://doi.org/10.1007/s12564-026-10124-y), SHAP highlighted age, mental well-being, extraversion and conscientiousness. These are predictive associations, so the study cannot establish causation.",
      "他的研究发现哪些因素能预测 GPA？",
      "在这项[涉及 3,639 名本科生的研究](https://doi.org/10.1007/s12564-026-10124-y)中，SHAP 分析显示年龄、心理健康、外向性和尽责性最有预测价值。这些关联不能证明因果关系。"),
    follow("paper", "Which AI problems has he studied?",
      "His [independent research](https://wenjun78.github.io/portfolio/#research) includes mortgage risk modelling with MOLOA, medical visual question answering with BiomedCLIP and a retrospective evaluation of cardiac triage models.",
      "他研究过哪些 AI 问题？",
      "他的[独立研究](https://wenjun78.github.io/portfolio/#research)还包括用 MOLOA 评估房贷风险、用 BiomedCLIP 做医学视觉问答，以及回顾性评估心脏病分诊模型。"),
    follow("evaluation", "Why did BI Copilot miss two SQL questions?",
      "Both misses came from choosing the SQL compiler too early. A year-on-year comparison returned only 2018. Conflicting customer filters left the other result empty.",
      "BI Copilot 为什么答错了两道 SQL 题？",
      "两次都是过早交给 SQL 编译器处理。一道同比题只返回了 2018 年的数据，另一道题的客户筛选条件互相冲突，结果为空。"),
    follow("evaluation", "How does BI Copilot check its SQL?",
      "A guard allows a single SELECT on approved tables and limits the row count. A critic compares the result with the question and can request a correction to model-written SQL.",
      "BI Copilot 如何检查 SQL？",
      "执行前会检查 SQL，只允许对获批的数据表执行单条 SELECT，并限制返回行数。评审智能体还会对照问题检查结果，必要时要求模型修改 SQL。"),
    follow("evaluation", "How does BI Copilot automate reports?",
      "A reporting agent finds BI Copilot through its Agent Card and sends six questions over the A2A protocol. It turns the replies into a weekly sales briefing without needing database access.",
      "BI Copilot 如何自动生成报告？",
      "报告智能体通过 Agent Card 找到 BI Copilot，再通过 A2A 协议提交六个问题。它根据回复生成销售周报，无需直接访问数据库。"),
    follow("driveguard", "How did DriveGuard compare with SMART?",
      "In a 90-day test, XGBoost flagged 70.8% of failing drives in the 30 days before failure, compared with 5% for a simple SMART rule. Median warning time was 18 days for XGBoost and 8 days for the rule, each measured on the failures it detected. Both had the same daily alert limit of 0.5% of active drives.",
      "DriveGuard 和 SMART 规则相比如何？",
      "在 90 天的测试中，XGBoost 在硬盘发生故障前 30 天内识别出 70.8% 的故障硬盘，简单的 SMART 规则识别出 5%。按各自识别出的故障计算，XGBoost 的预警时间中位数为 18 天，简单规则为 8 天。两者每天最多可标记 0.5% 的在用硬盘。"),
    follow("driveguard", "How does DriveGuard catch up after a pause?",
      "The [fleet console](https://wenjun78.github.io/portfolio/driveguard/) keeps the last verified results while the workflow retries daily. On 2 January 2027 (UTC), a rerun processed 23 missed days. For the 4 March 2025 replay, model v4 flagged 158 of 31,453 drives for inspection.",
      "DriveGuard 暂停后如何补跑？",
      "暂停期间，[控制台](https://wenjun78.github.io/portfolio/driveguard/)会保留上次验证过的结果，工作流每天重试。2027 年 1 月 2 日（UTC）重新运行时，系统补跑了 23 天的数据。在 2025 年 3 月 4 日的历史回放中，模型 v4 对 31,453 块硬盘评分，标出 158 块供检查。"),
    follow("driveguard", "Can DriveGuard explain an alert?",
      "The [fleet console](https://wenjun78.github.io/portfolio/driveguard/) uses TreeSHAP to show which readings contributed most to an alert. Change a reading in the browser to see how the risk score responds.",
      "DriveGuard 能解释预警原因吗？",
      "[控制台](https://wenjun78.github.io/portfolio/driveguard/)用 TreeSHAP 显示对预警影响最大的读数。还可以直接修改读数，观察风险评分的变化。"),
    follow("driveguard", "Why did DriveGuard leave a 30-day gap?",
      "Each label looks 30 days ahead for failure. Wen Jun left a 30-day gap between training, validation and testing so the labels from one period could not use outcomes from the next.",
      "DriveGuard 为什么要留出 30 天的间隔？",
      "每个标签要看未来 30 天内是否发生故障。Wen Jun 在训练、验证和测试阶段之间各留了 30 天，避免前一阶段的标签用到后一阶段的结果。"),
    follow("moloa", "How does MOLOA combine five risk scores?",
      "The five XGBoost models look at credit, collateral, location, loan terms and borrower characteristics. A PyTorch model combines their scores and a separate network checks where they disagree.",
      "MOLOA 如何整合五项风险评分？",
      "五个 XGBoost 模型分别评估信用、抵押物、地理位置、贷款条款和借款人特征。PyTorch 模型汇总评分，另一个网络检查分歧。"),
    follow("moloa", "Why does MOLOA revisit loans at six months?",
      "That gives the model six months of payments to learn from. In the 2022 sample, the riskiest 5% of loans captured 37% of subsequent defaults over 18 months, versus 25% using origination data alone.",
      "MOLOA 为什么在六个月后重评房贷？",
      "此时模型可以参考六个月的还款记录。在 2022 年的样本中，风险最高的 5% 贷款涵盖了随后 18 个月内 37% 的违约案例。只用放款时的数据则为 25%。"),
    follow("moloa", "When does MOLOA flag a loan for review?",
      "MOLOA flags the highest-risk 5% of loans at six months. Once a payment becomes 60 days overdue, the loan goes to a human reviewer regardless of its earlier rank.",
      "MOLOA 何时会标记贷款供人工复核？",
      "MOLOA 在第六个月标记风险最高的 5% 贷款。只要还款逾期达到 60 天，无论之前的排名如何，都会转交人工复核。"),
    follow("capy", "Capy, how do you find the right notes?",
      "I combine BM25 keyword search with embeddings that match similar meanings. I merge the rankings, check the passages and can reword the search once if nothing fits.",
      "Capy，你是怎么找到相关资料的？",
      "我用 BM25 搜索关键词，再用向量查找语义相近的内容。我会合并排名、核对段落。如果没有合适的资料，我可以换个说法再搜一次。"),
    follow("capy", "Capy, how was your search tested?",
      "In [offline keyword tests](https://wenjun78.github.io/portfolio/ask-wj.html), the expected note appeared in my top three results for 220 of 220 English questions and 10 of 10 Chinese questions. Answer accuracy needs a separate test.",
      "Capy，你的检索效果是怎么测的？",
      "在[离线关键词测试](https://wenjun78.github.io/portfolio/ask-wj.html)中，220 道英文题和 10 道中文题的目标资料都排在前三。这项测试衡量检索效果，回答准确率还需要单独评估。"),
    follow("capy", "Capy, what does your dashboard show?",
      "On the live site, Wen Jun can review each question, the notes I retrieved and the prompt version I used. Those details help him spot when my search missed a relevant passage.",
      "Capy，你的管理看板会显示什么？",
      "在正式网站上，Wen Jun 能看到每次提问、我检索到的资料和使用的提示词版本。这些记录能帮助他判断我有没有漏掉关键资料。"),
  ]);

  function normal(text) {
    return text.toLowerCase().replace(/wenjun/g, "wen jun").replace(/[’‘]/g, "'")
      .replace(/\s+/g, " ").trim().replace(/[?.!。！？]+$/, "");
  }

  // Index both translations together so switching languages cannot repeat a selected question.
  var byQuestion = new Map();
  cards.forEach(function (card) {
    ["en", "zh"].forEach(function (lang) {
      byQuestion.set(normal(card[lang].question), { card: card, item: card[lang] });
    });
  });
  function exact(text) {
    var entry = byQuestion.get(normal(text));
    return entry ? entry.item : null;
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

  function general(topic) {
    return topic.id === "work" || topic.id === "projects" || topic.id === "capy";
  }

  // A loose match is only a labelled suggestion after live help fails, never a substitute for a live question.
  function related(text, lang) {
    if (/\b(?:salary|pay|age|family|personal|medical history|health|home address|street address|phone|e[ -]?mail|private)\b|年龄|薪资|工资|家人|住址|电话|電話|邮箱|郵箱|電郵|电邮|隐私/i.test(text)) return null;
    var matches = topics.filter(function (topic) { return topic.match.test(text); });
    var fields = expertise.filter(function (topic) { return topic.match.test(text); });
    if (fields.length > 1 && matches.every(general)) fields = [fields[fields.length - 1]];
    if (fields.length && matches.every(general)) {
      return fields.length === 1 ? fields[0][lang] : null;
    }
    if (matches.length > 1) matches = matches.filter(function (topic) { return topic.id !== "work"; });
    return matches.length === 1 ? matches[0][lang] : null;
  }

  // For suggestions only, prefer a project name over general terms like "agents" or "project".
  var priority = ["evaluation", "driveguard", "moloa", "tycheverse", "leadership", "certs", "paper",
    "engineering", "rag", "work", "projects", "contact", "capy"].map(function (id) {
      return topics.find(function (topic) { return topic.id === id; });
    });
  function subject(text, previous) {
    var named = priority.find(function (topic) { return topic.match.test(text); });
    if (!named || general(named)) {
      var field = expertise.find(function (topic) { return topic.match.test(text); });
      if (field) return field.id;
    }
    if (named) return named.id;
    if (previous && /\b(?:it|its|these|that|those|they|them|one)\b|这个|那个|它|其中/i.test(text)) return previous;
    if (/\b(?:databricks|data migrations?|pipelines?|pyspark|etl)\b|数据迁移|数据质量/i.test(text)) return "engineering";
    if (/\b(?:lora|qlora|generative ai|genai|embeddings?|langchain)\b|生成式|微调/i.test(text)) return "rag";
    if (/\b(?:research|studies|researcher)\b|研究/i.test(text)) return "paper";
    if (/\b(?:teams?|led|brunei|manage|manager)\b|带领|团队|文莱/i.test(text)) return "leadership";
    if (/\b(?:sql|ai|engineering)\b|人工智能|工程师/i.test(text)) return "work";
    if (/\b(?:more|why|how|what else)\b|哪些|怎么|如何|呢|更多|具体|为什么/i.test(text)) return previous;
    return "";
  }

  // After a topic runs out, bridge to a related part of the portfolio.
  var nearby = {
    intro: ["applied", "science", "research", "models"],
    research: ["paper", "moloa", "models"],
    models: ["moloa", "tycheverse", "driveguard", "paper"],
    applied: ["evaluation", "rag", "capy"],
    science: ["tycheverse", "driveguard", "paper"],
    work: ["rag", "engineering", "leadership"],
    rag: ["capy", "evaluation", "work"],
    engineering: ["work", "driveguard", "tycheverse"],
    leadership: ["engineering", "work", "tycheverse"],
    projects: ["evaluation", "driveguard", "moloa", "capy"],
    capy: ["rag", "evaluation", "projects"],
    evaluation: ["work", "rag", "capy"],
    driveguard: ["engineering", "moloa", "tycheverse"],
    moloa: ["paper", "driveguard", "projects"],
    tycheverse: ["engineering", "driveguard", "leadership"],
    paper: ["moloa", "leadership", "driveguard"],
    certs: ["engineering", "rag", "tycheverse"],
  };

  function suggest(lang, count, history, previous) {
    var asked = new Set();
    var seen = new Set();
    var focus = "";
    (history || []).forEach(function (text) {
      var entry = byQuestion.get(normal(text));
      if (entry) asked.add(entry.card);
      focus = entry ? entry.card.id : subject(text, focus);
    });
    (previous || []).forEach(function (text) {
      var entry = byQuestion.get(normal(text));
      if (entry) seen.add(entry.card);
    });

    var pool = cards.filter(function (card) { return !asked.has(card); });
    for (var i = pool.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = pool[i];
      pool[i] = pool[j];
      pool[j] = tmp;
    }
    var result = [];
    var used = new Set();
    var groups = new Set();
    function take(card) {
      if (result.length >= count || used.has(card)) return;
      result.push(card[lang].question);
      used.add(card);
      groups.add(card.id);
    }

    // Shuffle away the previous set first. On the landing page give each subject one slot.
    var fresh = pool.filter(function (card) { return !seen.has(card); });
    if (!focus) {
      // Lead each new hand with a question about Wen Jun's areas of work.
      const overview = fresh.find(card => expertise.includes(card));
      if (overview) take(overview);
      fresh.forEach(function (card) {
        if (result.length < Math.ceil(count / 2) && card !== contact && topics.includes(card)) take(card);
      });
    }
    fresh.forEach(function (card) { if (card.id === focus) take(card); });
    fresh.forEach(function (card) {
      if ((nearby[focus] || []).includes(card.id) && !groups.has(card.id)) take(card);
    });
    fresh.forEach(function (card) { if (card !== contact && !groups.has(card.id)) take(card); });
    fresh.forEach(take);
    pool.forEach(take);
    return result;
  }

  return {
    exact: exact,
    contactReply: contactReply,
    related: related,
    suggest: suggest,
    questions: function (lang) { return topics.map(function (topic) { return topic[lang].question; }); },
  };
})();
