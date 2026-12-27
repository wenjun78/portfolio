# Wen Jun Lau · AI engineering and applied research

[Portfolio](https://wenjun78.github.io/portfolio/) · [Experience](https://wenjun78.github.io/portfolio/#approach) · [Ask WJ](https://wenjun78.github.io/portfolio/ask/) · [Publications](https://wenjun78.github.io/portfolio/publications.html)

![](https://user-images.githubusercontent.com/74038190/240906093-9be4d344-6782-461a-b5a6-32a07bf7b34e.gif)

## About Wen Jun

Wen Jun joined Lenovo Malaysia as an AI Data Engineer in April 2025 and became an AI System Engineer in February 2026. His work covers the questions users ask, the data behind each answer and the controls that govern access.

- **Lenovo** · Wen Jun led development of the Customer Master Data Assistant on Lenovo AI-Verse. In production since October 2026, it uses NL-to-SQL to query 13M+ customer records. OpenAI’s text-embedding-3-small and pgvector retrieve schema definitions for 720+ fields across 60+ tables. Rule-based routing with Python and LangChain reduced sequential LLM calls from 6–7 to 2 per query (67–71%).
- **AI services** · Wen Jun explored adapting 7B-class models to master data queries with LoRA and 4-bit QLoRA, training less than 1% of their parameters. He deployed AI services with Docker and Kubernetes (2–3 replicas) and used vLLM to batch concurrent requests.
- **Knowledge retrieval** · The MCP-enabled RAG assistant he built in Langflow made Jira and Confluence updates searchable within 30 seconds through permission-aware incremental indexing. He built a separate Copilot Studio agent and tested it on 100+ questions, including follow-ups.
- **Data engineering** · He maintained 60+ production Kafka and Flink pipelines with sub-minute synchronisation. He compared PostgreSQL records with Apache Doris history to trace broker failures and broken links. Two auto-updating tables showed which countries contributed most to regional validation errors.
- **Feature engineering** · He managed eSupport’s shared Databricks feature store across two model releases. PySpark and SQL checks reconciled Bronze, Silver and Gold tables and kept features consistent for training and serving.
- **AI governance** · Wen Jun worked with 70+ global and local stakeholders to define ownership, regional access and lifecycle rules. He implemented three SQL security layers covering read-only access and approved joins, injection checks and Python filters for regional access and field masking. He validated 50+ cases and automated regression and access tests.
- **AI-assisted orders** · Wen Jun compared API logs with backend engineers and traced a missing retail price to a past pricing date that bypassed the live pricing service.
- **Data migration** · Wen Jun led Malaysia’s team of four on the North America and Fujitsu migrations through staging, SIT, UAT, PREP and PROD. Both finished one sprint early. In the North America migration he identified sensitive records by country and region, masked account names and replaced customer IDs with privacy IDs to restrict lookups. He built in monitoring and recovery for failed loads. He replaced Pentaho jobs with Bash and bulk SQL on Amazon Linux. Copy time for the main table fell from **4–6 hours to less than a minute**. He migrated and reconciled **60+ tables in about 2 hours** with **zero row-count mismatches**.
- **Tycheverse** · Across all manually labelled transactions, Isolation Forest achieved 94.5% classification accuracy versus 70% for the Z-score baseline, a **35% relative improvement**. Wen Jun tracked experiments in MLflow and deployed an Isolation Forest–LSTM ensemble with Docker and FastAPI. Targeted campaigns increased conversion by **7 percentage points** in A/B tests. AWS Glue and Lambda pipelines processed 1M+ records weekly, and eight Tableau dashboards consolidated 30+ sources for 50+ stakeholders.
- **Ministry of Education, Brunei Darussalam** · Wen Jun progressed from Power BI Developer to Data Analyst in four months and supervised two staff. He co-led three national studies on enrolment, graduate employment and employer satisfaction, set reporting requirements for participating institutions and tracked milestones with government departments. His reports informed four policy recommendations. He reduced survey costs by 15% through experimental design and forecast enrolment at below 5% MAPE. He built three Power BI dashboards for 100+ stakeholders and saved 10 hours a week by automating data processing. Training 20+ staff saved an estimated BND 20,000 in external training costs.
- **Independent AI/ML research** · Wen Jun collaborated with Universiti Brunei Darussalam on student outcomes from February 2024 to April 2025. His other research spans mortgage risk, medical imaging and cardiac triage. The [case studies](https://wenjun78.github.io/portfolio/#work) give the datasets, comparisons and limitations.

**Education** · MS in Computer Science (AI) at Georgia Tech, part-time and in progress. Master of Digital Public Health at Universiti Brunei Darussalam (2025, Distinction and University Book Prize) and Master of Applied Statistics at the University of Malaya (2021, Distinction).

**Programming languages** · Python, SQL, Java, Rust, Bash, R, PowerShell and SAS.

## Live Demos :rocket:

Click and try them in your browser — no installation needed.

### Flagship

- **[BI Copilot](https://wenjun78.github.io/portfolio/bicopilot.html)** ([live app](https://wenjun78.github.io/portfolio/bicopilot/)) — A LangGraph, FastAPI and React assistant answers questions about 99,441 Olist orders. Its compiler covers 19 business metrics. An LLM handles other queries using definitions retrieved through BM25 and vector search with reciprocal rank fusion. The system matched **43 of 45 held-out results (96%)**, compared with **22 of 45 (49%)** for the compiler alone. Across two development runs of 60 questions each (50 with reference SQL), protecting valid SQL from rewrites cut p95 latency by **56%** (16.9 to 7.4 seconds) and estimated cost per question by **43.6%** (US$0.0312 to US$0.0176). The second development run achieved a mean DeepEval answer correctness score of **0.97** on the 50 answers with reference SQL.
  - Automated tests covered SQL, retrieval and access controls. Langfuse traced model calls. Two Kubernetes replicas shared a Redis cache and passed 558/558 health checks during a rolling restart.
  - In a separate CPU experiment with 48 training pairs and 0.055% trainable parameters, Qwen2.5-Coder-0.5B matched 5 of 12 reference SQL results with LoRA and 7 of 12 with 4-bit QLoRA. QLoRA used about 20% less peak memory. In a batch of four concurrent requests, vLLM reused about 60% of prompt tokens via prefix KV caching.
  - A separate weekly reporting agent reads BI Copilot’s Agent Card and sends six questions over JSON-RPC using Agent2Agent (A2A). It compiles the responses into a weekly sales briefing without direct database access.
- **[DriveGuard](https://wenjun78.github.io/portfolio/driveguard.html)** ([fleet console](https://wenjun78.github.io/portfolio/driveguard/)) — XGBoost ranked failure risk in a sample of **33,144 Backblaze drives**. With daily alerts capped at 0.5% of active drives during a 90-day test, it flagged **85 of 120 failures (71%)** in the preceding 30 days. The SMART rule flagged **6 of 120 (5%)**. Median warning time among detected failures rose from **8 to 18 days**. Databricks handles drift monitoring and retraining, MLflow tracks model versions in Unity Catalog and TreeSHAP explains alerts.
- **[Ask WJ](https://wenjun78.github.io/portfolio/ask-wj.html)** ([live app](https://wenjun78.github.io/portfolio/ask/)) — A bilingual assistant uses keyword and vector search over curated portfolio notes. In [offline keyword retrieval tests](https://wenjun78.github.io/portfolio/ask-wj.html#search-evaluation), the expected note ranked in the top three for **220/220 English questions** and **10/10 Chinese questions**. It ranked first for 185 English and nine Chinese questions. Generated answer accuracy needs separate evaluation.
- **[MOLOA](https://wenjun78.github.io/portfolio/moloa.html)** ([interactive demo](https://wenjun78.github.io/MOLOA/demo/moloa_demo.html)) — The three-phase multi-agent system assesses applications, ranks loans at month six and flags distress for human review. A PyTorch attention router combines the scores of five XGBoost agents at origination. The origination benchmark compared **10 architectures on 50,000 Freddie Mac loans**. Combining origination data with six months of payments achieved **0.836 cross-validated Cox concordance** on 48,889 loans still at risk. The highest-risk 5% accounted for **37% of defaults** in the next 18 months.
  - Wen Jun independently extended the research to an observational study of **399,996 mortgages** originated in 2018–2025, including the original 2022 sample. After inverse probability weighting, the share current or paid off was **10.7 percentage points higher** for trial-plan entrants than controls at six months (2,567 entrants) and **6.1 points higher** at twelve months (2,074 entrants, 95% CI 3.9–8.3). Unmeasured differences between groups may explain part of the association.
- **[RefVision — Referee Signal Recognition](https://wenjun78.github.io/FIFA/RefVision/docs/refvision.html)** (MediaPipe, JavaScript) — a camera reads the referee's signals (free kicks, penalty, advantage, VAR, cards) and logs each decision in real time — fully on-device, no cloud, no LLM.
- **[Penalty Save Simulation](https://wenjun78.github.io/FIFA/PenaltySaver/vr_penalty_saver.html)** (Three.js, WebXR) — first-person VR goalkeeper simulation with physics-based ball flight and research-calibrated penalty-anticipation cues.

## Selected AI & Machine Learning Projects

The [healthcare project index](https://wenjun78.github.io/portfolio/healthcare/) summarises the five evaluations in medical imaging and cardiac triage. Each project documents its sample, comparison, results and limitations.

### 1. [Medical Visual Question Answering with BiomedCLIP](https://huggingface.co/spaces/wenjun78/medvqa)

**Multimodal AI | Vision-Language Models**

**[🤗 Try the Hugging Face Demo](https://huggingface.co/spaces/wenjun78/medvqa)** · [Methods and results](https://wenjun78.github.io/portfolio/healthcare/medical-vqa/)

Wen Jun independently developed a system that answers questions about medical images.

- Compared a *ResNet50–Transformer* baseline against a biomedical vision-language model based on *BiomedCLIP*.
- Evaluated performance using the *SLAKE* dataset, including **1,061 English-language test question-answer pairs**.
- Achieved **83.88% exact-match accuracy** with the BiomedCLIP-based model, outperforming the baseline's **80.87%**.
- Investigated model ensembles, semantic evaluation and errors involving medical terminology.

**Technologies:** Python, PyTorch, BiomedCLIP, Transformers, NLP, Computer Vision

### 2. [Malaysian Sign Language Recognition Using MediaPipe and BiLSTM](https://huggingface.co/spaces/wenjun78/gesture)

**Deep Learning | Computer Vision | Sequence Modelling**

**[🤗 Try the Hugging Face Demo](https://huggingface.co/spaces/wenjun78/gesture)**

Developed a sign-language recognition model that converts sequences of human body, hand and facial landmarks into gesture predictions.

- Extracted landmark sequences using *MediaPipe Holistic* and trained a *Bidirectional LSTM* network to recognise **30 sign-language gestures**.
- Processed **2,975 gesture sequences**, using training, validation and test splits.
- Achieved **97.65% test accuracy** and implemented video-based gesture prediction.
- Evaluated predictions using classification metrics and confusion matrices.

**Technologies:** Python, PyTorch, MediaPipe, BiLSTM, OpenCV, Scikit-learn

### 3. [Pneumonia Detection with Explainable Deep Learning](https://huggingface.co/spaces/wenjun78/pneumonia_detection)

**Medical Imaging | CNNs | Explainable AI**

**[🤗 Try the Hugging Face Demo](https://huggingface.co/spaces/wenjun78/pneumonia_detection)** · [Methods and results](https://wenjun78.github.io/portfolio/healthcare/pneumonia-xai/)

Developed and compared deep learning models to classify chest X-ray images as normal or pneumonia, with explainable AI techniques to visualise model predictions.

- Benchmarked **5 deep learning architectures**: *VGG16, ResNet50, DenseNet121, EfficientNetB0* and *ConvNeXt-Tiny*.
- Achieved **94.23% test accuracy** and **95.42% pneumonia-class F1** with *VGG16* on **624 test images**.
- Applied *Grad-CAM++* and *LIME* to visualise image regions associated with predictions.
- Compared precision, recall, F1, ROC-AUC and PR-AUC to assess classification performance.

**Technologies:** Python, TensorFlow, Keras, Transfer Learning, Grad-CAM++, LIME

### 4. [Blood Cell Classification with Explainable AI](https://huggingface.co/spaces/wenjun78/blood_cell)

**Image Classification | Deep Learning | XAI**

**[🤗 Try the Hugging Face Demo](https://huggingface.co/spaces/wenjun78/blood_cell)** · [Methods and results](https://wenjun78.github.io/portfolio/healthcare/blood-cell-xai/)

Developed a deep learning comparison study for classifying microscopic blood-cell images into eight categories, with a focus on model performance and interpretability.

- Compared *VGG16, DenseNet121, EfficientNetB3* and *ConvNeXt-Tiny* across **8 blood-cell classes**.
- Achieved **96.78% test accuracy** and **96.65% macro F1** with *VGG16* on **2,140 test images**.
- Used *Grad-CAM++* and *LIME* to explain VGG16 predictions.
- Evaluated classification performance using precision, recall, F1 and ROC/PR curves.

**Technologies:** Python, TensorFlow, Keras, VGG16, Grad-CAM++, LIME

### 5. [Bone Fracture Detection and Classification Using YOLO12](https://huggingface.co/spaces/wenjun78/bonefracture)

**Object Detection | Medical Imaging**

**[🤗 Try the Hugging Face Demo](https://huggingface.co/spaces/wenjun78/bonefracture)** · [Methods and results](https://wenjun78.github.io/portfolio/healthcare/fracture-detection/)

Developed a YOLO-based object detection approach to locate and classify bone-fracture patterns in medical images.

- Trained *YOLO12n* on the **1,539-image HBFMID dataset**, covering **10 classes**, including healthy and fracture categories.
- Achieved **94.1% mAP@50**, **50.02% mAP@50–95** and **96.12% precision** on the **64-image test set**.
- Evaluated per-class performance, detection confidence and predicted bounding boxes.
- Visualised fracture detections to assess localisation and classification quality.

**Technologies:** Python, Ultralytics YOLO12, PyTorch, OpenCV, Object Detection

---

## Publications :page_facing_up:

[Explore the publications page](https://wenjun78.github.io/portfolio/publications.html) for the peer-reviewed article, research summary, DOI and citation download.

Lau, W. J., & Abdul Rahman, H. (2026). *Predicting academic performance through machine learning: integrating demographic, psychological, and behavioral predictors using explainable AI.* Asia Pacific Education Review. [doi:10.1007/s12564-026-10124-y](https://doi.org/10.1007/s12564-026-10124-y)

As first author, Wen Jun led the analysis of **3,639 students** across **20 model configurations**. XGBoost with oversampling achieved **73.1% F1**, **71.3% AUC-PR** and **94.6% ROC-AUC**. SHAP identified age, mental well-being, extraversion and conscientiousness as the strongest predictors of cumulative grade point average.

## Dashboards & Analytics :bar_chart:

[Explore professional dashboard and analytics case studies](https://wenjun78.github.io/portfolio/dashboards.html).

- **Education Statistics 2022–2024** — Ministry of Education, Brunei
- **Employer Satisfaction Survey 2022–2023** — Ministry of Education, Brunei
- **Graduate Employment Study 2022–2024** — Ministry of Education, Brunei
- **User Monetisation & Marketing ROI Dashboard** — Tycheverse, Malaysia

These summaries describe internal work; employer dashboards and source datasets are not publicly shared.

## More Projects :writing_hand:

Additional work in reinforcement learning, predictive modelling, experimentation, explainable AI and applied analytics. Linked entries open the corresponding analysis or interactive dashboard.

### Clinical Decision Support (Research)

#### [ACS Triage & Reinforcement Learning](https://wenjun78.github.io/portfolio/healthcare/cardiac-triage/)

The retrospective study evaluated two-class acute coronary syndrome (ACS) triage on **17,692 visits from 9,213 patients**. Five-fold cross-validation kept all visits from a given patient together.

- A random forest using *Bio_ClinicalBERT* embeddings and 180 structured features achieved **84.6% accuracy** and **0.778 macro F1**.
- A separate safety-weighted **Double DQN** reached **96.0% sensitivity** for major adverse cardiac event (MACE) labels extracted from clinical notes. Both models are research prototypes.

**Technologies:** Python, PyTorch, Bio_ClinicalBERT, Random Forest, Double DQN

### Explainable AI

#### [NASA Turbofan Engine Remaining Useful Life Prediction](https://wenjun78.github.io/portfolio/XAI/xai_dashboard.html)

**Predictive Maintenance | Time-Series Forecasting | Explainable AI**

**[📊 View Interactive XAI Dashboard](https://wenjun78.github.io/portfolio/XAI/xai_dashboard.html)**

Built an interactive dashboard that explains remaining useful life (RUL) predictions and helps explore engine maintenance risk.

- Explored the *NASA C-MAPSS FD001* dataset with **100 test engines**, using an *LSTM-attention* predictive-maintenance approach.
- Visualised predicted versus actual RUL, engine risk categories and sensor-degradation trends.
- Added feature-importance views, what-if analysis and per-engine prediction details to help interpret model outputs.

**Technologies:** Python, LSTM, Attention, Explainable AI, Time-Series Analysis, Interactive Dashboards

### Data Science & Analytics

#### [Loan Repayment Prediction](https://wenjun78.github.io/portfolio/project/LoanRepay/DS_LoanRepayment_Lau.html)

**Credit Risk | Supervised Classification | Model Comparison**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/LoanRepay/DS_LoanRepayment_Lau.html)**

Analysed loan application, payment and underwriting data to develop predictive models for loan-quality classification.

- Explored **577,682 loan applications**, including a reported **459,393 unique applicants**, and joined application, payment and underwriting records.
- Compared *Logistic Regression, Decision Tree, Random Forest* and *XGBoost*, including feature engineering, feature selection and a stratified train/test split.
- The notebook reports **98.42% accuracy, 84.63% F1 and 91.82% recall** for *XGBoost* on its evaluation set.
- **Caution:** Some selected predictors, such as funding or payment-status fields, may become available only after a lending decision, creating potential target leakage. The scores should not be interpreted as validated pre-origination credit-risk performance.

**Technologies:** Python, Pandas, Scikit-learn, XGBoost, Feature Engineering, Classification

#### [Car Price Prediction](https://wenjun78.github.io/portfolio/project/Carsale/prediction_model.html)

**Regression | Feature Engineering | Model Comparison**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/Carsale/prediction_model.html)**

Developed and compared regression models for estimating used-car prices from vehicle characteristics and historical sales data.

- Cleaned and prepared approximately **95,424 vehicle records**, engineering age, mileage and condition-related features.
- Compared *Random Forest, XGBoost* and *Gradient Boosting* using RMSE, MAE and R².
- The reported *Random Forest* evaluation achieved **R² ≈ 0.98** and **MAE ≈ 2,427** in the dataset's price units.

**Technologies:** Python, Scikit-learn, XGBoost, Pandas, Feature Engineering

#### [Oil Palm Production Prediction](https://wenjun78.github.io/portfolio/project/oilpalm/oilproduction_prediction_LauWJ.html)

**Time-Series Forecasting | Agriculture | Predictive Analytics**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/oilpalm/oilproduction_prediction_LauWJ.html)**

Forecasted monthly oil palm production using historical production, weather and plantation data.

- Engineered seasonal, rainfall, fertiliser and production-lag features from **132 monthly observations**.
- Compared regression and tree-based models, including *Random Forest, Gradient Boosting* and *XGBoost*.
- Produced forecasts for January–March 2024; the selected tuned *XGBoost* model reported approximately **14.1% MAPE** on the evaluation split.

**Technologies:** Python, XGBoost, Scikit-learn, Time-Series Feature Engineering, Regression

#### [A/B Testing: UX Redesign on Conversion & Engagement](https://wenjun78.github.io/portfolio/project/abtest_ux/abtest_ux.html)

**Experimentation | Hypothesis Testing | Product Analytics**

**[📊 View A/B Test Report](https://wenjun78.github.io/portfolio/project/abtest_ux/abtest_ux.html)**

Analysed a **synthetic A/B-test dataset** comparing an existing product-page design with a redesigned version.

- Evaluated conversion rate, bounce rate and time on page using proportion tests and a two-sample t-test.
- Found an approximately **22% lower bounce rate** and **18% longer time on page** in the test group.
- Reported that the **conversion difference was not statistically significant**, separating engagement improvements from conversion claims.

**Technologies:** Python, Pandas, SciPy, Statsmodels, Hypothesis Testing

#### [A/B Testing: Discount Impact on GMV & ROI](https://wenjun78.github.io/portfolio/project/abtest_gmv/abtest_gmv.html)

**Experimentation | Commercial Analytics | Statistical Testing**

**[📊 View A/B Test Report](https://wenjun78.github.io/portfolio/project/abtest_gmv/abtest_gmv.html)**

Analysed a **synthetic experiment** comparing a checkout discount with a no-discount control group.

- Evaluated the effect of a **10% discount** on average gross merchandise value (GMV) using a two-sample t-test.
- Recorded **16.32% higher average GMV** in the test group in the simulated dataset.
- Compared the simulated uplift with promotional discount costs to discuss commercial trade-offs; GMV is not the same as net profit.

**Technologies:** Python, Pandas, SciPy, A/B Testing, GMV Analysis

#### [User Segmentation & In-App Purchase Behaviour Analysis](https://wenjun78.github.io/portfolio/project/cusseg/customer_segmentation_20250109.html)

**Customer Analytics | K-Means | Unsupervised Learning**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/cusseg/customer_segmentation_20250109.html)**

Segmented **2,000 synthetic customer records** using demographic, spending and purchase-frequency attributes to explore differentiated marketing strategies.

- Standardised **5 numerical features** and used *K-Means* with elbow and silhouette analysis to assess candidate cluster counts.
- Selected **4 customer segments** for the final interpretation, based on an elbow at k=4, although the **highest silhouette score was approximately 0.48 at k=5**.
- Profiled segment characteristics and visualised cluster separation with *PCA* to propose tailored engagement strategies.

**Technologies:** Python, Pandas, Scikit-learn, K-Means, PCA, Customer Analytics

#### User Journey & Conversion Funnel Analysis

**Product Analytics | Funnel Analysis | Sequential Pattern Mining**

Analysed customer activity sequences to understand how users progressed through different stages of a journey, where drop-offs occurred, and which behaviours were associated with engagement and conversion.

- Mapped stage-to-stage customer transitions using *funnel analysis* and *Sankey diagrams* to visualise common paths and identify drop-off points.
- Explored behavioural relationships with *Apriori association rules* and *sequential-pattern mining*, focusing on frequently occurring actions and event sequences.
- Interpreted patterns across customer groups to inform hypotheses for targeted engagement, personalised promotions and conversion improvements.

**Technologies:** Python, Pandas, Funnel Analysis, Sankey Diagrams, Apriori, Sequential-Pattern Mining

#### [Anomaly Detection in User Transaction Behaviour](https://wenjun78.github.io/portfolio/project/anomaly/Anomaly%20Detection.html)

**Anomaly Detection | Time Series | Statistical & Deep Learning Methods**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/anomaly/Anomaly%20Detection.html)**

This demonstration uses a **366-day synthetic time series containing 57 labelled anomalies**. The Tycheverse classification accuracy figures come from a separate comparison on manually labelled transactions.

- Benchmarked **15 detection methods**, including *Isolation Forest, IQR, SVM* and *LSTM Autoencoder*, using precision, recall and F1 against synthetic anomaly labels.
- The LSTM autoencoder achieved **0.98 F1, 1.00 precision and 0.96 recall** across the full synthetic series, including the days used for training.
- Compared ensemble agreement and false-positive/false-negative trade-offs for anomaly screening.

**Technologies:** Python, Scikit-learn, LSTM Autoencoder, Isolation Forest, Time-Series Analysis

#### [Transaction Security: A/B Testing & Risk Pattern Analysis](https://wenjun78.github.io/portfolio/project/trans_security/transactionsec.html)

**Fraud Analytics | Hypothesis Testing | Classification Evaluation**

**[📊 View Project Analysis](https://wenjun78.github.io/portfolio/project/trans_security/transactionsec.html)**

Evaluated fraud indicators and standard versus extra verification using **1,000 synthetic transaction records**.

- Compared simulated fraud rates with a two-proportion z-test, reporting **78.88%** under standard verification versus **24.38%** under extra verification (**54.5 percentage-point difference**).
- Analysed flagged-transaction performance at **52.00% recall** and **51.41% precision**, highlighting missed fraud and false-positive trade-offs.
- Examined risk-pattern categories to discuss how verification rules can impact legitimate customers.
- **Caution:** The dataset was generated for demonstration, so group differences are not proof that extra verification causes lower fraud rates in a real deployment.

**Technologies:** Python, Pandas, Hypothesis Testing, Fraud Analytics, Confusion Matrix

<!----- **[Web Scraping](https://wenjun78.github.io/portfolio/project/Python/Web_Scraping/Web_Scraping.html)**

### ML Foundations (R notebooks)

[Feature Selection](https://wenjun78.github.io/portfolio/Feature%20Selection.html) · [Regularized Linear Modeling](https://wenjun78.github.io/portfolio/Regularized%20Linear%20Regression.html) · [Dimensionality Reduction](https://wenjun78.github.io/portfolio/Dimensionality%20Reduction.html) · [Lazy Learning](https://wenjun78.github.io/portfolio/Lazy%20Learning.html) · [Naive Bayes](https://wenjun78.github.io/portfolio/Naive%20Bayes.html) · [Decision Tree](https://wenjun78.github.io/portfolio/Decision%20Tree.html) · [Forecasting](https://wenjun78.github.io/portfolio/Forecasting.html) · [Black Box](https://wenjun78.github.io/portfolio/Black%20Box.html) · [Apriori Association Rules](https://wenjun78.github.io/portfolio/Apriori%20Association.html) · [Specialized ML Topics](https://wenjun78.github.io/portfolio/Specialized%20Machine%20Learning%20Topics.html) · [Big Data Longitudinal Analysis](https://wenjun78.github.io/portfolio/Big%20Data%20Longitudinal%20Analysis.html) · [Function Optimization](https://wenjun78.github.io/portfolio/Optimization.html) · [Deep Learning](https://wenjun78.github.io/portfolio/DeepLearning.html)-->

<!----Data Visualization Dashboards:
- **[Malaysian Car Market Analysis](https://app.powerbi.com/view?r=eyJrIjoiZGE1NTFmMTYtMjVjNy00NzAxLTgzYzktNzY3YjkyNDVlY2I3IiwidCI6ImE5ODIzYTlkLWJjYTItNDY5ZC1iNGZmLTJlMmIyZDE3NzY5MiIsImMiOjEwfQ%3D%3D)** (Power BI)
- **[Healthcare Analytics](https://public.tableau.com/views/HealthcareAnalytics_17015232280100/Dashboard1?:language=en-US&:display_count=n&:origin=viz_share_link)** (Tableau)
- **[Job Sphere Analytics](https://public.tableau.com/views/TableauinDataJobSphereAnAnalyticalDashboard/JobAnalytics?:language=en-US&:display_count=n&:origin=viz_share_link)** (Tableau)
<!---- **[Employer Satisfaction Survey 2017](https://tinyurl.com/2017-ess)** (Power BI)-->
<!---- **[Graduate Employment Study 2017](https://tinyurl.com/2017-sls)** (Power BI)-->
<!---- **[Analysis of Sales & Profit of Superstore Ltd](https://tinyurl.com/dynamiklau)**-->
<!--- **[Insight into the inpatient services of Hospital (2020)](https://tinyurl.com/laujpmc23)**-->
<!---- **[Airline Satisfaction Study](https://tinyurl.com/flightsatrat)**-->

<!---App:
- **[R Shiny App](https://f7cnn8-wj-lau.shinyapps.io/Assign5/)**-->



## Let's Connect :handshake:

Always open to collaboration, feedback, and interesting problems in AI and data.

[![LinkedIn](https://img.shields.io/badge/LinkedIn-0077B5?style=for-the-badge&logo=linkedin&logoColor=white)](https://www.linkedin.com/in/wjun/)
[![Hugging Face](https://img.shields.io/badge/%F0%9F%A4%97%20Hugging%20Face-FFD21E?style=for-the-badge&logoColor=black)](https://huggingface.co/wenjun78)
