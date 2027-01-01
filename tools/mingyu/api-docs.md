# 命语 V2 HTTP REST API 完整接入文档 / Mingyu V2 HTTP REST API Guide

> 本文档由当前服务真实的 Schema、提示词目录与可用示例自动生成，覆盖全部 48 种术数方法，供开发者与 AI Agent 直接阅读和接入。

## Quickstart for Global Developers & AI Agents (English)

- **Base URL**: `/` (replace with your deployed origin, or `http://127.0.0.1:8787` locally).
- **Compact Router MCP (Recommended for AI Agents)**: `/mcp?mode=router` (4 tools: `list_methods`, `get_method_schema`, `calculate`, `reprompt` — ~97% smaller context footprint than full mode).
- **Multilingual AI Output (`outputLanguage`)**: Pass optional `"outputLanguage"` in `POST /api/calculate`, `POST /api/prompt`, or MCP `calculate` / `reprompt` (supports `"en"`, `"zh-TW"`, `"ja"`, `"ko"`, `"vi"`, or any language tag/name; defaults to Simplified Chinese `zh-CN`). Deterministic chart `data` stays unchanged while `prompt.text` enforces mainstream metaphysics terminology for that language.
- **Low-Token Follow-ups**: Send `"responseMode": "compact"` in `POST /api/calculate` to receive `summary`, `prompt.text`, and `repromptToken`, then pass `{ "repromptToken": "...", "question": "..." }` to `POST /api/prompt` without re-casting.

- **服务基础地址（示例）**：`/`（接入时请替换为实际部署域名，例如本地开发通常为 `http://127.0.0.1:8787`）
- **数据格式与跨域**：全接口使用 `application/json; charset=utf-8`，支持标准浏览器跨域（CORS 与 `OPTIONS` 预检）。
- **OpenAPI 3.1 规范**：`/openapi.json`（可直接导入 Dify、Coze、FastGPT、n8n、Swagger）。
- **MCP 极简路由模式**：`/mcp?mode=router` 提供 4 个核心工具（`list_methods` / `get_method_schema` / `calculate` / `reprompt`）。
- **术数方法数量**：48 项，以方法注册表为准。
- **多语言输出（`outputLanguage`）**：在 `/api/calculate`、`/api/prompt` 或 MCP 中传入可选 `outputLanguage`（如 `"en"`、`"zh-TW"`、`"ja"`、`"ko"`、`"vi"` 或任意语种），即可让 AI 按对应语言与国际主流术数术语解读，原盘结构化 `data` 保持不变。
- **访问令牌（可选）**：若服务端配置了 `ACCESS_TOKEN` 环境变量，所有 `/api/*` 与 `/mcp` 请求须附带请求头 `Authorization: Bearer <你的令牌>`；未配置时公开访问。
- **请求体上限**：单次请求体最大 1 MiB（1,048,576 字节）。

---

## 一、核心端点总览

| 方法 | 路径 | 用途 | 关键参数 / 请求体 |
| --- | --- | --- | --- |
| `GET` | `/api/health` | 健康检查，返回运行状态与开放方法数量 | 无 |
| `GET` | `/api/methods` | 查询当前服务开放的所有术数方法 ID | 无 |
| `GET` | `/api/schema` | 获取所有（或指定）术数的输入 JSON Schema 与追问 Schema | 可选 `?method=bazi`（不传则返回全部） |
| `GET` | `/api/prompts` | 获取所有（或指定）术数的提示词主题、流派与范围选项 | 可选 `?method=bazi` |
| `POST` | `/api/calculate` | 执行排盘/占卜计算；可选 `responseMode: "compact"` 与 `outputLanguage` | `{ "method": "方法名", "input": { ... }, "responseMode"?: "full" \| "compact", "outputLanguage"?: "en" }` |
| `POST` | `/api/prompt` | 基于 `repromptToken` 或完整 `result` 生成追问提示词（免重排，支持 `outputLanguage`） | `{ "repromptToken": "...", "question": "新问题", "outputLanguage"?: "en" }` |
| `GET` | `/openapi.json` | 导出标准 OpenAPI 3.1 规范文件（静态资产） | 无 |

## 二、标准接入三步走（AI 与后端必读）

1. **确认方法与参数**：先调用 `GET /api/methods` 确认目标服务启用了哪些方法；如不确定字段，可拉取 `GET /api/schema?method=<方法名>` 和 `GET /api/prompts?method=<方法名>`。
2. **首次计算并保存结果（推荐 AI Agent 使用 `compact` 省 Token 模式）**：
   - 向 `POST /api/calculate` 发送 `{ "method": "<方法名>", "input": { ... }, "responseMode": "compact" }`。
   - `compact` 模式只返回 `summary`、`prompt.text` 与压缩的 `repromptToken`，省略数十至数百 KB 的 `data` 原始树，避免大模型上下文溢出或截断。
   - 若省略 `responseMode` 或传 `"full"`，则返回完整 `data` 结构供前端渲染与业务入库。
3. **多轮追问（复用原盘，切勿重新抽牌/起卦）**：
   - 针对同一命盘或同一卦象继续提问时，直接传入第 2 步拿到的 `repromptToken` 与新 `question`：`POST /api/prompt` 提交 `{ "repromptToken": "<令牌>", "question": "<新问题>" }`（也可传完整 `result` 对象）。
   - 追问可选传 `prompt`（省略时沿用原结果中的 `promptOptions`；传 `{}` 可恢复默认）和带时区的 `currentTime`（仅改变提示词参考时间，不改变原盘）。
   - 多数术数会在追问时根据保存的输入重算核对盘面，若篡改 `data` 会返回 `400` 校验失败。

### 分页、时间范围与错误码约定

- **游标分页**：`almanac`、`zhouyi`（检索）、`character-query`（筛选）、`bazi-synastry` / `ziwei-synastry`（变化事实比较）通过 `data.page.nextOffset` 或 `nextOffset` 续取；`astrolabe-range`、`qizheng-range` 通过 `nextCursor` 逐秒分页（`qimen-lifetime` / `bazi-synastry` 候选索引通过 `nextIndex`）。
- **时间与地理精度**：出生盘若涉及真太阳时、西洋星盘或七政四余，须提供准确 `timezone`（或 `timeZoneId`）与经纬度（`latitude` / `longitude`）；不确定的出生时间请使用 `birthRange` 或对应 `-range` 方法，不要自行猜测。
- **追问请求字段** `question`、`currentTime`、`prompt`、`outputLanguage`、`method`、`result`、`repromptToken`。传入 `repromptToken`，或同时传入 `method` 和同一术数的 `result`。
- **结构化错误字段** `error`、`message`、`code`、`status`、`path`、`issues`。使用 `code` 判断错误语义，使用 `message`（与 `error` 等价字符串）展示提示，使用 `issues` 获取字段级问题明细。
- **错误码与默认状态** `INPUT_VALIDATION_ERROR (400)`、`INVALID_JSON (400)`、`UNSUPPORTED_METHOD (400)`、`REPROMPT_METHOD_MISMATCH (400)`、`REPROMPT_TOKEN_INVALID (400)`、`REPROMPT_SNAPSHOT_TAMPERED (400)`、`UNAUTHORIZED (401)`、`FORBIDDEN (403)`、`NOT_FOUND (404)`、`METHOD_NOT_ALLOWED (405)`、`PAYLOAD_TOO_LARGE (413)`、`REMOTE_BUDGET_EXCEEDED (422)`、`RATE_LIMITED (429)`、`INTERNAL_ERROR (500)`、`NOT_IMPLEMENTED (501)`、`UPSTREAM_ERROR (502)`、`SERVICE_UNAVAILABLE (503)`、`UPSTREAM_TIMEOUT (504)`。

---

## 三、全部 48 种术数方法参数与示例清单

### 分类：命理合参 / BaZi & Natal Destiny

#### `bazi` · 八字排盘 / BaZi (Four Pillars of Destiny)

- **用途说明**：八字排盘：birth 与 birthRange 必须且只能提供一种；支持四柱、十神、旺衰格局、调候用神裁定、大运流年流月与 71 项本命神煞（出生范围不计算精确起运及岁运）。
- **提示词选项（`prompt`）**：`topics`: `general`(综合)、`recent`(近期)、`career`(事业)、`job-change`(换工作)、`startup-partnership`(创业合作)、`investment-partnership`(投资合作)、`wealth`(财运)、`marriage`(婚恋)、`relationship`(关系)、`relationship-push`(关系推进)、`relationship-decision`(关系去留)、`reconciliation-decision`(复合判断)、`children`(子女)、`family`(家庭与六亲)、`home-move`(搬家置业)、`settle-relocate`(定居换城)、`social`(人际)、`emotion`(情绪)、`health`(健康)、`parents`(父母)、`study`(学业)、`study-advance`(考证进修)、`exam-landing`(考试上岸)、`growth`(成长)、`talent`(天赋)；`schools`: `ziping`(子平派)、`mangpai`(盲派)、`xinpai`(新派)、`tiaohou`(调候派)、`geju`(古法格局派)；`detailModes`: `compact`、`full`；`scopes`: `natal`、`full`、`dayun`、`year`、`month`、`day`、`hour`；说明：支持 birth 或反推候选 birthRange。开启辅助宫位时 rules.mingGongMethod 可选 traditional（默认）、solar-position（中气过宫）或 ziwei-sync（依八字年干、日界与农历生月安命身）。选择具体岁运层级需精确出生、性别与 referenceTime。包含四柱、旺衰、格局、调候、用神裁定、大运流年及 71 项本命神煞。双人合盘使用 bazi-synastry。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"ziping","label":"子平","focus":"按月令、通根、透干和十神定日主所处条件，再查制化与反证。不可把单个神煞当作格局"},{"id":"mangpai","label":"盲派","focus":"按年月宾、日时主追踪干支做功，列明作用方向及合冲受阻处。缺时柱时保留条件"},{"id":"xinpai","label":"新派","focus":"先查日主旺衰与扶抑，再按位置和相邻干支复核作用。不得把别派已经判定的用神直接套入"},{"id":"tiaohou","label":"调候","focus":"从节令寒暖燥湿查调候需要，再核透藏与受制，分别记录调候和扶抑的取舍"},{"id":"geju","label":"格局","focus":"列月令取格及成格条件，核验破格、救应和外格门槛。未满足的条件保留为反证"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 否 | - |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | 出生时间半开范围，最长两小时；可直接使用四柱反推结果。 |
| `birthRange.start` | `string (date-time)` | 是 | 范围起点，含；需带 UTC 偏移，精度为整秒。 |
| `birthRange.end` | `string (date-time)` | 是 | 范围终点，不含；需带 UTC 偏移，最长两小时。 |
| `birthRange.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birthRange.timeZoneId` | `string` | 否 | - |
| `birthRange.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birthRange.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange.rules` | `object` | 否 | 从四柱反推传入的换年、交节、换日和晚子时起时干口径。 |
| `birthRange.rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `birthRange.rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `birthRange.rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `birthRange.rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `birthRange.pillars` | `object` | 否 | 可选四柱反推来源，仅用于标准北京时间；整个范围须与来源一致。 |
| `birthRange.pillars.year` | `string` | 是 | - |
| `birthRange.pillars.month` | `string` | 是 | - |
| `birthRange.pillars.day` | `string` | 是 | - |
| `birthRange.pillars.hour` | `string` | 是 | - |
| `gender` | `enum("male" \| "female")` | 否 | 提供精确出生时分秒及性别时计算大运；元辰神煞需提供性别。 |
| `referenceTime` | `string (date-time)` | 否 | 整秒运限参考时刻；须有性别与精确出生时间。 |
| `timelineYear` | `integer (>=1900, <=2199)` | 否 | 可选按立春年查询一年的流月与大运；须提供性别和精确出生时间。 |
| `dailyRange` | `object` | 否 | 可选手动流日区间：支持自定义 1–31 天（startDate/endDate）、整周 7 天（preset: week）或整月 28–31 天（preset: month）。 |
| `dailyRange[分支].startDate` | `string` | 是 | 流日起始日期（YYYY-MM-DD）。 |
| `dailyRange[分支].endDate` | `string` | 是 | 流日结束日期（YYYY-MM-DD），单次最多 31 天。 |
| `dailyRange[分支].preset` | `const "week"` | 是 | - |
| `dailyRange[分支].anchorDate` | `string` | 否 | 整周流日起始日（YYYY-MM-DD，省略时默认从今天起算7天）。 |
| `dailyRange[分支].preset` | `const "month"` | 是 | - |
| `dailyRange[分支].year` | `integer (>=1900, <=2100)` | 否 | 整月流日年份（省略时取 anchorDate 或当前年）。 |
| `dailyRange[分支].month` | `integer (>=1, <=12)` | 否 | 整月流日月份 1–12（省略时取 anchorDate 或当前月）。 |
| `dailyRange[分支].anchorDate` | `string` | 否 | 整月流日锚定日期（YYYY-MM-DD）。 |
| `rules` | `object` | 否 | - |
| `rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `rules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `rules.includeExtraPalaces` | `boolean` | 否 | 是否计算八字命宫、身宫、胎元与胎息（默认开启）。 |
| `rules.mingGongMethod` | `enum("traditional" \| "solar-position" \| "ziwei-sync")` | 否 | 辅助宫位开启时，traditional 为卯宫安命（默认），solar-position 按中气过宫校正命宫，ziwei-sync 按紫微农历法安命身宫，固定闰月十六日起作次月，沿用八字日界与年干。 |
| `rules.kongWangMode` | `enum("day" \| "day-and-year")` | 否 | 旬空查法：默认 day（仅以日柱查旬空）；day-and-year 为年日互换兼查年柱旬空。 |
| `rules.fortuneRule` | `enum("exact-3days" \| "round-day")` | 否 | 大运起运折算口径：默认 exact-3days（按交节时差精确到分秒折算）；round-day 为按整日取整折算（三日一年，不计余时）。 |
| `rules.yangRenMode` | `enum("all-stems" \| "yang-only" \| "all-stems-guandai")` | 否 | 羊刃查法口径：默认 all-stems（十干皆按阳顺阴逆帝旺位取刃）；yang-only 为子平正统五阳干有刃、五阴干无刃；all-stems-guandai 为五阴干顺取冠带位（辰未戌丑）。 |
| `rules.shenshaBaseMode` | `enum("year-and-day" \| "day-only" \| "year-only")` | 否 | 神煞起例基准柱：默认 year-and-day（年柱与日柱同查贵人及三合神煞）；day-only 为子平重日主（仅以日柱查）；year-only 为古法重年命（仅以年柱查）。 |
| `rules.xueTangMode` | `enum("nayin" \| "stem-changsheng" \| "zheng-xuetang" \| "nayin-and-stem")` | 否 | 学堂与词馆查法：默认 nayin（按年柱纳音五行查长生/临官地支）；stem-changsheng 为十天干十二长生查法（含丁酉学堂）；zheng-xuetang 为《三命通会》正学堂/正词馆（干支同见、纳音同五行）；nayin-and-stem 为纳音与天干长生双查。 |
| `rules.tianYiMode` | `enum("standard" \| "classical-geng-yinwu")` | 否 | 天乙贵人口诀：默认 standard（甲戊庚牛羊、六辛逢马虎）；classical-geng-yinwu 为古诀（甲戊兼牛羊、庚辛逢马虎）。 |
| `rules.tianGuanMode` | `enum("standard" \| "jingji-variant")` | 否 | 天官贵人口诀：默认 standard（《三命通会》五虎遁正官位：丁寅戊卯己戌）；jingji-variant 为《五行精纪》别本口诀（丁酉戊丑己戌）。 |
| `rules.hongYanMode` | `enum("standard" \| "yi-shen" \| "year-and-day")` | 否 | 红艳煞查法：默认 standard（甲乙皆午，仅查日干）；yi-shen 为古诀甲午乙申（仅查日干）；year-and-day 为按主流表年干日干同查。 |
| `rules.tongZiMode` | `enum("standard" \| "hour-only" \| "strict-both")` | 否 | 童子煞查法：默认 standard（季节与年柱纳音口诀合并查日支与时支）；hour-only 为古法仅查时支；strict-both 为须季节与纳音口诀同中（真童子）。 |
| `rules.deXiuMode` | `enum("single-stem" \| "strict")` | 否 | 德秀贵人查法：默认 single-stem（按月支三合对应德秀天干单见即中，与主流排盘软件一致）；strict 为古法严论（须德干与完整秀对同见方命中）。 |
| `rules.tianLuoMode` | `enum("standard" \| "nayin" \| "any-pair")` | 否 | 天罗地网查法：默认 standard（年柱或日柱地支互见戌亥/辰巳）；nayin 为《三命通会》年柱纳音查法（火命见戌亥、水土命见辰巳）；any-pair 为四柱任意地支互见。 |
| `rules.sanQiMode` | `enum("standard" \| "strict-order" \| "any-order")` | 否 | 三奇贵人查法：默认 standard（顺排连珠：甲戊庚、乙丙丁、壬癸辛或辛壬癸）；strict-order 为古本严序（不含辛壬癸）；any-order 为四柱三干同见不限顺逆与隔位。 |
| `rules.guChenMode` | `enum("year-only" \| "year-and-day")` | 否 | 孤辰寡宿起例基准：默认 year-only（传统仅以年支起例）；year-and-day 为年支与日支同查。 |
| `rules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `rules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("general" \| "recent" \| "career" \| "job-change" \| "startup-partnership" \| "investment-partnership" \| "wealth" \| "marriage" ...共25项)` | 否 | 全部枚举：`general` / `recent` / `career` / `job-change` / `startup-partnership` / `investment-partnership` / `wealth` / `marriage` / `relationship` / `relationship-push` / `relationship-decision` / `reconciliation-decision` / `children` / `family` / `home-move` / `settle-relocate` / `social` / `emotion` / `health` / `parents` / `study` / `study-advance` / `exam-landing` / `growth` / `talent` |
| `prompt.schools` | `array<enum("ziping" \| "mangpai" \| "xinpai" \| "tiaohou" \| "geju")>` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.scope` | `enum("natal" \| "full" \| "dayun" \| "year" \| "month" \| "day" \| "hour")` | 否 | 默认 full；选择具体岁运层级需要已保存的 referenceTime。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "bazi",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "gender": "male",
    "referenceTime": "2026-06-15T04:00:00Z"
  }
}
```

#### `bazi-synastry` · 八字双人合盘 / BaZi Synastry (Compatibility)

- **用途说明**：独立八字双人合盘预览：精确时刻或出生候选组合比较，支持双方用神覆盖与可选岁运合参。
- **提示词选项（`prompt`）**：`relationships`: `general`、`marriage`、`career`、`workplace`、`friendship`、`children`、`parents`、`siblings`、`mentor`、`inlaws`；`schools`: `ziping`、`mangpai`、`xinpai`、`tiaohou`、`geju`；`detailModes`: `compact`、`full`；说明：出生时段未选择时自动比较全部候选组合；指定各方 candidateIndex 后可查看逐项双盘，含夫妻宫天地德合/天克地冲、双方喜忌覆盖及可选 referenceTime 岁运合参；变化事实通过 comparisonPage 与 nextOffset 分页，最多 2048 组。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"ziping","label":"子平","focus":"按月令、通根、透干和十神定日主所处条件，再查制化与反证。不可把单个神煞当作格局"},{"id":"mangpai","label":"盲派","focus":"按年月宾、日时主追踪干支做功，列明作用方向及合冲受阻处。缺时柱时保留条件"},{"id":"xinpai","label":"新派","focus":"先查日主旺衰与扶抑，再按位置和相邻干支复核作用。不得把别派已经判定的用神直接套入"},{"id":"tiaohou","label":"调候","focus":"从节令寒暖燥湿查调候需要，再核透藏与受制，分别记录调候和扶抑的取舍"},{"id":"geju","label":"格局","focus":"列月令取格及成格条件，核验破格、救应和外格门槛。未满足的条件保留为反证"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person1` | `object` | 是 | - |
| `person1.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person1.month` | `integer (>=1, <=12)` | 是 | - |
| `person1.day` | `integer (>=1, <=31)` | 是 | - |
| `person1.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `person1.clock[exact].kind` | `const "exact"` | 是 | - |
| `person1.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `person1.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `person1.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `person1.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person1.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person1.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `person1.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `person1.leapMonth` | `boolean` | 否 | - |
| `person1.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person1.timeZoneId` | `string` | 否 | - |
| `person1.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person1.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `person1.longitude` | `number (>=-180, <=180)` | 否 | - |
| `person1.name` | `string` | 否 | - |
| `person1.gender` | `enum("male" \| "female")` | 否 | 可选；用于本命神煞中的元辰，不提供时元辰未计算。 |
| `person1.candidateIndex` | `integer (>=0, <=9007199254740991)` | 否 | 可选：从 0 开始选择出生时段候选；不选择时比较全部候选，精确时刻不可提供。 |
| `person2` | `object` | 是 | - |
| `person2.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person2.month` | `integer (>=1, <=12)` | 是 | - |
| `person2.day` | `integer (>=1, <=31)` | 是 | - |
| `person2.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `person2.clock[exact].kind` | `const "exact"` | 是 | - |
| `person2.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `person2.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `person2.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `person2.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person2.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person2.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `person2.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `person2.leapMonth` | `boolean` | 否 | - |
| `person2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person2.timeZoneId` | `string` | 否 | - |
| `person2.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person2.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `person2.longitude` | `number (>=-180, <=180)` | 否 | - |
| `person2.name` | `string` | 否 | - |
| `person2.gender` | `enum("male" \| "female")` | 否 | 可选；用于本命神煞中的元辰，不提供时元辰未计算。 |
| `person2.candidateIndex` | `integer (>=0, <=9007199254740991)` | 否 | 可选：从 0 开始选择出生时段候选；不选择时比较全部候选，精确时刻不可提供。 |
| `rules` | `object` | 否 | - |
| `rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `rules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `rules.includeExtraPalaces` | `boolean` | 否 | 是否计算八字命宫、身宫、胎元与胎息（默认开启）。 |
| `rules.mingGongMethod` | `enum("traditional" \| "solar-position" \| "ziwei-sync")` | 否 | 辅助宫位开启时，traditional 为卯宫安命（默认），solar-position 按中气过宫校正命宫，ziwei-sync 按紫微农历法安命身宫，固定闰月十六日起作次月，沿用八字日界与年干。 |
| `rules.kongWangMode` | `enum("day" \| "day-and-year")` | 否 | 旬空查法：默认 day（仅以日柱查旬空）；day-and-year 为年日互换兼查年柱旬空。 |
| `rules.fortuneRule` | `enum("exact-3days" \| "round-day")` | 否 | 大运起运折算口径：默认 exact-3days（按交节时差精确到分秒折算）；round-day 为按整日取整折算（三日一年，不计余时）。 |
| `rules.yangRenMode` | `enum("all-stems" \| "yang-only" \| "all-stems-guandai")` | 否 | 羊刃查法口径：默认 all-stems（十干皆按阳顺阴逆帝旺位取刃）；yang-only 为子平正统五阳干有刃、五阴干无刃；all-stems-guandai 为五阴干顺取冠带位（辰未戌丑）。 |
| `rules.shenshaBaseMode` | `enum("year-and-day" \| "day-only" \| "year-only")` | 否 | 神煞起例基准柱：默认 year-and-day（年柱与日柱同查贵人及三合神煞）；day-only 为子平重日主（仅以日柱查）；year-only 为古法重年命（仅以年柱查）。 |
| `rules.xueTangMode` | `enum("nayin" \| "stem-changsheng" \| "zheng-xuetang" \| "nayin-and-stem")` | 否 | 学堂与词馆查法：默认 nayin（按年柱纳音五行查长生/临官地支）；stem-changsheng 为十天干十二长生查法（含丁酉学堂）；zheng-xuetang 为《三命通会》正学堂/正词馆（干支同见、纳音同五行）；nayin-and-stem 为纳音与天干长生双查。 |
| `rules.tianYiMode` | `enum("standard" \| "classical-geng-yinwu")` | 否 | 天乙贵人口诀：默认 standard（甲戊庚牛羊、六辛逢马虎）；classical-geng-yinwu 为古诀（甲戊兼牛羊、庚辛逢马虎）。 |
| `rules.tianGuanMode` | `enum("standard" \| "jingji-variant")` | 否 | 天官贵人口诀：默认 standard（《三命通会》五虎遁正官位：丁寅戊卯己戌）；jingji-variant 为《五行精纪》别本口诀（丁酉戊丑己戌）。 |
| `rules.hongYanMode` | `enum("standard" \| "yi-shen" \| "year-and-day")` | 否 | 红艳煞查法：默认 standard（甲乙皆午，仅查日干）；yi-shen 为古诀甲午乙申（仅查日干）；year-and-day 为按主流表年干日干同查。 |
| `rules.tongZiMode` | `enum("standard" \| "hour-only" \| "strict-both")` | 否 | 童子煞查法：默认 standard（季节与年柱纳音口诀合并查日支与时支）；hour-only 为古法仅查时支；strict-both 为须季节与纳音口诀同中（真童子）。 |
| `rules.deXiuMode` | `enum("single-stem" \| "strict")` | 否 | 德秀贵人查法：默认 single-stem（按月支三合对应德秀天干单见即中，与主流排盘软件一致）；strict 为古法严论（须德干与完整秀对同见方命中）。 |
| `rules.tianLuoMode` | `enum("standard" \| "nayin" \| "any-pair")` | 否 | 天罗地网查法：默认 standard（年柱或日柱地支互见戌亥/辰巳）；nayin 为《三命通会》年柱纳音查法（火命见戌亥、水土命见辰巳）；any-pair 为四柱任意地支互见。 |
| `rules.sanQiMode` | `enum("standard" \| "strict-order" \| "any-order")` | 否 | 三奇贵人查法：默认 standard（顺排连珠：甲戊庚、乙丙丁、壬癸辛或辛壬癸）；strict-order 为古本严序（不含辛壬癸）；any-order 为四柱三干同见不限顺逆与隔位。 |
| `rules.guChenMode` | `enum("year-only" \| "year-and-day")` | 否 | 孤辰寡宿起例基准：默认 year-only（传统仅以年支起例）；year-and-day 为年支与日支同查。 |
| `rules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `rules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `relationship` | `enum("general" \| "marriage" \| "career" \| "workplace" \| "friendship" \| "children" \| "parents" \| "siblings" ...共10项)` | 否 | 全部枚举：`general` / `marriage` / `career` / `workplace` / `friendship` / `children` / `parents` / `siblings` / `mentor` / `inlaws` |
| `referenceTime` | `string (date-time)` | 否 | 可选岁运合参参考时刻；须双方均提供精确出生时分秒与性别。 |
| `syncYears` | `object` | 否 | 可选双人多年流年同步对比（最多 10 年）；须双方均提供精确出生时分秒与性别。 |
| `syncYears.startYear` | `integer (>=1900, <=2100)` | 是 | - |
| `syncYears.endYear` | `integer (>=1900, <=2100)` | 是 | - |
| `compareCandidates` | `boolean` | 否 | 比较双方全部出生候选组合；一方未选择候选或提供 comparisonPage 时默认启用。 |
| `comparisonPage` | `object` | 否 | 候选变化事实分页；默认从 0 开始，每页 100 条。 |
| `comparisonPage.offset` | `integer (>=0, <=9007199254740991)` | 否 | - |
| `comparisonPage.limit` | `integer (>=1, <=200)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("ziping" \| "mangpai" \| "xinpai" \| "tiaohou" \| "geju")>` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "bazi-synastry",
  "input": {
    "question": "问题",
    "person1": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "person2": {
      "year": 1992,
      "month": 8,
      "day": 12,
      "clock": {
        "kind": "exact",
        "hour": 9,
        "minute": 0,
        "second": 0
      },
      "timezone": 8
    },
    "relationship": "career"
  }
}
```

#### `bazi-ziwei` · 八字紫微合参 / BaZi & Zi Wei Dou Shu Cross-Reading

- **用途说明**：独立八字紫微合参：共用出生瞬时，未知时辰按两套分段的真实时间交集匹配。
- **提示词选项（`prompt`）**：`topics`: `overview`、`character`、`career`、`wealth`、`relationships`、`family`、`wellbeing`、`mobility`、`inner-world`、`timing`；`detailLevels`: `concise`、`standard`、`professional`；`baziSchools`: `ziping`、`mangpai`、`xinpai`、`tiaohou`、`geju`；`ziweiSchools`: `sanhe`、`feixing`、`sihua`、`zhongzhou`；说明：MCP/API 合参范围为八字与紫微。未知时辰按两盘时间交集比较。网页多术数合参可另选星盘、印占、宿曜、人类图等体系。；`schoolGuides`: {"field":"baziSchools","title":"八字解读","options":[{"id":"ziping","label":"子平","focus":"按月令、通根、透干和十神定日主所处条件，再查制化与反证。不可把单个神煞当作格局"},{"id":"mangpai","label":"盲派","focus":"按年月宾、日时主追踪干支做功，列明作用方向及合冲受阻处。缺时柱时保留条件"},{"id":"xinpai","label":"新派","focus":"先查日主旺衰与扶抑，再按位置和相邻干支复核作用。不得把别派已经判定的用神直接套入"},{"id":"tiaohou","label":"调候","focus":"从节令寒暖燥湿查调候需要，再核透藏与受制，分别记录调候和扶抑的取舍"},{"id":"geju","label":"格局","focus":"列月令取格及成格条件，核验破格、救应和外格门槛。未满足的条件保留为反证"}]}、{"field":"ziweiSchools","title":"紫微解读","options":[{"id":"sanhe","label":"三合","focus":"从本宫正曜、辅煞和庙旺看三方四正，说明空宫借星与本宫实有星的区别"},{"id":"feixing","label":"飞星","focus":"逐条列出起飞宫、宫干、所化星和落宫，区分自化、飞入与飞出，不补算未列运限"},{"id":"sihua","label":"四化","focus":"核本盘所选四化表，比较禄权科忌落宫及冲照。生年、宫干、运限分层取证"},{"id":"zhongzhou","label":"中州","focus":"查星系组合、夹拱和同度会照，核四化与庙旺所用表。解读选择不改变实际安星表"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `gender` | `enum("male" \| "female")` | 是 | - |
| `referenceTime` | `string (date-time)` | 否 | - |
| `baziRules` | `object` | 否 | - |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.includeExtraPalaces` | `boolean` | 否 | 是否计算八字命宫、身宫、胎元与胎息（默认开启）。 |
| `baziRules.mingGongMethod` | `enum("traditional" \| "solar-position" \| "ziwei-sync")` | 否 | 辅助宫位开启时，traditional 为卯宫安命（默认），solar-position 按中气过宫校正命宫，ziwei-sync 按紫微农历法安命身宫，固定闰月十六日起作次月，沿用八字日界与年干。 |
| `baziRules.kongWangMode` | `enum("day" \| "day-and-year")` | 否 | 旬空查法：默认 day（仅以日柱查旬空）；day-and-year 为年日互换兼查年柱旬空。 |
| `baziRules.fortuneRule` | `enum("exact-3days" \| "round-day")` | 否 | 大运起运折算口径：默认 exact-3days（按交节时差精确到分秒折算）；round-day 为按整日取整折算（三日一年，不计余时）。 |
| `baziRules.yangRenMode` | `enum("all-stems" \| "yang-only" \| "all-stems-guandai")` | 否 | 羊刃查法口径：默认 all-stems（十干皆按阳顺阴逆帝旺位取刃）；yang-only 为子平正统五阳干有刃、五阴干无刃；all-stems-guandai 为五阴干顺取冠带位（辰未戌丑）。 |
| `baziRules.shenshaBaseMode` | `enum("year-and-day" \| "day-only" \| "year-only")` | 否 | 神煞起例基准柱：默认 year-and-day（年柱与日柱同查贵人及三合神煞）；day-only 为子平重日主（仅以日柱查）；year-only 为古法重年命（仅以年柱查）。 |
| `baziRules.xueTangMode` | `enum("nayin" \| "stem-changsheng" \| "zheng-xuetang" \| "nayin-and-stem")` | 否 | 学堂与词馆查法：默认 nayin（按年柱纳音五行查长生/临官地支）；stem-changsheng 为十天干十二长生查法（含丁酉学堂）；zheng-xuetang 为《三命通会》正学堂/正词馆（干支同见、纳音同五行）；nayin-and-stem 为纳音与天干长生双查。 |
| `baziRules.tianYiMode` | `enum("standard" \| "classical-geng-yinwu")` | 否 | 天乙贵人口诀：默认 standard（甲戊庚牛羊、六辛逢马虎）；classical-geng-yinwu 为古诀（甲戊兼牛羊、庚辛逢马虎）。 |
| `baziRules.tianGuanMode` | `enum("standard" \| "jingji-variant")` | 否 | 天官贵人口诀：默认 standard（《三命通会》五虎遁正官位：丁寅戊卯己戌）；jingji-variant 为《五行精纪》别本口诀（丁酉戊丑己戌）。 |
| `baziRules.hongYanMode` | `enum("standard" \| "yi-shen" \| "year-and-day")` | 否 | 红艳煞查法：默认 standard（甲乙皆午，仅查日干）；yi-shen 为古诀甲午乙申（仅查日干）；year-and-day 为按主流表年干日干同查。 |
| `baziRules.tongZiMode` | `enum("standard" \| "hour-only" \| "strict-both")` | 否 | 童子煞查法：默认 standard（季节与年柱纳音口诀合并查日支与时支）；hour-only 为古法仅查时支；strict-both 为须季节与纳音口诀同中（真童子）。 |
| `baziRules.deXiuMode` | `enum("single-stem" \| "strict")` | 否 | 德秀贵人查法：默认 single-stem（按月支三合对应德秀天干单见即中，与主流排盘软件一致）；strict 为古法严论（须德干与完整秀对同见方命中）。 |
| `baziRules.tianLuoMode` | `enum("standard" \| "nayin" \| "any-pair")` | 否 | 天罗地网查法：默认 standard（年柱或日柱地支互见戌亥/辰巳）；nayin 为《三命通会》年柱纳音查法（火命见戌亥、水土命见辰巳）；any-pair 为四柱任意地支互见。 |
| `baziRules.sanQiMode` | `enum("standard" \| "strict-order" \| "any-order")` | 否 | 三奇贵人查法：默认 standard（顺排连珠：甲戊庚、乙丙丁、壬癸辛或辛壬癸）；strict-order 为古本严序（不含辛壬癸）；any-order 为四柱三干同见不限顺逆与隔位。 |
| `baziRules.guChenMode` | `enum("year-only" \| "year-and-day")` | 否 | 孤辰寡宿起例基准：默认 year-only（传统仅以年支起例）；year-and-day 为年支与日支同查。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `ziweiRules` | `object` | 否 | - |
| `ziweiRules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `ziweiRules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `ziweiRules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `ziweiRules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `ziweiRules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `ziweiRules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `ziweiRules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `ziweiRules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `ziweiRules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `ziweiRules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `ziweiRules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `ziweiRules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("overview" \| "character" \| "career" \| "wealth" \| "relationships" \| "family" \| "wellbeing" \| "mobility" ...共10项)` | 否 | 全部枚举：`overview` / `character` / `career` / `wealth` / `relationships` / `family` / `wellbeing` / `mobility` / `inner-world` / `timing` |
| `prompt.detailLevel` | `enum("concise" \| "standard" \| "professional")` | 否 | - |
| `prompt.baziSchools` | `array<enum("ziping" \| "mangpai" \| "xinpai" \| "tiaohou" \| "geju")>` | 否 | - |
| `prompt.ziweiSchools` | `array<enum("sanhe" \| "feixing" \| "sihua" \| "zhongzhou")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.candidateIndex` | `integer (>=0, <=200)` | 否 | 出生时段不确定时聚焦一个八字、紫微时间交集候选。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "bazi-ziwei",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "gender": "female",
    "referenceTime": "2025-01-01T00:00:00Z"
  }
}
```

#### `bazi-reverse` · 四柱反推 / BaZi Four Pillars Reverse Lookup

- **用途说明**：从四柱反推公历候选时间范围；默认按标准北京时间和 23 点换日，可选按出生地经度真太阳时反推或标注中国历史夏令时。
- **提示词选项（`prompt`）**：说明：默认按北京时间 23 点换日。rules 可选早晚子分日、晚子时干、年界与交节口径。提供 longitude 时按真太阳时反推。候选 birthRange 可用于八字、姓名分析与起名，不能当作确定出生时间。

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 否 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `pillars` | `object` | 是 | 完整年、月、日、时四柱；须符合五虎遁与五鼠遁。 |
| `pillars.year` | `string` | 是 | - |
| `pillars.month` | `string` | 是 | - |
| `pillars.day` | `string` | 是 | - |
| `pillars.hour` | `string` | 是 | - |
| `startYear` | `integer (>=1, <=2100)` | 是 | 查询的公历起始年，包含。 |
| `endYear` | `integer (>=1, <=2100)` | 是 | 查询的公历结束年，包含。 |
| `longitude` | `number (>=-180, <=180)` | 否 | 可选出生地经度（东正西负）；提供时按真太阳时反推对应的北京时间范围。 |
| `applyChinaDst` | `boolean` | 否 | 可选标注 1986–1991 年中国历史夏令时期间对应的拨快 1 小时民用钟表范围。 |
| `rules` | `object` | 否 | - |
| `rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "bazi-reverse",
  "input": {
    "pillars": {
      "year": "甲辰",
      "month": "丙寅",
      "day": "戊戌",
      "hour": "庚申"
    },
    "startYear": 2024,
    "endYear": 2024,
    "question": "问题"
  }
}
```

#### `minglu` · 命录 / Comprehensive Natal Dossier (Minglu)

- **用途说明**：命录综合资料：birth 与 birthRange 只能提供一种。仅在明确接受中点估算时，才将 estimateAtMidpoint 与 birthRange 同传。
- **提示词选项（`prompt`）**：`topics`: `overview`、`career`、`wealth`、`relationships`、`family`、`health`、`timing`；`detailModes`: `compact`、`full`；`firdariaSchools`: `al-biruni`、`bonatti`；`calculationRules`: {"qimenMethod":["zhuanpan","feipan"],"qimenFeipanMode":["star-only","all-fly"],"qimenJuMethod":["chaibu","zhirun","maoshan"],"qimenCenterPalace":["kun2","yang-gen8-yin-kun2"]}；说明：综合命录按 include 启用子盘。astroOptions、qizhengOptions、vedicOptions、suyaoOptions、humanDesignOptions 分别沿用对应单人盘设置，生成分节 Markdown 与提示词。启用西洋星盘且提供 referenceTime 时，可在顶层用 firdariaSchool 指定法达表。奇门终身局启用后读取顶层 qimen 前缀参数，qimenFeipanMode 仅适用于飞盘，行限取四柱四限。；`schools`: `duzhen`、`hecan`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"duzhen","label":"分体系独读","focus":"逐项列各体系时基、核心结构与相反证据，未启用体系不补断"},{"id":"hecan","label":"同题合参","focus":"按同一题域核对已列事实→区分相合、冲突和不可比→注明候选与时限边界"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 否 | - |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | - |
| `birthRange.start` | `string (date-time)` | 是 | 范围起点，含；需带 UTC 偏移，精度为整秒。 |
| `birthRange.end` | `string (date-time)` | 是 | 范围终点，不含；需带 UTC 偏移，最长两小时。 |
| `birthRange.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birthRange.timeZoneId` | `string` | 否 | - |
| `birthRange.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birthRange.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange.rules` | `object` | 否 | 从四柱反推传入的换年、交节、换日和晚子时起时干口径。 |
| `birthRange.rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `birthRange.rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `birthRange.rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `birthRange.rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `birthRange.pillars` | `object` | 否 | 可选四柱反推来源，仅用于标准北京时间；整个范围须与来源一致。 |
| `birthRange.pillars.year` | `string` | 是 | - |
| `birthRange.pillars.month` | `string` | 是 | - |
| `birthRange.pillars.day` | `string` | 是 | - |
| `birthRange.pillars.hour` | `string` | 是 | - |
| `gender` | `enum("male" \| "female")` | 否 | - |
| `referenceTime` | `string (date-time)` | 否 | - |
| `timelineYear` | `integer (>=1900, <=2199)` | 否 | - |
| `estimateAtMidpoint` | `const true` | 否 | 仅配合 birthRange 显式启用。八字保留完整区间，其他章节按区间中点整秒估算。省略时不推断单一时刻。 |
| `location` | `object` | 否 | 可选出生地经纬度；提供精确出生时刻与经纬度时自动聚合西洋星盘。 |
| `location.latitude` | `number (>=-90, <=90)` | 是 | - |
| `location.longitude` | `number (>=-180, <=180)` | 是 | - |
| `location.locationName` | `string` | 否 | - |
| `baziRules` | `object` | 否 | - |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.includeExtraPalaces` | `boolean` | 否 | 是否计算八字命宫、身宫、胎元与胎息（默认开启）。 |
| `baziRules.mingGongMethod` | `enum("traditional" \| "solar-position" \| "ziwei-sync")` | 否 | 辅助宫位开启时，traditional 为卯宫安命（默认），solar-position 按中气过宫校正命宫，ziwei-sync 按紫微农历法安命身宫，固定闰月十六日起作次月，沿用八字日界与年干。 |
| `baziRules.kongWangMode` | `enum("day" \| "day-and-year")` | 否 | 旬空查法：默认 day（仅以日柱查旬空）；day-and-year 为年日互换兼查年柱旬空。 |
| `baziRules.fortuneRule` | `enum("exact-3days" \| "round-day")` | 否 | 大运起运折算口径：默认 exact-3days（按交节时差精确到分秒折算）；round-day 为按整日取整折算（三日一年，不计余时）。 |
| `baziRules.yangRenMode` | `enum("all-stems" \| "yang-only" \| "all-stems-guandai")` | 否 | 羊刃查法口径：默认 all-stems（十干皆按阳顺阴逆帝旺位取刃）；yang-only 为子平正统五阳干有刃、五阴干无刃；all-stems-guandai 为五阴干顺取冠带位（辰未戌丑）。 |
| `baziRules.shenshaBaseMode` | `enum("year-and-day" \| "day-only" \| "year-only")` | 否 | 神煞起例基准柱：默认 year-and-day（年柱与日柱同查贵人及三合神煞）；day-only 为子平重日主（仅以日柱查）；year-only 为古法重年命（仅以年柱查）。 |
| `baziRules.xueTangMode` | `enum("nayin" \| "stem-changsheng" \| "zheng-xuetang" \| "nayin-and-stem")` | 否 | 学堂与词馆查法：默认 nayin（按年柱纳音五行查长生/临官地支）；stem-changsheng 为十天干十二长生查法（含丁酉学堂）；zheng-xuetang 为《三命通会》正学堂/正词馆（干支同见、纳音同五行）；nayin-and-stem 为纳音与天干长生双查。 |
| `baziRules.tianYiMode` | `enum("standard" \| "classical-geng-yinwu")` | 否 | 天乙贵人口诀：默认 standard（甲戊庚牛羊、六辛逢马虎）；classical-geng-yinwu 为古诀（甲戊兼牛羊、庚辛逢马虎）。 |
| `baziRules.tianGuanMode` | `enum("standard" \| "jingji-variant")` | 否 | 天官贵人口诀：默认 standard（《三命通会》五虎遁正官位：丁寅戊卯己戌）；jingji-variant 为《五行精纪》别本口诀（丁酉戊丑己戌）。 |
| `baziRules.hongYanMode` | `enum("standard" \| "yi-shen" \| "year-and-day")` | 否 | 红艳煞查法：默认 standard（甲乙皆午，仅查日干）；yi-shen 为古诀甲午乙申（仅查日干）；year-and-day 为按主流表年干日干同查。 |
| `baziRules.tongZiMode` | `enum("standard" \| "hour-only" \| "strict-both")` | 否 | 童子煞查法：默认 standard（季节与年柱纳音口诀合并查日支与时支）；hour-only 为古法仅查时支；strict-both 为须季节与纳音口诀同中（真童子）。 |
| `baziRules.deXiuMode` | `enum("single-stem" \| "strict")` | 否 | 德秀贵人查法：默认 single-stem（按月支三合对应德秀天干单见即中，与主流排盘软件一致）；strict 为古法严论（须德干与完整秀对同见方命中）。 |
| `baziRules.tianLuoMode` | `enum("standard" \| "nayin" \| "any-pair")` | 否 | 天罗地网查法：默认 standard（年柱或日柱地支互见戌亥/辰巳）；nayin 为《三命通会》年柱纳音查法（火命见戌亥、水土命见辰巳）；any-pair 为四柱任意地支互见。 |
| `baziRules.sanQiMode` | `enum("standard" \| "strict-order" \| "any-order")` | 否 | 三奇贵人查法：默认 standard（顺排连珠：甲戊庚、乙丙丁、壬癸辛或辛壬癸）；strict-order 为古本严序（不含辛壬癸）；any-order 为四柱三干同见不限顺逆与隔位。 |
| `baziRules.guChenMode` | `enum("year-only" \| "year-and-day")` | 否 | 孤辰寡宿起例基准：默认 year-only（传统仅以年支起例）；year-and-day 为年支与日支同查。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `ziweiRules` | `object` | 否 | - |
| `ziweiRules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `ziweiRules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `ziweiRules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `ziweiRules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `ziweiRules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `ziweiRules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `ziweiRules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `ziweiRules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `ziweiRules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `ziweiRules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `ziweiRules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `ziweiRules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `astroOptions` | `object` | 否 | - |
| `astroOptions.houseSystem` | `enum("placidus" \| "whole_sign" \| "equal" \| "koch" \| "porphyry" \| "regiomontanus" \| "campanus" \| "alcabitius" ...共12项)` | 否 | 全部枚举：`placidus` / `whole_sign` / `equal` / `koch` / `porphyry` / `regiomontanus` / `campanus` / `alcabitius` / `morinus` / `meridian` / `polich_page` / `vehlow` |
| `astroOptions.includeAsteroids` | `boolean` | 否 | - |
| `astroOptions.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（古典/中世纪复兴常用）。 |
| `astroOptions.lotOfFortuneMode` | `enum("sect-reversed" \| "ptolemy-constant")` | 否 | 福点昼夜公式：sect-reversed 为分昼夜翻转（默认，希腊化主流），ptolemy-constant 为托勒密不分昼夜恒用昼式（Asc + Moon - Sun）。 |
| `firdariaSchool` | `enum("al-biruni" \| "bonatti")` | 否 | 西洋推运的法达口径。启用西洋星盘且提供有效推运参考时刻时生效，夜盘交点在水星后（al-biruni，默认）或火星后（bonatti）。 |
| `qizhengOptions` | `object` | 否 | - |
| `qizhengOptions.mingGongMethod` | `enum("mao-palace" \| "ascendant")` | 否 | 命宫推算口径：默认 mao-palace（传统太阳加生时顺数至卯安命）；ascendant 为按出生地地平真上升点（ASC）定命宫与命度。 |
| `qizhengOptions.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真月交点）；mean 为 Moshier 平均月交点。 |
| `vedicOptions` | `object` | 否 | 启用印度占星时使用单人岁差与交点口径。 |
| `vedicOptions.ayanamsa` | `enum("lahiri" \| "raman" \| "krishnamurti" \| "fagan_bradley" \| "yukteshwar")` | 否 | 恒星黄道岁差口径：默认 lahiri。 |
| `vedicOptions.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真交点）。 |
| `suyaoOptions` | `object` | 否 | - |
| `suyaoOptions.leapMonthPolicy` | `enum("base_month" \| "split_15")` | 否 | 闰月查表策略：默认 base_month（按本月），split_15 为十六日起归下月。 |
| `suyaoOptions.oxMergeRule` | `enum("nv" \| "dou")` | 否 | 二十八宿遇牛宿时的归并规则。省略时，值日默认 nv（归女宿），值年默认 dou（归斗宿）。 |
| `humanDesignOptions` | `object` | 否 | - |
| `humanDesignOptions.nodeModel` | `enum("true" \| "mean")` | 否 | 南北交点口径：默认 true（真交点）。 |
| `qimenJuMethod` | `enum("chaibu" \| "zhirun" \| "maoshan")` | 否 | 拆补、置闰或茅山道人法，仅时家和日家可选。 |
| `qimenMethod` | `enum("zhuanpan" \| "feipan")` | 否 | - |
| `qimenCenterPalace` | `enum("kun2" \| "yang-gen8-yin-kun2")` | 否 | 中五宫寄宫口径：默认 kun2（一律寄坤二）；yang-gen8-yin-kun2 为阳遁寄艮八、阴遁寄坤二。九宫全飞实落中宫，不用寄宫。 |
| `qimenFeipanMode` | `enum("star-only" \| "all-fly")` | 否 | 飞盘细分子口径（仅 method=feipan 适用）：默认 star-only（九星飞宫、八门八神环转）；all-fly 为九星、八门加中门、九神皆按洛书九宫飞布。 |
| `bazhaiYearBoundary` | `enum("lichun" \| "lunar-new-year")` | 否 | 八宅命卦年界。默认按立春瞬时，可对照农历新年（北京时间正月初一零点）。不改变八字年柱、玄空宅运及流年。 |
| `house` | `object(kind/mode="mountain") \| object(kind/mode="measurement")` | 否 | - |
| `house[mountain].kind` | `const "mountain"` | 是 | - |
| `house[mountain].sitMountain` | `string` | 是 | - |
| `house[measurement].kind` | `const "measurement"` | 是 | - |
| `house[measurement].reading` | `enum("sit" \| "door-to-interior")` | 是 | - |
| `house[measurement].degree` | `number (>=0, <=360)` | 是 | - |
| `house[measurement].northReference` | `enum("unspecified" \| "true" \| "magnetic")` | 否 | - |
| `house[measurement].magneticDeclinationDegrees` | `number (>=-30, <=30)` | 否 | - |
| `house[measurement].uncertaintyDegrees` | `number (>=0, <=45)` | 否 | - |
| `include` | `object` | 否 | - |
| `include.all` | `boolean` | 否 | 一键启用全部 10 项可算本命体系（八字、紫微、西洋星盘、七政四余、奇门终身局、印度占星、宿曜、人类图、玛雅历、八宅命卦）。 |
| `include.ziwei` | `boolean` | 否 | - |
| `include.astrolabe` | `boolean` | 否 | - |
| `include.qizheng` | `boolean` | 否 | - |
| `include.qimenLifetime` | `boolean` | 否 | - |
| `include.vedic` | `boolean` | 否 | - |
| `include.suyao` | `boolean` | 否 | - |
| `include.humanDesign` | `boolean` | 否 | - |
| `include.maya` | `boolean` | 否 | - |
| `include.bazhai` | `boolean` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("overview" \| "career" \| "wealth" \| "relationships" \| "family" \| "health" \| "timing")` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | - |
| `prompt.schools` | `array<enum("duzhen" \| "hecan")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "minglu",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "gender": "female",
    "location": {
      "latitude": 39.9,
      "longitude": 116.4
    }
  }
}
```

#### `fortune` · 流运运势 / Daily / Monthly / Yearly Fortune

- **用途说明**：运势推演（日运/月运/年运）：支持通用流时运势与选择个人案例的定制化运势，提供本地算法五维速览、时间轴趋势与定制 AI 报告提示词。
- **提示词选项（`prompt`）**：`topics`: `general`、`career`、`wealth`、`relationship`、`academic`、`health`、`decision`；`detailModes`: `compact`、`full`；`scopes`: `daily`、`monthly`、`yearly`；说明：日运、月运、年运推演：不选案例时按流时历法与五运六气输出通用运势；传入 birth/gender/location 时结合个人八字喜忌、紫微流运与星盘行运输出定制化趋势概览与报告提示词。；`schools`: `huangli`、`suiyun`、`hecan`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"huangli","label":"黄历择时","focus":"核基准日干支、建除、值神及实际宜忌，再看所列时间线。月年样本不代表每一天"},{"id":"suiyun","label":"个人岁运","focus":"分列八字岁运与紫微运限，核本命、流层和日界。缺个人资料时只解释缺口"},{"id":"hecan","label":"多盘合参","focus":"按实际可用的子盘分别核支持与冲突，说明缺项和评分权重的局限，不把共用历法当独立验证"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `scope` | `enum("daily" \| "monthly" \| "yearly")` | 否 | 运势周期：daily 日运（默认）、monthly 月运、yearly 年运。 |
| `target` | `object` | 否 | 日运按公历日期，月运按公历月，年运按指定年份立春至下次立春。历法基准取北京正午，月运默认15日，年运默认6月15日，可显式指定月日。年运一月及立春前日期取该节气年尾段。省略目标时按当前北京时间定位。 |
| `target.year` | `integer (>=1900, <=2100)` | 是 | - |
| `target.month` | `integer (>=1, <=12)` | 否 | - |
| `target.day` | `integer (>=1, <=31)` | 否 | - |
| `birth` | `object` | 否 | 可选个人出生资料；提供时生成结合个人命局喜忌、紫微流运与星盘行运的定制运势。 |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | 可选出生时间范围；提供时对各候选时段比较通用共性与差异。 |
| `birthRange.start` | `string (date-time)` | 是 | 范围起点，含；需带 UTC 偏移，精度为整秒。 |
| `birthRange.end` | `string (date-time)` | 是 | 范围终点，不含；需带 UTC 偏移，最长两小时。 |
| `birthRange.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birthRange.timeZoneId` | `string` | 否 | - |
| `birthRange.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birthRange.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange.rules` | `object` | 否 | 从四柱反推传入的换年、交节、换日和晚子时起时干口径。 |
| `birthRange.rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `birthRange.rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `birthRange.rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `birthRange.rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `birthRange.pillars` | `object` | 否 | 可选四柱反推来源，仅用于标准北京时间；整个范围须与来源一致。 |
| `birthRange.pillars.year` | `string` | 是 | - |
| `birthRange.pillars.month` | `string` | 是 | - |
| `birthRange.pillars.day` | `string` | 是 | - |
| `birthRange.pillars.hour` | `string` | 是 | - |
| `gender` | `enum("male" \| "female")` | 否 | - |
| `baziRules` | `object` | 否 | 个人运势八字排盘规则，不改变通用黄历。 |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `baziRules.fortuneRule` | `enum("exact-3days" \| "round-day")` | 否 | 大运起运折算口径：默认 exact-3days（按交节时差精确到分秒折算）；round-day 为按整日取整折算（三日一年，不计余时）。 |
| `ziweiRules` | `object` | 否 | 个人运势紫微规则，须有出生资料和性别。 |
| `ziweiRules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `ziweiRules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `ziweiRules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `ziweiRules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `ziweiRules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `ziweiRules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `ziweiRules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `ziweiRules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `ziweiRules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `ziweiRules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `ziweiRules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `ziweiRules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `caseName` | `string` | 否 | 可选案例名称，用于定制化报告与提示词称呼。 |
| `location` | `object` | 否 | 可选出生地经纬度；提供精确出生资料与经纬度时叠加西洋星盘行运。 |
| `location.latitude` | `number (>=-90, <=90)` | 是 | - |
| `location.longitude` | `number (>=-180, <=180)` | 是 | - |
| `location.locationName` | `string` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("general" \| "career" \| "wealth" \| "relationship" \| "academic" \| "health" \| "decision")` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | - |
| `prompt.schools` | `array<enum("huangli" \| "suiyun" \| "hecan")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "fortune",
  "input": {
    "question": "问题",
    "scope": "daily",
    "target": {
      "year": 2026,
      "month": 11,
      "day": 19
    },
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "gender": "female",
    "caseName": "示例",
    "location": {
      "latitude": 39.9,
      "longitude": 116.4
    }
  }
}
```

#### `instant` · 即时起盘 / Instant Chart (Horary / Moment)

- **用途说明**：即时起盘：按当前或指定时刻计算，不是个人出生盘。
- **提示词选项（`prompt`）**：`types`: `bazi`、`ziwei`、`bazi-ziwei`、`astrolabe`、`qizheng`；`schoolSystems`: {"ziping":"bazi","tiaohou":"bazi","sanhe":"ziwei","feixing":"ziwei","western-classical":"astrolabe","western-modern":"astrolabe","guolao":"qizheng","qintang":"qizheng"}；说明：按 schoolSystems 匹配 type，bazi-ziwei 可兼选八字和紫微两组。即时紫微按 ziweiRules.horoscopeDivide 定月柱，伤使依性别换位时不列，不排个人运限。astrolabe 可传 astroOptions，qizheng 可传 qizhengOptions。星盘、七政及真太阳时需要观测地点，追问复用保存的起盘时刻。；`schools`: `ziping`、`tiaohou`、`sanhe`、`feixing`、`western-classical`、`western-modern`、`guolao`、`qintang`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"ziping","label":"即时八字·子平","focus":"用即时四柱核月令、司权与根气，按当刻十神关系取证，不推个人一生"},{"id":"tiaohou","label":"即时八字·调候","focus":"按当令寒暖燥湿核调候所需与盘内可用条件，区分所需和实际透藏"},{"id":"sanhe","label":"即时紫微·三合","focus":"联读命宫与财帛、官禄、迁移，注明空宫和借星，不补性别星"},{"id":"feixing","label":"即时紫微·飞星","focus":"依实际四化表追宫干飞入与落宫，自化另列，不外推个人大限"},{"id":"western-classical","label":"即时星盘·古典","focus":"查七曜所落星座、宫位、尊贵与逆行，再核相关相位，不预设出生身份"},{"id":"western-modern","label":"即时星盘·现代","focus":"由日月与外行星的相位和容许度核结构，注明是否成局，不推个人性格"},{"id":"guolao","label":"即时七政·果老","focus":"查昼夜、命主与恩难仇用，再核相关星曜和吊照，限当刻取象"},{"id":"qintang","label":"即时七政·琴堂","focus":"查星曜所躔宿度、七政归属与宫位，再核吊照关系，不代入个人限度"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `type` | `enum("bazi" \| "ziwei" \| "bazi-ziwei" \| "astrolabe" \| "qizheng")` | 是 | 按同一即时起盘，结果不代表个人出生盘。 |
| `at` | `string (date-time)` | 否 | 不填则采用调用当刻的整秒。 |
| `timeStandard` | `enum("beijing" \| "true-solar")` | 否 | - |
| `observer` | `object` | 否 | - |
| `observer.longitude` | `number (>=-180, <=180)` | 是 | - |
| `observer.latitude` | `number (>=-90, <=90)` | 否 | - |
| `observer.timezone` | `number (>=-12, <=14)` | 否 | - |
| `observer.timeZoneId` | `string` | 否 | - |
| `observer.locationName` | `string` | 否 | - |
| `astroOptions` | `object` | 否 | - |
| `astroOptions.houseSystem` | `enum("placidus" \| "whole_sign" \| "equal" \| "koch" \| "porphyry" \| "regiomontanus" \| "campanus" \| "alcabitius" ...共12项)` | 否 | 全部枚举：`placidus` / `whole_sign` / `equal` / `koch` / `porphyry` / `regiomontanus` / `campanus` / `alcabitius` / `morinus` / `meridian` / `polich_page` / `vehlow` |
| `astroOptions.includeAsteroids` | `boolean` | 否 | - |
| `astroOptions.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（古典/中世纪复兴常用）。 |
| `astroOptions.lotOfFortuneMode` | `enum("sect-reversed" \| "ptolemy-constant")` | 否 | 福点昼夜公式：sect-reversed 为分昼夜翻转（默认，希腊化主流），ptolemy-constant 为托勒密不分昼夜恒用昼式（Asc + Moon - Sun）。 |
| `qizhengOptions` | `object` | 否 | - |
| `qizhengOptions.mingGongMethod` | `enum("mao-palace" \| "ascendant")` | 否 | 命宫推算口径：默认 mao-palace（传统太阳加生时顺数至卯安命）；ascendant 为按出生地地平真上升点（ASC）定命宫与命度。 |
| `qizhengOptions.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真月交点）；mean 为 Moshier 平均月交点。 |
| `baziRules` | `object` | 否 | - |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `ziweiRules` | `object` | 否 | - |
| `ziweiRules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `ziweiRules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `ziweiRules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `ziweiRules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `ziweiRules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `ziweiRules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `ziweiRules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `ziweiRules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `ziweiRules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `ziweiRules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `ziweiRules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("ziping" \| "tiaohou" \| "sanhe" \| "feixing" \| "western-classical" \| "western-modern" \| "guolao" \| "qintang")>` | 否 | 八字用 ziping、tiaohou，紫微用 sanhe、feixing，合盘可并选。星盘用 western-classical、western-modern，七政用 guolao、qintang。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "instant",
  "input": {
    "type": "bazi-ziwei",
    "question": "问题"
  }
}
```

#### `maya` · 玛雅历 / Dreamspell Maya Calendar (Tzolkin Kin)

- **用途说明**：玛雅历（Dreamspell 13月亮卓尔金历）：按公历生日（含 2/29 0.0 Hunab Ku 闰日不递增规则）计算主印记 Kin、太阳图腾、银河音调、波符、五方神谕与可选双人合盘 Kin。
- **提示词选项（`prompt`）**：`schools`: `dreamspell`、`oracle`、`classic-calendar`；说明：玛雅历（Dreamspell 13月亮卓尔金历）：按公历生日（含 2/29 0.0 Hunab Ku 不递增规则）计算主印记 Kin、太阳图腾、银河音调、波符、五方神谕与双人合盘 Kin。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"dreamspell","label":"十三月亮历","focus":"核本命印记、调性与波符，闰日时辰不明须保留两种候选"},{"id":"oracle","label":"五方神谕","focus":"逐个本命核指引、支持、挑战和隐藏推动，区分本命与合成印记"},{"id":"classic-calendar","label":"古典长纪历与历轮","focus":"按 GMT 584283 和连续公历日复核长纪历、卓尔金与哈布，闰日照计"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person1` | `object` | 是 | - |
| `person1.name` | `string` | 否 | - |
| `person1.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person1.month` | `integer (>=1, <=12)` | 是 | - |
| `person1.day` | `integer (>=1, <=31)` | 是 | - |
| `person1.hour` | `integer (>=0, <=23)` | 否 | 当地出生小时，二月二十九日以正午区分本命印记。 |
| `person1.shichenIndex` | `integer (>=0, <=12)` | 否 | 当地民用时辰，0早子、1丑至11亥、12晚子。仅知时辰时填写，不与小时并用。闰日午时跨正午，保留两候选。 |
| `person1.minute` | `integer (>=0, <=59)` | 否 | - |
| `person1.second` | `integer (>=0, <=59)` | 否 | - |
| `person1.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person1.timeZoneId` | `string` | 否 | - |
| `person2` | `object` | 否 | 可选第二人公历出生年月日，用于计算玛雅合盘 Kin 与关系特征。 |
| `person2.name` | `string` | 否 | - |
| `person2.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person2.month` | `integer (>=1, <=12)` | 是 | - |
| `person2.day` | `integer (>=1, <=31)` | 是 | - |
| `person2.hour` | `integer (>=0, <=23)` | 否 | 当地出生小时，二月二十九日以正午区分本命印记。 |
| `person2.shichenIndex` | `integer (>=0, <=12)` | 否 | 当地民用时辰，0早子、1丑至11亥、12晚子。仅知时辰时填写，不与小时并用。闰日午时跨正午，保留两候选。 |
| `person2.minute` | `integer (>=0, <=59)` | 否 | - |
| `person2.second` | `integer (>=0, <=59)` | 否 | - |
| `person2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person2.timeZoneId` | `string` | 否 | - |
| `targetDate` | `object` | 否 | 可选目标公历日期，用于计算个人流年、每日过境合盘与流年主印记。 |
| `targetDate.year` | `integer (>=1900, <=2100)` | 是 | - |
| `targetDate.month` | `integer (>=1, <=12)` | 是 | - |
| `targetDate.day` | `integer (>=1, <=31)` | 是 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("dreamspell" \| "oracle" \| "classic-calendar")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "maya",
  "input": {
    "question": "问题",
    "person1": {
      "name": "甲",
      "year": 1990,
      "month": 5,
      "day": 15
    }
  }
}
```

### 分类：紫微星象 / Zi Wei Dou Shu & Astrology

#### `ziwei` · 紫微斗数 / Zi Wei Dou Shu (Purple Star Astrology)

- **用途说明**：独立紫微预览：精确或不确定出生、本命十二宫、星曜四化和指定瞬时运限。
- **提示词选项（`prompt`）**：`topicIds`: `life`、`destiny`、`relationship`、`relationship-push`、`relationship-decision`、`children`、`career-wealth`、`job-change`、`startup-partnership`、`investment-partnership`、`recent`、`family`、`home-move`、`settle-relocate`、`social`、`emotion`、`health`、`study`、`study-advance`、`exam-landing`、`reconciliation-decision`、`growth`、`talent`、`chat`；`schools`: `sanhe`、`feixing`、`sihua`、`zhongzhou`；`scopes`: `origin`、`full`、`decadal`、`yearly`、`monthly`、`daily`、`hourly`、`age`；说明：支持精确出生、民用时辰或未知时辰；选择运限须提供不早于全部候选的 referenceTime，可用 candidateIndex 聚焦候选。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"sanhe","label":"三合","focus":"从本宫正曜、辅煞和庙旺看三方四正，说明空宫借星与本宫实有星的区别"},{"id":"feixing","label":"飞星","focus":"逐条列出起飞宫、宫干、所化星和落宫，区分自化、飞入与飞出，不补算未列运限"},{"id":"sihua","label":"四化","focus":"核本盘所选四化表，比较禄权科忌落宫及冲照。生年、宫干、运限分层取证"},{"id":"zhongzhou","label":"中州","focus":"查星系组合、夹拱和同度会照，核四化与庙旺所用表。解读选择不改变实际安星表"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `gender` | `enum("male" \| "female")` | 是 | - |
| `referenceTime` | `string (date-time)` | 否 | 运限参考瞬时；按出生地时区转换为当地日期与时辰。 |
| `includeTimeline` | `boolean` | 否 | 是否附带十二大限时间线；默认 false。 |
| `dailyRange` | `object` | 否 | 可选手动流日区间：支持自定义 1–31 天（startDate/endDate）、整周 7 天（preset: week）或整月 28–31 天（preset: month）。 |
| `dailyRange[分支].startDate` | `string` | 是 | 流日起始日期（YYYY-MM-DD）。 |
| `dailyRange[分支].endDate` | `string` | 是 | 流日结束日期（YYYY-MM-DD），单次最多 31 天。 |
| `dailyRange[分支].preset` | `const "week"` | 是 | - |
| `dailyRange[分支].anchorDate` | `string` | 否 | 整周流日起始日（YYYY-MM-DD，省略时默认从今天起算7天）。 |
| `dailyRange[分支].preset` | `const "month"` | 是 | - |
| `dailyRange[分支].year` | `integer (>=1900, <=2100)` | 否 | 整月流日年份（省略时取 anchorDate 或当前年）。 |
| `dailyRange[分支].month` | `integer (>=1, <=12)` | 否 | 整月流日月份 1–12（省略时取 anchorDate 或当前月）。 |
| `dailyRange[分支].anchorDate` | `string` | 否 | 整月流日锚定日期（YYYY-MM-DD）。 |
| `rules` | `object` | 否 | - |
| `rules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `rules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `rules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `rules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `rules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `rules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `rules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `rules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `rules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `rules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `rules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `rules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.scope` | `enum("origin" \| "full" \| "decadal" \| "yearly" \| "monthly" \| "daily" \| "hourly" \| "age")` | 否 | - |
| `prompt.topic` | `enum("life" \| "destiny" \| "relationship" \| "relationship-push" \| "relationship-decision" \| "children" \| "career-wealth" \| "job-change" ...共24项)` | 否 | 全部枚举：`life` / `destiny` / `relationship` / `relationship-push` / `relationship-decision` / `children` / `career-wealth` / `job-change` / `startup-partnership` / `investment-partnership` / `recent` / `family` / `home-move` / `settle-relocate` / `social` / `emotion` / `health` / `study` / `study-advance` / `exam-landing` / `reconciliation-decision` / `growth` / `talent` / `chat` |
| `prompt.schools` | `array<enum("sanhe" \| "feixing" \| "sihua" \| "zhongzhou")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.candidateIndex` | `integer (>=0, <=200)` | 否 | 出生时间不确定时选择一个候选，省略时比较全部候选。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "ziwei",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "clock": {
        "kind": "exact",
        "hour": 14,
        "minute": 30,
        "second": 0
      },
      "timezone": 8
    },
    "gender": "female",
    "referenceTime": "2025-01-01T00:00:00Z"
  }
}
```

#### `ziwei-synastry` · 紫微合盘 / Zi Wei Dou Shu Synastry

- **用途说明**：独立紫微双盘：双方同支宫位、生年四化跨盘定位与出生候选组合比较。
- **提示词选项（`prompt`）**：`relationships`: `general`、`marriage`、`career`、`workplace`、`friendship`、`children`、`parents`、`siblings`、`mentor`、`inlaws`；`schools`: `sanhe`、`feixing`、`sihua`、`zhongzhou`；`detailModes`: `compact`、`full`；说明：本命同支叠宫与生年四化跨盘定位；可比较全部出生时段候选，变化事实按 comparisonPage 分页。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"sanhe","label":"三合","focus":"从本宫正曜、辅煞和庙旺看三方四正，说明空宫借星与本宫实有星的区别"},{"id":"feixing","label":"飞星","focus":"逐条列出起飞宫、宫干、所化星和落宫，区分自化、飞入与飞出，不补算未列运限"},{"id":"sihua","label":"四化","focus":"核本盘所选四化表，比较禄权科忌落宫及冲照。生年、宫干、运限分层取证"},{"id":"zhongzhou","label":"中州","focus":"查星系组合、夹拱和同度会照，核四化与庙旺所用表。解读选择不改变实际安星表"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person1` | `object` | 是 | - |
| `person1.name` | `string` | 否 | - |
| `person1.birth` | `object` | 是 | - |
| `person1.birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person1.birth.month` | `integer (>=1, <=12)` | 是 | - |
| `person1.birth.day` | `integer (>=1, <=31)` | 是 | - |
| `person1.birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `person1.birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `person1.birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `person1.birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `person1.birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `person1.birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person1.birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person1.birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `person1.birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `person1.birth.leapMonth` | `boolean` | 否 | - |
| `person1.birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person1.birth.timeZoneId` | `string` | 否 | - |
| `person1.birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person1.birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `person1.birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `person1.gender` | `enum("male" \| "female")` | 是 | - |
| `person1.rules` | `object` | 否 | - |
| `person1.rules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `person1.rules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `person1.rules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `person1.rules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `person1.rules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `person1.rules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `person1.rules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `person1.rules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `person1.rules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `person1.rules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `person1.rules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `person1.rules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `person1.candidateIndex` | `integer (>=0, <=200)` | 否 | 可选：聚焦出生时段候选；精确出生不接受。 |
| `person2` | `object` | 是 | - |
| `person2.name` | `string` | 否 | - |
| `person2.birth` | `object` | 是 | - |
| `person2.birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person2.birth.month` | `integer (>=1, <=12)` | 是 | - |
| `person2.birth.day` | `integer (>=1, <=31)` | 是 | - |
| `person2.birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `person2.birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `person2.birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `person2.birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `person2.birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `person2.birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person2.birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person2.birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `person2.birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `person2.birth.leapMonth` | `boolean` | 否 | - |
| `person2.birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person2.birth.timeZoneId` | `string` | 否 | - |
| `person2.birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person2.birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `person2.birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `person2.gender` | `enum("male" \| "female")` | 是 | - |
| `person2.rules` | `object` | 否 | - |
| `person2.rules.algorithm` | `enum("default" \| "zhongzhou" \| "beipai")` | 否 | 安星流派：default 为通行全书版，zhongzhou 为中州派，beipai 为北派飞星精简。 |
| `person2.rules.mutagenSchool` | `enum("default" \| "zhongzhou" \| "zhanyan" \| "quanshu" \| "tianfu")` | 否 | 四化口诀流派：default 为通行/飞星主流，zhongzhou 为王亭之中州派（戊贪阴阳机、庚阳武府同、壬梁紫府武），zhanyan 为占验四化（庚阳武同相），quanshu 为《全书》古法，tianfu 为天府化科派。 |
| `person2.rules.brightnessSchool` | `enum("default" \| "quanshu" \| "zhongzhou")` | 否 | 庙旺表流派：default 为现行标准表，quanshu 为《紫微斗数全书·星垣论》校勘口径，zhongzhou 为王亭之中州星表口径。 |
| `person2.rules.kuiYueMode` | `enum("default" \| "quanshu")` | 否 | 魁钺安星法：default 为通用（辛年魁午钺寅），quanshu 为《全书》古本异说（辛年魁寅钺午）。 |
| `person2.rules.shangShiMode` | `enum("auto" \| "fixed" \| "zhongzhou")` | 否 | 天伤天使安星法：auto 随安星流派（中州阴男阳女互换，其余固定），fixed 固定天伤仆役/天使疾厄，zhongzhou 强制阴男阳女互换。 |
| `person2.rules.leapMonthMode` | `enum("split-15" \| "same" \| "next")` | 否 | 闰月折算口径：split-15 为初一至十五按本月、十六日起按下月（默认），same 为沿用本月，next 为闰月全按次月处理。 |
| `person2.rules.plateType` | `enum("heaven" \| "earth" \| "human")` | 否 | 天地人三盘：heaven 为天盘（命宫立极，默认），earth 为地盘（身宫立极），human 为人盘（福德宫立极）。 |
| `person2.rules.tianmaMode` | `enum("year" \| "month")` | 否 | 天马起法：year 为按生年地支起年马（默认），month 为按生月地支起月马。 |
| `person2.rules.yearDivide` | `enum("normal" \| "exact")` | 否 | 紫微本命年柱以正月初一（默认）或立春交节瞬时换年。 |
| `person2.rules.horoscopeDivide` | `enum("normal" \| "exact")` | 否 | 紫微四柱月柱和运限年月以农历（默认）或节气瞬时分界。命身宫仍按农历生月和闰月选项安置。即时盘仅取月柱。 |
| `person2.rules.ageDivide` | `enum("normal" \| "birthday")` | 否 | 虚岁/小限年龄分界口径：normal 为按农历新年换岁（默认），birthday 为按公历出生日换岁。 |
| `person2.rules.dayDivide` | `enum("current" \| "forward")` | 否 | - |
| `person2.candidateIndex` | `integer (>=0, <=200)` | 否 | 可选：聚焦出生时段候选；精确出生不接受。 |
| `relationship` | `enum("general" \| "marriage" \| "career" \| "workplace" \| "friendship" \| "children" \| "parents" \| "siblings" ...共10项)` | 否 | 全部枚举：`general` / `marriage` / `career` / `workplace` / `friendship` / `children` / `parents` / `siblings` / `mentor` / `inlaws` |
| `referenceTime` | `string (date-time)` | 否 | 运限合参参考瞬时；按双方出生地时区转换为当地日期与时辰。 |
| `syncYears` | `object` | 否 | 可选双人多年流年与大限同步对比（最多 10 年）；须选定双方出生盘。 |
| `syncYears.startYear` | `integer (>=1900, <=2100)` | 是 | - |
| `syncYears.endYear` | `integer (>=1900, <=2100)` | 是 | - |
| `compareCandidates` | `boolean` | 否 | 比较全部出生候选组合；一方未指定候选时默认启用。 |
| `comparisonPage` | `object` | 否 | 候选变化事实分页；默认从 0 开始，每页 100 条。 |
| `comparisonPage.offset` | `integer (>=0, <=9007199254740991)` | 否 | - |
| `comparisonPage.limit` | `integer (>=1, <=200)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("sanhe" \| "feixing" \| "sihua" \| "zhongzhou")>` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "ziwei-synastry",
  "input": {
    "question": "问题",
    "person1": {
      "gender": "female",
      "birth": {
        "year": 1990,
        "month": 5,
        "day": 15,
        "clock": {
          "kind": "exact",
          "hour": 14,
          "minute": 30,
          "second": 0
        },
        "timezone": 8
      }
    },
    "person2": {
      "gender": "male",
      "birth": {
        "year": 1992,
        "month": 8,
        "day": 12,
        "clock": {
          "kind": "exact",
          "hour": 9,
          "minute": 0,
          "second": 0
        },
        "timezone": 8
      }
    },
    "relationship": "career"
  }
}
```

#### `qizheng` · 七政四余 / Qi Zheng Si Yu (Seven Governors & Four Remainders)

- **用途说明**：七政四余预览：本命、指定时点流曜、行限及可选周期事件。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`scopeIds`: `natal`、`full`、`yearly`、`monthly`、`daily`；`eventDetail`: `summary`、`full`；`schools`: `guolao`、`qintang`；`defaultScope`: `natal`；说明：本命包含神煞、恩难、命宫宿度、十干化曜及日月天文资料；提供 flow 时默认 full，可用 periodEvents 启用周期事件。includeStarMeanings 可附未校核的项目整理取象；行限提供洞微百岁定式参考，实测交限岁数未作唯一裁定。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"guolao","label":"果老星宗","focus":"据命宫命主、十一曜状态和恩用仇难核本命，另核行限"},{"id":"qintang","label":"琴堂派","focus":"核命度与度主、命主生克、五星伏留及邻宫夹辅，区分得度与落宫"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.year` | `integer (>=1900, <=2200)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `gender` | `enum("male" \| "female")` | 否 | 提供性别须同时指定不早于出生的流曜。生日小限与洞微年分不依赖性别。未填性别可列出生前流曜星位，行限仅可按出生后的有效时点取用。 |
| `flow` | `object(kind/mode="year") \| object(kind/mode="month") \| object(kind/mode="day") \| object(kind/mode="instant")` | 否 | - |
| `flow[year].kind` | `const "year"` | 是 | - |
| `flow[year].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[month].kind` | `const "month"` | 是 | - |
| `flow[month].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[month].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[day].kind` | `const "day"` | 是 | - |
| `flow[day].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[day].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[day].day` | `integer (>=1, <=31)` | 是 | - |
| `flow[day].clock` | `object` | 否 | - |
| `flow[day].clock.hour` | `integer (>=0, <=23)` | 是 | - |
| `flow[day].clock.minute` | `integer (>=0, <=59)` | 是 | - |
| `flow[day].clock.second` | `integer (>=0, <=59)` | 否 | - |
| `flow[day].timezone` | `number (>=-12, <=14)` | 否 | 仅 IANA 时区存在回拨歧义时用于选择流曜时刻的偏移。 |
| `flow[instant].kind` | `const "instant"` | 是 | - |
| `flow[instant].at` | `string (date-time)` | 是 | - |
| `periodEvents` | `boolean` | 否 | 选择流曜时可启用周期事件扫描；Worker 年度扫描支持已有预计算的 1900–2100 立春年，其他年份可在浏览器和本地 CLI/MCP 实时计算。 |
| `options` | `object` | 否 | - |
| `options.mingGongMethod` | `enum("mao-palace" \| "ascendant")` | 否 | 命宫推算口径：默认 mao-palace（传统太阳加生时顺数至卯安命）；ascendant 为按出生地地平真上升点（ASC）定命宫与命度。 |
| `options.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真月交点）；mean 为 Moshier 平均月交点。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | - |
| `prompt.subtopicId` | `string` | 否 | - |
| `prompt.scope` | `enum("natal" \| "full" \| "yearly" \| "monthly" \| "daily")` | 否 | - |
| `prompt.eventDetail` | `enum("summary" \| "full")` | 否 | - |
| `prompt.schools` | `array<enum("guolao" \| "qintang")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.includeStarMeanings` | `boolean` | 否 | 附加项目整理的十一曜传统取象参考；未经古籍原文校核。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "qizheng",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "prompt": {
      "topicId": "career"
    }
  }
}
```

#### `qizheng-range` · 七政四余出生范围 / Qi Zheng Si Yu Birth-Range Scan

- **用途说明**：七政四余出生范围：逐秒分页比较本命和指定时点流曜，终点不含，最多两小时。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`scopeIds`: `natal`、`full`、`yearly`、`monthly`、`daily`；`eventDetail`: `summary`、`full`；`schools`: `guolao`、`qintang`；`defaultScope`: `natal`；说明：逐秒分页比较本命及可选流曜时点；提供 flow 时默认 full。范围上限两小时，按 nextCursor 续取全部页面；周期事件须显式启用并缩小分页。includeStarMeanings 可附未校核的项目整理取象。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"guolao","label":"果老星宗","focus":"据命宫命主、十一曜状态和恩用仇难核本命，另核行限"},{"id":"qintang","label":"琴堂派","focus":"核命度与度主、命主生克、五星伏留及邻宫夹辅，区分得度与落宫"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.year` | `integer (>=1900, <=2200)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `gender` | `enum("male" \| "female")` | 否 | 提供性别须同时指定不早于出生的流曜。生日小限与洞微年分不依赖性别。未填性别可列出生前流曜星位，行限仅可按出生后的有效时点取用。 |
| `flow` | `object(kind/mode="year") \| object(kind/mode="month") \| object(kind/mode="day") \| object(kind/mode="instant")` | 否 | 可选指定流曜时点；逐秒比较本命候选对应的流曜与行限。 |
| `flow[year].kind` | `const "year"` | 是 | - |
| `flow[year].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[month].kind` | `const "month"` | 是 | - |
| `flow[month].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[month].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[day].kind` | `const "day"` | 是 | - |
| `flow[day].year` | `integer (>=1900, <=2200)` | 是 | - |
| `flow[day].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[day].day` | `integer (>=1, <=31)` | 是 | - |
| `flow[day].clock` | `object` | 否 | - |
| `flow[day].clock.hour` | `integer (>=0, <=23)` | 是 | - |
| `flow[day].clock.minute` | `integer (>=0, <=59)` | 是 | - |
| `flow[day].clock.second` | `integer (>=0, <=59)` | 否 | - |
| `flow[day].timezone` | `number (>=-12, <=14)` | 否 | 仅 IANA 时区存在回拨歧义时用于选择流曜时刻的偏移。 |
| `flow[instant].kind` | `const "instant"` | 是 | - |
| `flow[instant].at` | `string (date-time)` | 是 | - |
| `periodEvents` | `boolean` | 否 | 逐候选扫描流曜周期事件。本地每页默认 1 秒，最多 4 秒。Worker 按年度扫描预算每页 1 至 2 秒，月度扫描请在本地运行。 |
| `options` | `object` | 否 | - |
| `options.mingGongMethod` | `enum("mao-palace" \| "ascendant")` | 否 | 命宫推算口径：默认 mao-palace（传统太阳加生时顺数至卯安命）；ascendant 为按出生地地平真上升点（ASC）定命宫与命度。 |
| `options.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真月交点）；mean 为 Moshier 平均月交点。 |
| `range` | `object` | 是 | - |
| `range.start` | `string (date-time)` | 是 | - |
| `range.end` | `string (date-time)` | 是 | - |
| `range.cursor` | `integer (>=0, <=9007199254740991)` | 否 | 从起点开始的秒数；使用上一页 nextCursor 续取。 |
| `range.pageSize` | `integer (>=1, <=30)` | 否 | 本地每页默认 30 秒，周期事件默认 1、最多 4。Worker 按预算分页，本命固定时区 12 秒，IANA 或真太阳时 10 秒，流曜 6 秒，周期事件 1 至 2 秒。未覆盖全区间时按 nextCursor 续取。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | - |
| `prompt.subtopicId` | `string` | 否 | - |
| `prompt.scope` | `enum("natal" \| "full" \| "yearly" \| "monthly" \| "daily")` | 否 | - |
| `prompt.eventDetail` | `enum("summary" \| "full")` | 否 | - |
| `prompt.schools` | `array<enum("guolao" \| "qintang")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.includeStarMeanings` | `boolean` | 否 | 附加项目整理的十一曜传统取象参考；未经古籍原文校核。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "qizheng-range",
  "input": {
    "question": "问题",
    "birth": {
      "year": 2024,
      "month": 2,
      "day": 19,
      "hour": 11,
      "minute": 24,
      "second": 48,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "range": {
      "start": "2024-02-19T11:24:48+08:00",
      "end": "2024-02-19T11:24:50+08:00"
    }
  }
}
```

#### `astrolabe` · 西洋星盘 / Western Astrology (Natal & Transits)

- **用途说明**：独立西洋星盘预览：本命与指定参考时点的行运、返照、次限和太阳弧。
- **提示词选项（`prompt`）**：`topicIds`: `life`、`career`、`job-change`、`startup-partnership`、`investment-partnership`、`wealth`、`relationship`、`relationship-push`、`relationship-decision`、`reconciliation-decision`、`marriage`、`children`、`family`、`home-move`、`settle-relocate`、`social`、`emotion`、`growth`、`talent`、`health`、`study`、`study-advance`、`exam-landing`、`recent`、`chat`；`schools`: `modern`、`traditional`、`hellenistic`、`timing`；`eventDetail`: `summary`、`full`；`techniques`: `transit`、`solar-return`、`secondary`、`tertiary`、`solar-arc`、`profection`、`zodiacal-releasing`、`astrocartography`、`firdaria`；`firdariaSchools`: `al-biruni`、`bonatti`；`periodEventKinds`: `transit_aspect`、`sky_aspect`、`station`、`sign_ingress`、`house_ingress`、`moon_phase`、`eclipse`；说明：本命及指定时点推运（含行运、返照、次限、太阳弧、年月小限、黄道释放、星图地理摘要、法达星限）；可指定太阳返照地点，可选四颗小行星和最多 7 日一页的周期扫描；出生范围使用 astrolabe-range。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"modern","label":"现代心理占星","focus":"核星体落座落宫、元素模式和跨代星相位，区分个人与世代主题"},{"id":"traditional","label":"传统古典占星","focus":"按所选宫制与界表核古典七星的尊贵、互容及定位星"},{"id":"hellenistic","label":"希腊古典占星","focus":"分昼夜阵营，按上升星座数整宫，核福点与精神点"},{"id":"timing","label":"推运时机","focus":"仅依据已启用推运及明确时窗交叉核对，缺运限不指定日期"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.name` | `string` | 否 | - |
| `birth.gender` | `enum("male" \| "female")` | 否 | - |
| `birth.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.locationName` | `string` | 否 | - |
| `birth.useTrueSolarTime` | `boolean` | 否 | - |
| `birth.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `options` | `object` | 否 | - |
| `options.houseSystem` | `enum("placidus" \| "whole_sign" \| "equal" \| "koch" \| "porphyry" \| "regiomontanus" \| "campanus" \| "alcabitius" ...共12项)` | 否 | 全部枚举：`placidus` / `whole_sign` / `equal` / `koch` / `porphyry` / `regiomontanus` / `campanus` / `alcabitius` / `morinus` / `meridian` / `polich_page` / `vehlow` |
| `options.includeAsteroids` | `boolean` | 否 | - |
| `options.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（古典/中世纪复兴常用）。 |
| `options.lotOfFortuneMode` | `enum("sect-reversed" \| "ptolemy-constant")` | 否 | 福点昼夜公式：sect-reversed 为分昼夜翻转（默认，希腊化主流），ptolemy-constant 为托勒密不分昼夜恒用昼式（Asc + Moon - Sun）。 |
| `flow` | `object` | 否 | - |
| `flow.reference` | `object(kind/mode="instant") \| object(kind/mode="year") \| object(kind/mode="month") \| object(kind/mode="day")` | 是 | - |
| `flow.reference[instant].kind` | `const "instant"` | 是 | - |
| `flow.reference[instant].at` | `string (date-time)` | 是 | - |
| `flow.reference[year].kind` | `const "year"` | 是 | - |
| `flow.reference[year].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[month].kind` | `const "month"` | 是 | - |
| `flow.reference[month].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[month].month` | `integer (>=1, <=12)` | 是 | - |
| `flow.reference[day].kind` | `const "day"` | 是 | - |
| `flow.reference[day].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[day].month` | `integer (>=1, <=12)` | 是 | - |
| `flow.reference[day].day` | `integer (>=1, <=31)` | 是 | - |
| `flow.techniques` | `array<enum("transit" \| "solar-return" \| "secondary" \| "tertiary" \| "solar-arc" \| "profection" \| "zodiacal-releasing" \| "astrocartography" ...共9项)>` | 否 | - |
| `flow.firdariaSchool` | `enum("al-biruni" \| "bonatti")` | 否 | 法达星限流派。仅在选择法达星限或省略推运方法时可指定。 |
| `flow.solarReturnLocation` | `object` | 否 | 返照盘使用的地点经纬度；省略时使用出生地。仅影响返照盘宫位，不改变返照瞬时。 |
| `flow.solarReturnLocation.latitude` | `number (>=-90, <=90)` | 是 | - |
| `flow.solarReturnLocation.longitude` | `number (>=-180, <=180)` | 是 | - |
| `flow.period` | `object` | 否 | 可选周期扫描，半开窗口最多 370 日，每页最多 7 日。 |
| `flow.period.start` | `string (date-time)` | 是 | - |
| `flow.period.end` | `string (date-time)` | 是 | - |
| `flow.period.cursor` | `string (date-time)` | 否 | - |
| `flow.period.pageDays` | `integer (>=1, <=7)` | 否 | 每页最多 7 个 UTC 日；用 nextCursor 续取。 |
| `flow.period.kinds` | `array<enum("transit_aspect" \| "sky_aspect" \| "station" \| "sign_ingress" \| "house_ingress" \| "moon_phase" \| "eclipse")>` | 否 | - |
| `flow.period.bodies` | `array<enum("sun" \| "moon" \| "mercury" \| "venus" \| "mars" \| "jupiter" \| "saturn" \| "uranus" ...共11项)>` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("life" \| "career" \| "job-change" \| "startup-partnership" \| "investment-partnership" \| "wealth" \| "relationship" \| "relationship-push" ...共25项)` | 否 | 全部枚举：`life` / `career` / `job-change` / `startup-partnership` / `investment-partnership` / `wealth` / `relationship` / `relationship-push` / `relationship-decision` / `reconciliation-decision` / `marriage` / `children` / `family` / `home-move` / `settle-relocate` / `social` / `emotion` / `growth` / `talent` / `health` / `study` / `study-advance` / `exam-landing` / `recent` / `chat` |
| `prompt.schools` | `array<enum("modern" \| "traditional" \| "hellenistic" \| "timing")>` | 否 | - |
| `prompt.eventDetail` | `enum("summary" \| "full")` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "astrolabe",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    }
  }
}
```

#### `astrolabe-range` · 西洋星盘出生范围 / Western Astrology Birth-Range Scan

- **用途说明**：西洋星盘出生范围逐秒分页；连续变化与离散分支分开记录。
- **提示词选项（`prompt`）**：`topicIds`: `life`、`career`、`job-change`、`startup-partnership`、`investment-partnership`、`wealth`、`relationship`、`relationship-push`、`relationship-decision`、`reconciliation-decision`、`marriage`、`children`、`family`、`home-move`、`settle-relocate`、`social`、`emotion`、`growth`、`talent`、`health`、`study`、`study-advance`、`exam-landing`、`recent`、`chat`；`schools`: `modern`、`traditional`、`hellenistic`、`timing`；`eventDetail`: `summary`、`full`；`techniques`: `transit`、`solar-return`、`secondary`、`tertiary`、`solar-arc`、`profection`、`zodiacal-releasing`、`astrocartography`、`firdaria`；`firdariaSchools`: `al-biruni`、`bonatti`；`periodEventKinds`: `transit_aspect`、`sky_aspect`、`station`、`sign_ingress`、`house_ingress`、`moon_phase`、`eclipse`；说明：出生时间逐秒分页；本命每页最多 20 秒，推运最多 2 秒，周期事件每页 1 秒且周期页为 1 日；出生与周期游标分别续取。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"modern","label":"现代心理占星","focus":"核星体落座落宫、元素模式和跨代星相位，区分个人与世代主题"},{"id":"traditional","label":"传统古典占星","focus":"按所选宫制与界表核古典七星的尊贵、互容及定位星"},{"id":"hellenistic","label":"希腊古典占星","focus":"分昼夜阵营，按上升星座数整宫，核福点与精神点"},{"id":"timing","label":"推运时机","focus":"仅依据已启用推运及明确时窗交叉核对，缺运限不指定日期"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.name` | `string` | 否 | - |
| `birth.gender` | `enum("male" \| "female")` | 否 | - |
| `birth.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.locationName` | `string` | 否 | - |
| `birth.useTrueSolarTime` | `boolean` | 否 | - |
| `birth.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `options` | `object` | 否 | - |
| `options.houseSystem` | `enum("placidus" \| "whole_sign" \| "equal" \| "koch" \| "porphyry" \| "regiomontanus" \| "campanus" \| "alcabitius" ...共12项)` | 否 | 全部枚举：`placidus` / `whole_sign` / `equal` / `koch` / `porphyry` / `regiomontanus` / `campanus` / `alcabitius` / `morinus` / `meridian` / `polich_page` / `vehlow` |
| `options.includeAsteroids` | `boolean` | 否 | - |
| `options.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（古典/中世纪复兴常用）。 |
| `options.lotOfFortuneMode` | `enum("sect-reversed" \| "ptolemy-constant")` | 否 | 福点昼夜公式：sect-reversed 为分昼夜翻转（默认，希腊化主流），ptolemy-constant 为托勒密不分昼夜恒用昼式（Asc + Moon - Sun）。 |
| `flow` | `object` | 否 | - |
| `flow.reference` | `object(kind/mode="instant") \| object(kind/mode="year") \| object(kind/mode="month") \| object(kind/mode="day")` | 是 | - |
| `flow.reference[instant].kind` | `const "instant"` | 是 | - |
| `flow.reference[instant].at` | `string (date-time)` | 是 | - |
| `flow.reference[year].kind` | `const "year"` | 是 | - |
| `flow.reference[year].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[month].kind` | `const "month"` | 是 | - |
| `flow.reference[month].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[month].month` | `integer (>=1, <=12)` | 是 | - |
| `flow.reference[day].kind` | `const "day"` | 是 | - |
| `flow.reference[day].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow.reference[day].month` | `integer (>=1, <=12)` | 是 | - |
| `flow.reference[day].day` | `integer (>=1, <=31)` | 是 | - |
| `flow.techniques` | `array<enum("transit" \| "solar-return" \| "secondary" \| "tertiary" \| "solar-arc" \| "profection" \| "zodiacal-releasing" \| "astrocartography" ...共9项)>` | 否 | - |
| `flow.firdariaSchool` | `enum("al-biruni" \| "bonatti")` | 否 | 法达星限流派。仅在选择法达星限或省略推运方法时可指定。 |
| `flow.solarReturnLocation` | `object` | 否 | 返照盘使用的地点经纬度；省略时使用出生地。仅影响返照盘宫位，不改变返照瞬时。 |
| `flow.solarReturnLocation.latitude` | `number (>=-90, <=90)` | 是 | - |
| `flow.solarReturnLocation.longitude` | `number (>=-180, <=180)` | 是 | - |
| `flow.period` | `object` | 否 | 可选周期扫描，半开窗口最多 370 日，每页最多 7 日。 |
| `flow.period.start` | `string (date-time)` | 是 | - |
| `flow.period.end` | `string (date-time)` | 是 | - |
| `flow.period.cursor` | `string (date-time)` | 否 | - |
| `flow.period.pageDays` | `integer (>=1, <=7)` | 否 | 每页最多 7 个 UTC 日；用 nextCursor 续取。 |
| `flow.period.kinds` | `array<enum("transit_aspect" \| "sky_aspect" \| "station" \| "sign_ingress" \| "house_ingress" \| "moon_phase" \| "eclipse")>` | 否 | - |
| `flow.period.bodies` | `array<enum("sun" \| "moon" \| "mercury" \| "venus" \| "mars" \| "jupiter" \| "saturn" \| "uranus" ...共11项)>` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("life" \| "career" \| "job-change" \| "startup-partnership" \| "investment-partnership" \| "wealth" \| "relationship" \| "relationship-push" ...共25项)` | 否 | 全部枚举：`life` / `career` / `job-change` / `startup-partnership` / `investment-partnership` / `wealth` / `relationship` / `relationship-push` / `relationship-decision` / `reconciliation-decision` / `marriage` / `children` / `family` / `home-move` / `settle-relocate` / `social` / `emotion` / `growth` / `talent` / `health` / `study` / `study-advance` / `exam-landing` / `recent` / `chat` |
| `prompt.schools` | `array<enum("modern" \| "traditional" \| "hellenistic" \| "timing")>` | 否 | - |
| `prompt.eventDetail` | `enum("summary" \| "full")` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `range` | `object` | 是 | - |
| `range.start` | `string (date-time)` | 是 | - |
| `range.end` | `string (date-time)` | 是 | - |
| `range.cursor` | `integer (>=0, <=9007199254740991)` | 否 | 从起点算起的秒数，使用返回的 nextCursor。 |
| `range.pageSize` | `integer (>=1, <=20)` | 否 | 本命每页最多 20 秒；推运最多 2 秒，周期事件最多 1 秒。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "astrolabe-range",
  "input": {
    "question": "问题",
    "birth": {
      "year": 2024,
      "month": 2,
      "day": 19,
      "hour": 11,
      "minute": 24,
      "second": 48,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "range": {
      "start": "2024-02-19T11:24:48+08:00",
      "end": "2024-02-19T11:24:50+08:00"
    }
  }
}
```

#### `astrolabe-synastry` · 西洋星盘合盘 / Western Astrology Synastry

- **用途说明**：独立西洋双盘：五种跨盘相位、双向落宫、传统入庙互溶与接纳、组合中点盘、时空盘、马克思盘及可选双人行运合参。
- **提示词选项（`prompt`）**：`schools`: `modern`、`traditional`、`hellenistic`、`timing`；说明：双人本命盘、五种跨盘相位、双向落宫、传统接纳互容、组合中点盘、Davison 时空盘与双人马克思盘；referenceTime 支持双人行运参考，syncYears 支持双人年度同步运限。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"modern","label":"现代关系占星","focus":"核全量跨盘相位、双方落宫及组合盘，明细上限不截断计量"},{"id":"traditional","label":"传统占星·合盘接纳","focus":"核古典星的接纳方向、互容及跨盘相位，区别单向和双向"},{"id":"hellenistic","label":"希腊昼夜与整宫法","focus":"分别定两盘昼夜派别及上升整宫，核双方日月互落"},{"id":"timing","label":"双人推运时机法","focus":"区分参考时刻双人行运与年度同星同时引动，按所列时间及偏差核对，缺相应时窗不推定应期"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person1` | `object` | 是 | - |
| `person1.name` | `string` | 否 | - |
| `person1.gender` | `enum("male" \| "female")` | 否 | - |
| `person1.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `person1.month` | `integer (>=1, <=12)` | 是 | - |
| `person1.day` | `integer (>=1, <=31)` | 是 | - |
| `person1.hour` | `integer (>=0, <=23)` | 是 | - |
| `person1.minute` | `integer (>=0, <=59)` | 是 | - |
| `person1.second` | `integer (>=0, <=59)` | 否 | - |
| `person1.latitude` | `number (>=-90, <=90)` | 是 | - |
| `person1.longitude` | `number (>=-180, <=180)` | 是 | - |
| `person1.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person1.timeZoneId` | `string` | 否 | - |
| `person1.locationName` | `string` | 否 | - |
| `person1.useTrueSolarTime` | `boolean` | 否 | - |
| `person1.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `person2` | `object` | 是 | - |
| `person2.name` | `string` | 否 | - |
| `person2.gender` | `enum("male" \| "female")` | 否 | - |
| `person2.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `person2.month` | `integer (>=1, <=12)` | 是 | - |
| `person2.day` | `integer (>=1, <=31)` | 是 | - |
| `person2.hour` | `integer (>=0, <=23)` | 是 | - |
| `person2.minute` | `integer (>=0, <=59)` | 是 | - |
| `person2.second` | `integer (>=0, <=59)` | 否 | - |
| `person2.latitude` | `number (>=-90, <=90)` | 是 | - |
| `person2.longitude` | `number (>=-180, <=180)` | 是 | - |
| `person2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person2.timeZoneId` | `string` | 否 | - |
| `person2.locationName` | `string` | 否 | - |
| `person2.useTrueSolarTime` | `boolean` | 否 | - |
| `person2.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `referenceTime` | `string (date-time)` | 否 | 可选双人行运参考时刻；提供时计算该时刻流年天象（Transit）并分别比对双方本命计算点。 |
| `syncYears` | `object` | 否 | 可选双人多年外行星行运同步对比（最多 10 年）。 |
| `syncYears.startYear` | `integer (>=1900, <=2100)` | 是 | - |
| `syncYears.endYear` | `integer (>=1900, <=2100)` | 是 | - |
| `options` | `object` | 否 | - |
| `options.houseSystem` | `enum("placidus" \| "whole_sign" \| "equal" \| "koch" \| "porphyry" \| "regiomontanus" \| "campanus" \| "alcabitius" ...共12项)` | 否 | 全部枚举：`placidus` / `whole_sign` / `equal` / `koch` / `porphyry` / `regiomontanus` / `campanus` / `alcabitius` / `morinus` / `meridian` / `polich_page` / `vehlow` |
| `options.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（古典/中世纪复兴常用）。 |
| `options.lotOfFortuneMode` | `enum("sect-reversed" \| "ptolemy-constant")` | 否 | 福点昼夜公式：sect-reversed 为分昼夜翻转（默认，希腊化主流），ptolemy-constant 为托勒密不分昼夜恒用昼式（Asc + Moon - Sun）。 |
| `options.points` | `array<enum("sun" \| "moon" \| "mercury" \| "venus" \| "mars" \| "jupiter" \| "saturn" \| "uranus" ...共24项)>` | 否 | - |
| `options.aspectOrbs` | `object` | 否 | - |
| `options.aspectOrbs.conjunction` | `number (<=15)` | 否 | - |
| `options.aspectOrbs.sextile` | `number (<=15)` | 否 | - |
| `options.aspectOrbs.square` | `number (<=15)` | 否 | - |
| `options.aspectOrbs.trine` | `number (<=15)` | 否 | - |
| `options.aspectOrbs.opposition` | `number (<=15)` | 否 | - |
| `options.includeHouseOverlays` | `boolean` | 否 | - |
| `options.includeComposite` | `boolean` | 否 | 是否计算双方最短圆弧中点组合盘（Composite Chart）及组合盘内部相位；默认开启。 |
| `options.includeDavison` | `boolean` | 否 | 是否计算双方时空盘（Davison Chart）；默认开启。 |
| `options.includeMarks` | `boolean` | 否 | 是否计算双方各自对彼此的马克思盘（Marks Chart）；默认开启。 |
| `options.maxAspects` | `integer (>=1, <=200)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("modern" \| "traditional" \| "hellenistic" \| "timing")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "astrolabe-synastry",
  "input": {
    "question": "问题",
    "person1": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "person2": {
      "year": 1992,
      "month": 8,
      "day": 12,
      "hour": 9,
      "minute": 0,
      "latitude": 31.2,
      "longitude": 121.5,
      "timezone": 8
    }
  }
}
```

#### `vedic` · 印度占星 / Vedic Astrology (Jyotish)

- **用途说明**：印度占星：恒星黄道本命与分盘、月宿、大运、古典格局、八分盘、过境与煞格；提供 birth2 时附双人八部合婚及火星煞互抵。
- **提示词选项（`prompt`）**：`topicIds`: `life`、`career`、`job-change`、`startup-partnership`、`investment-partnership`、`wealth`、`relationship`、`relationship-push`、`relationship-decision`、`reconciliation-decision`、`marriage`、`children`、`family`、`home-move`、`settle-relocate`、`social`、`emotion`、`growth`、`talent`、`health`、`study`、`study-advance`、`exam-landing`、`recent`、`chat`；`schools`: `parashari`、`kp`、`jaimini`、`timing`；`ayanamsas`: `lahiri`、`raman`、`krishnamurti`、`fagan_bradley`、`yukteshwar`；说明：印度占星 D1/D9/D10、月宿与大运。独立 MCP/API 提供 birth2 时计算八部合婚与火星煞互抵。网页综合合盘（multi-compat）可汇总印占与其他双人体系。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"parashari","label":"帕拉沙里古典派","focus":"核上升、行星力量、分盘及实成瑜伽，不以单项分数包办"},{"id":"kp","label":"KP 星宿定位派","focus":"逐层核宫头星宿主、次主与星体指征，声明实际岁差与宫制"},{"id":"jaimini","label":"杰米尼体系","focus":"按已用角色星规则读灵魂星、指征和分盘，避免混入其他角色星排序"},{"id":"timing","label":"运限推演","focus":"按所选运限与参考时刻核大运、分运和过境，不把时点当整段"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.name` | `string` | 否 | - |
| `birth.gender` | `enum("male" \| "female")` | 否 | - |
| `birth.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.locationName` | `string` | 否 | - |
| `birth.useTrueSolarTime` | `boolean` | 否 | - |
| `birth.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `birth2` | `object` | 否 | - |
| `birth2.name` | `string` | 否 | - |
| `birth2.gender` | `enum("male" \| "female")` | 否 | - |
| `birth2.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth2.month` | `integer (>=1, <=12)` | 是 | - |
| `birth2.day` | `integer (>=1, <=31)` | 是 | - |
| `birth2.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth2.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth2.second` | `integer (>=0, <=59)` | 否 | - |
| `birth2.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth2.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth2.timeZoneId` | `string` | 否 | - |
| `birth2.locationName` | `string` | 否 | - |
| `birth2.useTrueSolarTime` | `boolean` | 否 | - |
| `birth2.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `referenceTime` | `string (date-time)` | 否 | 运限与过境参考瞬时，省略时使用当前时刻。 |
| `options` | `object` | 否 | - |
| `options.perspective` | `enum("symmetric" \| "p1_as_groom" \| "p2_as_groom")` | 否 | 八部合婚主评分视角，默认无性别对称口径。两个传统有向分始终并列。 |
| `options.ayanamsa` | `enum("lahiri" \| "raman" \| "krishnamurti" \| "fagan_bradley" \| "yukteshwar")` | 否 | 恒星黄道岁差口径：默认 lahiri。 |
| `options.nodeModel` | `enum("true" \| "mean")` | 否 | 罗睺/计都交点模型：默认 true（真交点）。 |
| `prompt` | `object` | 否 | - |
| `prompt.topic` | `enum("life" \| "career" \| "job-change" \| "startup-partnership" \| "investment-partnership" \| "wealth" \| "relationship" \| "relationship-push" ...共25项)` | 否 | 全部枚举：`life` / `career` / `job-change` / `startup-partnership` / `investment-partnership` / `wealth` / `relationship` / `relationship-push` / `relationship-decision` / `reconciliation-decision` / `marriage` / `children` / `family` / `home-move` / `settle-relocate` / `social` / `emotion` / `growth` / `talent` / `health` / `study` / `study-advance` / `exam-landing` / `recent` / `chat` |
| `prompt.schools` | `array<enum("parashari" \| "kp" \| "jaimini" \| "timing")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "vedic",
  "input": {
    "question": "八部合婚分数与火星煞互抵如何？",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "birth2": {
      "year": 1992,
      "month": 8,
      "day": 12,
      "hour": 9,
      "minute": 0,
      "latitude": 31.23,
      "longitude": 121.47,
      "timezone": 8
    },
    "referenceTime": "2026-06-15T04:00:00Z"
  }
}
```

#### `suyao` · 宿曜占星 / Suyao Astrology (27 Lunar Mansions)

- **用途说明**：宿曜占星（《宿曜经》二十七宿）：支持单人双口径对照（农历查表 vs 恒星真宿）、值日宿与双人三九秘法（安坏/荣亲/危成/友衰/业胎）。
- **提示词选项（`prompt`）**：`schools`: `lunar`、`sidereal`、`synastry`、`yanqin`；说明：《宿曜经》二十七宿：支持单人农历查表宿与天文恒星真宿双口径对照、七曜与二十八宿值日、以及双人三九秘法（安坏/荣亲/危成/友衰/业胎）。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"lunar","label":"农历查表宿","focus":"按农历有效月日取本命宿，核流年、流月和凌犯历表"},{"id":"sidereal","label":"恒星月亮真宿","focus":"按 Lahiri 月亮宿位及足数推断，留意缺时与宿界，不套用农历流月"},{"id":"synastry","label":"三九秘法关系","focus":"分别核查表和恒星两轨的双方角色与距离，无对方不推双人关系"},{"id":"yanqin","label":"演禽二十八宿","focus":"比较出生与参考日值日禽宿的五行，另标天文宿距，不并入二十七宿关系"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person1` | `object` | 是 | - |
| `person1.name` | `string` | 否 | - |
| `person1.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person1.month` | `integer (>=1, <=12)` | 是 | - |
| `person1.day` | `integer (>=1, <=31)` | 是 | - |
| `person1.hour` | `integer (>=0, <=23)` | 否 | - |
| `person1.minute` | `integer (>=0, <=59)` | 否 | - |
| `person1.second` | `integer (>=0, <=59)` | 否 | - |
| `person1.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person1.timeZoneId` | `string` | 否 | - |
| `person2` | `object` | 否 | 可选第二人出生资料；提供时计算三九秘法双人星宿关系。 |
| `person2.name` | `string` | 否 | - |
| `person2.year` | `integer (>=1900, <=2100)` | 是 | - |
| `person2.month` | `integer (>=1, <=12)` | 是 | - |
| `person2.day` | `integer (>=1, <=31)` | 是 | - |
| `person2.hour` | `integer (>=0, <=23)` | 否 | - |
| `person2.minute` | `integer (>=0, <=59)` | 否 | - |
| `person2.second` | `integer (>=0, <=59)` | 否 | - |
| `person2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `person2.timeZoneId` | `string` | 否 | - |
| `targetDate` | `object` | 否 | 可选目标公历日期，用于查看当日值日宿、甘露/金刚峰/罗刹日及对本命宿的三九关系。 |
| `targetDate.year` | `integer (>=1900, <=2100)` | 是 | - |
| `targetDate.month` | `integer (>=1, <=12)` | 是 | - |
| `targetDate.day` | `integer (>=1, <=31)` | 是 | - |
| `options` | `object` | 否 | - |
| `options.leapMonthPolicy` | `enum("base_month" \| "split_15")` | 否 | 闰月查表策略：默认 base_month（按本月），split_15 为十六日起归下月。 |
| `options.oxMergeRule` | `enum("nv" \| "dou")` | 否 | 二十八宿遇牛宿时的归并规则。省略时，值日默认 nv（归女宿），值年默认 dou（归斗宿）。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("lunar" \| "sidereal" \| "synastry" \| "yanqin")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "suyao",
  "input": {
    "question": "问题",
    "person1": {
      "name": "甲",
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "timezone": 8
    },
    "person2": {
      "name": "乙",
      "year": 1992,
      "month": 8,
      "day": 12,
      "hour": 9,
      "minute": 0,
      "timezone": 8
    }
  }
}
```

#### `human-design` · 人类图 / Human Design (BodyGraph & Variables)

- **用途说明**：人类图（Human Design）：基于回归黄道出生盘与 -88° 太阳弧设计时间，计算 64 闸门、36 通道、9 大中心连通图谱、类型策略、内在权威、人生角色、轮回交叉与 PHS 四箭头变量（支持可选双人合图）。
- **提示词选项（`prompt`）**：`schools`: `rave`、`gene-keys`、`phs`；说明：人类图输出 9 大中心、36 通道、类型、权威、人生角色与 PHS 变量。独立 MCP/API 的 referenceTime 指定过境与太阳回归时刻，birth2 启用双人合图。网页可将其纳入综合合盘或多术数合参。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"rave","label":"经典机械图谱派","focus":"由通道定义和中心连通核类型、策略、权威及悬空闸门"},{"id":"gene-keys","label":"基因天命四核心","focus":"依个性及设计日地的四个闸门和爻线核两组对轴，不补造未载的词条"},{"id":"phs","label":"四箭头与环境变量","focus":"按日地和交点的色调核四箭头，分清设计与个性两侧，不推导诊疗建议"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `birth` | `object` | 是 | - |
| `birth.name` | `string` | 否 | - |
| `birth.gender` | `enum("male" \| "female")` | 否 | - |
| `birth.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 否 | - |
| `birth.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.locationName` | `string` | 否 | - |
| `birth.useTrueSolarTime` | `boolean` | 否 | - |
| `birth.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `birth2` | `object` | 否 | 可选第二人出生资料；提供时计算双人合图（通道电磁/伴侣/主导/妥协分类与 9 大中心定义叠加）。 |
| `birth2.name` | `string` | 否 | - |
| `birth2.gender` | `enum("male" \| "female")` | 否 | - |
| `birth2.year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `birth2.month` | `integer (>=1, <=12)` | 是 | - |
| `birth2.day` | `integer (>=1, <=31)` | 是 | - |
| `birth2.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth2.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth2.second` | `integer (>=0, <=59)` | 否 | - |
| `birth2.latitude` | `number (>=-90, <=90)` | 是 | - |
| `birth2.longitude` | `number (>=-180, <=180)` | 是 | - |
| `birth2.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth2.timeZoneId` | `string` | 否 | - |
| `birth2.locationName` | `string` | 否 | - |
| `birth2.useTrueSolarTime` | `boolean` | 否 | - |
| `birth2.coordinateAccuracy` | `enum("user-provided" \| "administrative-center" \| "province-approximation" \| "mixed" \| "unspecified")` | 否 | - |
| `referenceTime` | `string (date-time)` | 否 | 可选每日过境与流年太阳回归参考瞬时（UTC ISO 字符串）。 |
| `options` | `object` | 否 | - |
| `options.nodeModel` | `enum("true" \| "mean")` | 否 | 南北交点口径：默认 true（真交点）。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("rave" \| "gene-keys" \| "phs")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "human-design",
  "input": {
    "question": "今年的太阳回归与过境通道有哪些？",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "latitude": 39.9,
      "longitude": 116.4,
      "timezone": 8
    },
    "referenceTime": "2026-06-15T04:00:00Z"
  }
}
```

### 分类：奇门六壬 / Qi Men, Liu Ren & Three Styles

#### `qimen` · 奇门遁甲 / Qi Men Dun Jia

- **用途说明**：奇门遁甲时局：按年、月、日、时及转盘或飞盘排局，支持地方时、真太阳时和时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `hourly`；`schools`: {"gongwei":{"label":"宫位用神法","category":"断法"},"geju":{"label":"格局取象法","category":"断法"},"zhuke":{"label":"主客方略法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`calculationRules`: {"qimen":{"method":["zhuanpan","feipan"],"feipanMode":["star-only","all-fly"],"juMethod":["chaibu","zhirun","maoshan"],"centerPalace":["kun2","yang-gen8-yin-kun2"]}}；说明：feipanMode 仅适用于飞盘，全飞不用寄宫。juMethod 仅时家、日家可选。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"gongwei","label":"宫位用神法","focus":"先定位用神落宫→核门星神与旺衰空迫→宫间制化"},{"id":"geju","label":"格局取象法","focus":"看干格与门星伏反吟→核入墓、击刑或空亡→辨格局受制"},{"id":"zhuke","label":"主客方略法","focus":"依盘面主客定位→比落宫生克及动静→区分先后与进退"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `range` | `object` | 否 | - |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `qimen` | `object` | 否 | - |
| `qimen.method` | `enum("zhuanpan" \| "feipan")` | 否 | - |
| `qimen.feipanMode` | `enum("star-only" \| "all-fly")` | 否 | 飞盘细分子口径（仅 method=feipan 适用）：默认 star-only（九星飞宫、八门八神环转）；all-fly 为九星、八门加中门、九神皆按洛书九宫飞布。 |
| `qimen.juMethod` | `enum("chaibu" \| "zhirun" \| "maoshan")` | 否 | 拆补、置闰或茅山道人法，仅时家和日家可选。 |
| `qimen.centerPalace` | `enum("kun2" \| "yang-gen8-yin-kun2")` | 否 | 中五宫寄宫口径：默认 kun2（一律寄坤二）；yang-gen8-yin-kun2 为阳遁寄艮八、阴遁寄坤二。九宫全飞实落中宫，不用寄宫。 |
| `qimen.scope` | `enum("hour" \| "day" \| "month" \| "year")` | 否 | hour、day、month、year 分别是时家、日家、月家、年家。 |
| `qimen.timeStandard` | `enum("beijing" \| "civil" \| "true-solar")` | 否 | 默认北京时间；civil 使用指定时区；true-solar 使用经度校正日、时干支，节气仍按真实瞬时确定。 |
| `qimen.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `qimen.timezone` | `number (>=-12, <=14)` | 否 | civil 模式可指定固定 UTC 偏移小时，与 timeZoneId 二选一。 |
| `qimen.timeZoneId` | `string` | 否 | civil 模式可指定 IANA 时区，自动处理夏令时，与 timezone 二选一。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("gongwei" \| "geju" \| "zhuke")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "qimen",
  "input": {
    "question": "问题",
    "qimen": {
      "scope": "hour",
      "method": "zhuanpan",
      "juMethod": "chaibu"
    }
  }
}
```

#### `qimen-lifetime` · 奇门终身局 / Qi Men Dun Jia Natal / Lifetime Chart

- **用途说明**：奇门终身局预览：支持精确出生或出生区间候选秒、本命盘、阶段与可选动态日期扫描。
- **提示词选项（`prompt`）**：`topics`: `career`、`wealth`、`marriage`、`health`、`academic`、`relocation`、`family`、`children`、`partnership`；`schools`: `gongwei`、`geju`、`zhuke`；`scopes`: `full`、`natal`、`stage`；`detailModes`: `compact`、`full`；`stageModels`: `pillarFourLimits`、`palaceWalk`、`fushiAlternating`、`decadalGanzhi`；`calculationRules`: {"method":["zhuanpan","feipan"],"feipanMode":["star-only","all-fly"],"juMethod":["chaibu","zhirun","maoshan"],"centerPalace":["kun2","yang-gen8-yin-kun2"]}；说明：支持精确出生或范围候选秒、四种分运模型及可选流年动态扫描。排局参数在顶层，feipanMode 仅适用于飞盘。年计沿用布宫方式，另依三元定局。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"gongwei","label":"本命宫位用神法","focus":"核年命与日干落宫→看所问主题宫→查同宫门星神与空迫"},{"id":"geju","label":"终身格局取象法","focus":"辨本命伏反吟与九宫干格→核入墓击刑制化→再看已列阶段能否引动"},{"id":"zhuke","label":"终身主客方略法","focus":"分本命与所问对象→比相关宫位生克→只在已列时间层核阶段变化"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `name` | `string` | 否 | - |
| `birth` | `object` | 是 | 精确出生钟表时间；默认北京时间。IANA 时区的夏令时回拨需同时指定正确的 timezone。 |
| `birth.year` | `integer (>=1900, <=2200)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.second` | `integer (>=0, <=59)` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | 可选出生范围；birth 必须对应起点，每次计算 index 指定的候选秒。 |
| `birthRange.start` | `string (date-time)` | 是 | - |
| `birthRange.end` | `string (date-time)` | 是 | - |
| `birthRange.index` | `integer (>=0, <=9007199254740991)` | 否 | - |
| `gender` | `enum("male" \| "female")` | 否 | 九宫巡行和十年干支大运需要提供。 |
| `method` | `enum("zhuanpan" \| "feipan")` | 否 | - |
| `feipanMode` | `enum("star-only" \| "all-fly")` | 否 | 飞盘细分子口径（仅 method=feipan 适用）：默认 star-only（九星飞宫、八门八神环转）；all-fly 为九星、八门加中门、九神皆按洛书九宫飞布。 |
| `juMethod` | `enum("chaibu" \| "zhirun" \| "maoshan")` | 否 | 拆补、置闰或茅山道人法，仅时家和日家可选。 |
| `centerPalace` | `enum("kun2" \| "yang-gen8-yin-kun2")` | 否 | 中五宫寄宫口径：默认 kun2（一律寄坤二）；yang-gen8-yin-kun2 为阳遁寄艮八、阴遁寄坤二。九宫全飞实落中宫，不用寄宫。 |
| `topics` | `array<enum("career" \| "wealth" \| "marriage" \| "health" \| "academic" \| "relocation" \| "family" \| "children" ...共9项)>` | 否 | - |
| `periodRange` | `object` | 否 | 动态扫描的当地公历日期，两端包含，最多连续 31 个年份。 |
| `periodRange.startDate` | `string (date)` | 是 | - |
| `periodRange.endDate` | `string (date)` | 是 | - |
| `stagePolicy` | `object` | 否 | - |
| `stagePolicy[分支].model` | `const "pillarFourLimits"` | 是 | - |
| `stagePolicy[分支].anchorRule` | `enum("birthInstant" \| "solarTermBoundary" \| "lunarNewYear")` | 否 | - |
| `stagePolicy[分支].ageSystem` | `enum("fullYears" \| "nominalAge")` | 否 | - |
| `stagePolicy[分支].model` | `const "palaceWalk"` | 是 | - |
| `stagePolicy[分支].anchorRule` | `enum("birthInstant" \| "solarTermBoundary" \| "lunarNewYear")` | 否 | - |
| `stagePolicy[分支].ageSystem` | `enum("fullYears" \| "nominalAge")` | 否 | - |
| `stagePolicy[分支].yearsPerStage` | `integer (>=1, <=100)` | 否 | - |
| `stagePolicy[分支].model` | `const "fushiAlternating"` | 是 | - |
| `stagePolicy[分支].anchorRule` | `enum("birthInstant" \| "solarTermBoundary" \| "lunarNewYear")` | 否 | - |
| `stagePolicy[分支].ageSystem` | `enum("fullYears" \| "nominalAge")` | 否 | - |
| `stagePolicy[分支].model` | `const "decadalGanzhi"` | 是 | - |
| `stagePolicy[分支].ageSystem` | `enum("fullYears" \| "nominalAge")` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.scope` | `enum("full" \| "natal" \| "stage")` | 否 | - |
| `prompt.stageIndex` | `integer (>=0, <=9007199254740991)` | 否 | - |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | 动态日支日期：compact 汇总数量，full 列出全部实际命中日期。 |
| `prompt.schools` | `array<enum("gongwei" \| "geju" \| "zhuke")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "qimen-lifetime",
  "input": {
    "question": "问题",
    "birth": {
      "year": 1990,
      "month": 5,
      "day": 15,
      "hour": 14,
      "minute": 30,
      "second": 0,
      "timezone": 8
    },
    "gender": "male",
    "stagePolicy": {
      "model": "decadalGanzhi"
    }
  }
}
```

#### `liuren` · 大六壬 / Da Liu Ren

- **用途说明**：大六壬单事占问：按指定或当前时刻排四课三传，支持真太阳时及起课时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `event`；`schools`: {"keti":{"label":"课体法","category":"断法"},"bifafu":{"label":"《毕法赋》法（选条）","category":"断法"},"leishen":{"label":"类神神将法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"keti","label":"课体法","focus":"四课发用与课体→三传次序→查空陷和制化"},{"id":"bifafu","label":"《毕法赋》法（选条）","focus":"核毕法选条→逐一看成立条件与空亡制约，不补断未核条目"},{"id":"leishen","label":"类神神将法","focus":"按题域取类神→核临乘与归传→辨空亡旺衰"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | 实际起课时刻；省略时使用本次 currentTime。 |
| `range` | `object` | 否 | - |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `liuren` | `object` | 否 | - |
| `liuren.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时，节气和月将依据实际时刻。 |
| `liuren.dayNightMode` | `enum("mao-you" \| "sunrise-sunset")` | 否 | 默认卯至申为昼、酉至寅为夜；也可按实际占时与当地日出日落。 |
| `liuren.latitude` | `number (>=-90, <=90)` | 否 | 仅日出日落分界可用，省略时使用北京参考纬度。 |
| `liuren.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填；日出日落分界可选，省略时使用北京参考经度。 |
| `liuren.shehaiMode` | `enum("depth" \| "meng-zhong-ji")` | 否 | 涉害默认深度优先；亦可先比所临地盘孟仲季。 |
| `liuren.guiRenTable` | `enum("jia-wu-geng-chou-wei" \| "jia-yang-wu-geng-niu")` | 否 | 贵人起例口诀：默认 jia-wu-geng-chou-wei（甲戊庚牛羊）；jia-yang-wu-geng-niu 为古本甲羊戊庚牛。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("keti" \| "bifafu" \| "leishen")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "liuren",
  "input": {
    "question": "问题",
    "prompt": {
      "topicId": "career"
    }
  }
}
```

#### `jinkoujue` · 金口诀 / Da Liu Ren Jin Kou Jue

- **用途说明**：金口诀单事占问：按时间、指定地分、数字或随机方式起课，支持真太阳时与起课时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `event`；`schools`: {"siwei":{"label":"四位生克法","category":"断法"},"fayong":{"label":"阴阳发用法","category":"断法"},"wudong":{"label":"五动三动法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"siwei","label":"四位生克法","focus":"核人元、贵神、将神、地分→查上下生克及空亡"},{"id":"fayong","label":"阴阳发用法","focus":"辨四位阴阳→依已取用爻→核旺衰空破与发动"},{"id":"wudong","label":"五动三动法","focus":"列动象的生克双方→辨五动与三动→遇空弱核能否落实"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | 实际起课时刻；省略时使用本次 currentTime。 |
| `range` | `object` | 否 | - |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `jinkoujue` | `object` | 否 | - |
| `jinkoujue.method` | `enum("time" \| "branch" \| "number" \| "random")` | 否 | - |
| `jinkoujue.branch` | `enum("子" \| "丑" \| "寅" \| "卯" \| "辰" \| "巳" \| "午" \| "未" ...共12项)` | 否 | 全部枚举：`子` / `丑` / `寅` / `卯` / `辰` / `巳` / `午` / `未` / `申` / `酉` / `戌` / `亥` |
| `jinkoujue.number` | `integer (>=1, <=9007199254740991)` | 否 | - |
| `jinkoujue.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时，节气和月将依据实际时刻。 |
| `jinkoujue.dayNightMode` | `enum("mao-you" \| "sunrise-sunset")` | 否 | 默认卯至申为昼、酉至寅为夜；也可按实际占时与当地日出日落。 |
| `jinkoujue.latitude` | `number (>=-90, <=90)` | 否 | 仅日出日落分界可用，省略时使用北京参考纬度。 |
| `jinkoujue.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填；日出日落分界可选，省略时使用北京参考经度。 |
| `jinkoujue.guiRenTable` | `enum("jia-wu-geng-chou-wei" \| "jia-yang-wu-geng-niu")` | 否 | 贵人起例口诀：默认 jia-wu-geng-chou-wei（甲戊庚牛羊）；jia-yang-wu-geng-niu 为古本甲羊戊庚牛。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("siwei" \| "fayong" \| "wudong")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "jinkoujue",
  "input": {
    "question": "问题",
    "jinkoujue": {
      "method": "branch",
      "branch": "午"
    }
  }
}
```

#### `xiaoliuren` · 小六壬 / Xiao Liu Ren (Little Six Ren)

- **用途说明**：小六壬占问：按指定或当前时刻（或三数活起）起课，支持通行或多能鄙事口径、晚子时换日、闰月折算与起课时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `event`；`schools`: {"shunshu":{"label":"六宫顺数法","category":"断法"},"gongjue":{"label":"六宫歌诀法","category":"断法"},"daoliu":{"label":"道家小六壬","category":"流派"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"shunshu","label":"六宫顺数法","focus":"按实用起法辨三宫次序→核末宫与前两宫承接"},{"id":"gongjue","label":"六宫歌诀法","focus":"逐宫读歌诀与取象→核前后吉凶制约，不补歌诀原句"},{"id":"daoliu","label":"道家小六壬","focus":"三宫体用→五行生克与时令→落宫制约"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `range` | `object` | 否 | 不确定的起课时间范围；按节气、换日与时辰分界切分候选分支。 |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `xiaoliuren` | `object` | 否 | - |
| `xiaoliuren.rule` | `enum("common" \| "duoneng")` | 否 | common 为通行掌诀；duoneng 按《多能鄙事》月宫下一宫起初一。 |
| `xiaoliuren.ziHourMode` | `enum("00:00" \| "23:00")` | 否 | 晚子时（23:00–24:00）换日口径：默认 00:00（民用零点换日）；23:00 为晚子时换入次日农历日期。 |
| `xiaoliuren.leapMonthMode` | `enum("same" \| "next" \| "split-15")` | 否 | 农历闰月折算口径：默认 same（闰月沿用同名月序）；next 为按下一月算；split-15 为前十五日按本月、十五日后按下月。 |
| `xiaoliuren.numbers` | `array` | 否 | 三数起课法：提供三个正整数直接起月宫、日宫、时宫。 |
| `xiaoliuren.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时、农历日与时辰。 |
| `xiaoliuren.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("shunshu" \| "gongjue" \| "daoliu")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "xiaoliuren",
  "input": {
    "question": "问题",
    "xiaoliuren": {
      "rule": "common"
    }
  }
}
```

#### `taiyi` · 太乙神数 / Tai Yi Shen Shu

- **用途说明**：太乙神数：按年、月、日、时计排盘；年计须提供年份，月日时计支持起局时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `yearly`、`monthly`、`daily`、`hourly`；`defaultScope`: `yearly`；`schools`: {"zhuke":{"label":"主客定算法","category":"断法"},"gongwei":{"label":"宫位神将法","category":"断法"},"jisuan":{"label":"积算十六神","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"zhuke","label":"主客定算法","focus":"看主客定算长短与和否→核四将落宫→辨主客进退条件"},{"id":"gongwei","label":"宫位神将法","focus":"定位太乙、文昌、始击→核三门五将与关囚迫击→分主客"},{"id":"jisuan","label":"积算十六神","focus":"核所选年、月、日或时计的积算→看三才缺项与阴阳相和→核局数"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `range` | `object` | 否 | - |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `taiyi` | `object` | 是 | - |
| `taiyi.scope` | `enum("year" \| "month" \| "day" \| "hour")` | 否 | - |
| `taiyi.year` | `integer (>=1900, <=2200)` | 否 | - |
| `taiyi.date` | `string (date-time)` | 否 | 月、日、时计的起局时刻；省略时使用本次 currentTime，按北京时间计算。 |
| `taiyi.ganZhi` | `string` | 否 | 可选本计干支；须与所选年份或日期一致。 |
| `taiyi.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 月、日、时计可选择真太阳时；年月节气及阴阳遁仍按实际瞬时。 |
| `taiyi.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("yearly" \| "monthly" \| "daily" \| "hourly")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("zhuke" \| "gongwei" \| "jisuan")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "taiyi",
  "input": {
    "question": "问题",
    "taiyi": {
      "scope": "year",
      "year": 2025
    }
  }
}
```

### 分类：占卜灵签 / I Ching, Tarot & Divination

#### `liuyao` · 六爻 / Liu Yao (I Ching Six Lines Divination)

- **用途说明**：六爻单事占问：支持时间起卦（农历年月日时取数）、手工爻值、三钱、蓍草和起卦时间范围。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `event`；`schools`: {"huozhulin":{"label":"火珠林法","category":"断法"},"bushizhengzong":{"label":"《卜筮正宗》法","category":"断法"},"zengshanbuyi":{"label":"《增删卜易》法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"huozhulin","label":"火珠林法","focus":"纳甲六亲、世应定位→月日旺衰→动变生克"},{"id":"bushizhengzong","label":"《卜筮正宗》法","focus":"用神与原忌仇神定位→动静制化→空破反证"},{"id":"zengshanbuyi","label":"《增删卜易》法","focus":"一事一用→日月动变的实际作用→空破冲合与应期条件"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `range` | `object` | 否 | 不确定的起卦时间范围；时间起卦按各分支代表时刻的农历年月日时独立起卦，其余起卦方式所有分支共用同一次起卦结果。 |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `liuyao` | `object` | 否 | - |
| `liuyao.method` | `enum("time" \| "manual" \| "coins" \| "yarrow")` | 否 | 默认 time：按起卦时刻的农历年月日时取数起卦（先天八卦与六爻取余，支持早晚子时换日与真太阳时）；manual 提供六爻值；coins 随机模拟或提交三钱结果；yarrow 随机模拟或提交蓍草分堆。 |
| `liuyao.yaos` | `array<integer (>=6, <=9)>` | 否 | - |
| `liuyao.yarrowSplits` | `array<integer (<=9007199254740991)>` | 否 | 调用方提供的十八变左堆数；不提供时由程序模拟分堆。 |
| `liuyao.yarrowSplitSource` | `enum("user-record" \| "simulated" \| "mixed")` | 否 | 十八变分堆的来源：手工记录、程序模拟或二者混合；随 yarrowSplits 一起提供。 |
| `liuyao.coinThrows` | `array<object>` | 否 | 调用方提供六次三钱结果；不提供时由程序模拟。 |
| `liuyao.coinThrows[].coins` | `array<const 2 \| const 3>` | 是 | - |
| `liuyao.coinThrows[].total` | `const 6 \| const 7 \| const 8 \| const 9` | 是 | - |
| `liuyao.timezoneOffsetMinutes` | `integer (>=-720, <=840)` | 否 | 民用时区偏移分钟数；默认 480。 |
| `liuyao.ziHourMode` | `enum("23:00" \| "00:00")` | 否 | 早晚子时换日口径：默认 23:00（23点换日柱）；00:00 为0点换日柱。 |
| `liuyao.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时，年月仍按实际瞬时。 |
| `liuyao.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("huozhulin" \| "bushizhengzong" \| "zengshanbuyi")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "liuyao",
  "input": {
    "question": "问题",
    "liuyao": {
      "method": "manual",
      "yaos": [
        6,
        7,
        8,
        9,
        7,
        8
      ]
    }
  }
}
```

#### `meihua` · 梅花易数 / Mei Hua Yi Shu (Plum Blossom Numerology)

- **用途说明**：梅花易数占问：按时间、数字、声音、文字、方位物象、随机方式或起卦时间范围起卦。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`family`、`academic`、`timing`；`scopeIds`: `event`、`hourly`、`daily`、`monthly`、`yearly`、`custom`；`defaultScope`: `event`；`schools`: {"tiyong":{"label":"体用生克法","category":"断法"},"xiangshu":{"label":"象数取象法","category":"断法"},"yaoci":{"label":"卦爻辞参断法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`calculationRules`: {"meihua":{"ziHourMode":["23:00","00:00"]}}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"tiyong","label":"体用生克法","focus":"按动爻定体用→核月令旺衰与生克→看互变对体的制化"},{"id":"xiangshu","label":"象数取象法","focus":"分上下卦物象→看互卦过程→以变卦检验取象是否连贯"},{"id":"yaoci","label":"卦爻辞参断法","focus":"先读已列本卦动爻辞→联系变卦语境→区分原文与释义，缺文不补"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `range` | `object` | 否 | 不确定的起卦时间范围；按节气、换日与时辰分界切分候选分支。 |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `meihua` | `object` | 否 | - |
| `meihua.method` | `enum("time" \| "number" \| "sound" \| "character" \| "direction" \| "random")` | 否 | 时间、数字、声音、文字、方位物象或随机起卦；默认时间起卦。 |
| `meihua.number` | `integer (<=9007199254740991)` | 否 | 数字起卦时提供正整数。 |
| `meihua.soundCount` | `integer (<=9007199254740991)` | 否 | 声音起卦时提供声音次数。 |
| `meihua.characterText` | `string` | 否 | 文字起卦原文；按 Unicode 字符计数。 |
| `meihua.characterCount` | `integer (>=1, <=100)` | 否 | 未提供原文时可提供字数；一字提供左右笔画，二至三字提供逐字笔画，四至十字提供传统声数。 |
| `meihua.characterTones` | `array<integer (>=1, <=4)>` | 否 | 四至十字的传统平、上、去、入声数 1–4，不等同于普通话四声。原文与字数均省略时按数组长度计字。 |
| `meihua.characterStrokeCounts` | `array<integer (<=9007199254740991)>` | 否 | 二至三字的逐字笔画数。原文与字数均省略时按数组长度计字。 |
| `meihua.characterLeftStrokes` | `integer (<=9007199254740991)` | 否 | - |
| `meihua.characterRightStrokes` | `integer (<=9007199254740991)` | 否 | - |
| `meihua.direction` | `enum("northwest" \| "west" \| "south" \| "east" \| "southeast" \| "north" \| "northeast" \| "southwest")` | 否 | - |
| `meihua.objectType` | `enum("heaven" \| "lake" \| "fire" \| "thunder" \| "wind" \| "water" \| "mountain" \| "earth")` | 否 | - |
| `meihua.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时、农历日与时辰取数，年月仍按实际瞬时。 |
| `meihua.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `meihua.ziHourMode` | `enum("23:00" \| "00:00")` | 否 | 晚子时（23:00–24:00）换日口径：默认 23:00（子初换入次日农历年月日，与次日子时一致）；00:00 为民用零点换日（保留当日农历年月日）。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共18项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "hourly" \| "daily" \| "monthly" \| "yearly" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("tiyong" \| "xiangshu" \| "yaoci")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "meihua",
  "input": {
    "question": "问题",
    "meihua": {
      "method": "number",
      "number": 135
    }
  }
}
```

#### `tarot` · 塔罗 / Tarot

- **用途说明**：塔罗占问：选择牌阵，可随机抽牌或按牌位提供已选牌号与正逆位。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`custom`；`defaultScope`: `event`；`schools`: {"rws":{"label":"RWS 图像法","category":"流派"},"yuansu":{"label":"元素与数序法","category":"断法"},"narrative":{"label":"牌阵叙事法","category":"断法"},"marseille":{"label":"马赛传统","category":"流派"},"golden-dawn":{"label":"黄金黎明对应法","category":"流派"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"rws","label":"RWS 图像法","focus":"依韦特牌号、实抽牌位和正逆位读意，未提供的图像细节不作证据"},{"id":"yuansu","label":"元素与数序法","focus":"比较花色元素、主牌补位及同数同阶，强度不替代正逆位"},{"id":"narrative","label":"牌阵叙事法","focus":"沿阵内关联方向串联实抽牌，双线各自读到终点，独立建议另列"},{"id":"marseille","label":"马赛传统","focus":"按马赛大牌编号和小牌点数比较相邻数序，愚者不入序，宫廷牌不作点数"},{"id":"golden-dawn","label":"黄金黎明对应法","focus":"核主牌字母及行星、星座或元素归属，结合小牌花色与邻位元素尊贵"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `tarot` | `object` | 否 | - |
| `tarot.spread` | `enum("single" \| "three" \| "love" \| "career" \| "decision" \| "celtic" \| "chakra" \| "year" ...共18项)` | 否 | 全部枚举：`single` / `three` / `love` / `career` / `decision` / `celtic` / `chakra` / `year` / `mindBodySpirit` / `horseshoe` / `holyTriangle` / `universal` / `fourElements` / `hexagram` / `relationship` / `wealth` / `problemSolving` / `twelveHouses` |
| `tarot.deckScope` | `enum("all" \| "major")` | 否 | 牌组范围：默认 all（78张全牌）；major 为仅使用 22 张大阿卡纳。 |
| `tarot.reversalMode` | `enum("realistic" \| "balanced" \| "upright-only")` | 否 | 洗牌正逆位模式：默认 realistic（约 30% 逆位，贴近现实洗牌手感）；balanced（经典对半 50%）；upright-only（仅正位，0% 逆位）。 |
| `tarot.manualCards` | `array<object>` | 否 | 按牌位顺序提供已选择的牌号 1–78 和正逆位；也可由交互界面逐张选择后提交。 |
| `tarot.manualCards[].id` | `integer (>=1, <=78)` | 是 | - |
| `tarot.manualCards[].reversed` | `boolean` | 是 | - |
| `tarot.selectionMode` | `enum("manual" \| "interactive" \| "random")` | 否 | 记录已提供的牌面来自手工录入、界面逐张抽取或界面随机抽取；不传牌面时省略。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("rws" \| "yuansu" \| "narrative" \| "marseille" \| "golden-dawn")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "tarot",
  "input": {
    "question": "问题",
    "tarot": {
      "spread": "single",
      "manualCards": [
        {
          "id": 1,
          "reversed": false
        }
      ]
    }
  }
}
```

#### `lenormand` · 雷诺曼 / Lenormand

- **用途说明**：雷诺曼占问：选择牌阵，可随机抽牌或按牌位提供已选牌号。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`custom`；`defaultScope`: `event`；`schools`: {"combination":{"label":"邻牌组合法","category":"断法"},"eventline":{"label":"事件线法","category":"断法"},"significator":{"label":"主题牌法","category":"断法"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"combination","label":"邻牌组合法","focus":"核对已列组合，分清固定组合与本次位置产生的连读"},{"id":"eventline","label":"事件线法","focus":"按时间位、双支路或行列解读，不把矩阵换行当相邻"},{"id":"significator","label":"主题牌法","focus":"先定位实际命中人物牌和主题牌，再看近邻、所落宫与宫链"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `lenormand` | `object` | 否 | - |
| `lenormand.spread` | `enum("single" \| "three" \| "five" \| "relationship" \| "decision" \| "nine" \| "element" \| "grandTableau")` | 否 | - |
| `lenormand.grandTableauLayout` | `enum("9x4" \| "8x4+4")` | 否 | 大桌布局：默认 9x4（九列四排）；8x4+4 为八列四排加四张宿命牌。 |
| `lenormand.manualCardIds` | `array<integer (>=1, <=36)>` | 否 | 按牌位顺序提供已选择的牌号 1–36，不可重复；也可由交互界面逐张选择后提交。 |
| `lenormand.selectionMode` | `enum("manual" \| "interactive" \| "random")` | 否 | 记录已提供的牌面来自手工录入、界面逐张抽取或界面随机抽取；不传牌面时省略。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("combination" \| "eventline" \| "significator")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "lenormand",
  "input": {
    "question": "问题",
    "lenormand": {
      "spread": "single",
      "manualCardIds": [
        1
      ]
    }
  }
}
```

#### `random-divination` · 随机起卦 / Random Divination

- **用途说明**：明确要求随机选一种占法时使用；先选择已启用的术数，再按其默认方式起盘并返回完整结果。
- **提示词选项（`prompt`）**：说明：首次只选择已启用术数，按默认方式起盘一次，不传 prompt。追问时按 data.selectedMethod 查该项 schoolGuides，传入相应 prompt.schools 沿用原盘。太乙使用北京时间所在年年计，塔罗与雷诺曼默认单张。

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `methods` | `array<enum("liuyao" \| "meihua" \| "xiaoliuren" \| "jinkoujue" \| "qimen" \| "liuren" \| "taiyi" \| "tarot" ...共11项)>` | 否 | 可限定随机选择的术数；须已在当前服务启用。省略时使用已启用的全部可选术数。 |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "random-divination",
  "input": {
    "question": "问题",
    "methods": [
      "liuyao"
    ]
  }
}
```

#### `ssgw` · 三山国王灵签 / Three Mountain Kings Oracle Lots (92 Lots)

- **用途说明**：三山国王灵签：随机求签或输入 1 至 92 的指定签号，返回签文和解读提示词。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`custom`；`defaultScope`: `event`；`schools`: {"qianshi":{"label":"签诗本义法","category":"解读"},"diangu":{"label":"典故参读法","category":"解读"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"qianshi","label":"签诗本义法","focus":"引本签原句→按意象转折说明前提→区分签文与解说"},{"id":"diangu","label":"典故参读法","focus":"核本签附载典故→对照人物处境与签意→回到题域，未载不补"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `ssgw` | `object` | 否 | - |
| `ssgw.method` | `enum("random" \| "manual")` | 否 | - |
| `ssgw.number` | `integer (>=1, <=92)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("qianshi" \| "diangu")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "ssgw",
  "input": {
    "question": "问题",
    "ssgw": {
      "method": "manual",
      "number": 1
    }
  }
}
```

#### `sanshan-shengbei` · 三山圣筶 / Three Mountain Kings Shengbei (81 Ternary Divination)

- **用途说明**：三山圣筶：以巾山、明山、独山、巡境四筶构成 81 巡境局，结合笑杯活眼复掷、营盘策略与界石候气交付结构化推演。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`custom`；`defaultScope`: `event`；`schools`: {"bianju":{"label":"本之局对读","category":"解读"},"houqi":{"label":"营盘候气法","category":"解读"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"bianju","label":"本之局对读","focus":"核四筶本局→逐位看活眼复掷→比之局，未落定须保留分支"},{"id":"houqi","label":"营盘候气法","focus":"以鼎势与营盘为主→查候气协同→核节奏与节点，暂局不定应期"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | - |
| `sanshanShengbei` | `object` | 否 | - |
| `sanshanShengbei.method` | `enum("random" \| "manual" \| "interactive")` | 否 | 起局方式：random 为按物理概率随机掷筶（默认）；manual / interactive 为手工或交互掷得四筶。 |
| `sanshanShengbei.casts` | `array` | 否 | 依次为巾山位、明山位、独山位、巡境位四筶结果（sacred/laugh/yin）。 |
| `sanshanShengbei.recasts` | `array<object>` | 否 | 笑杯活眼槽位的复掷结果列表，每槽最多 3 掷；除最后一掷外须为 laugh。 |
| `sanshanShengbei.recasts[].slot` | `const 0 \| const 1 \| const 2 \| const 3` | 是 | - |
| `sanshanShengbei.recasts[].throws` | `array<enum("sacred" \| "laugh" \| "yin")>` | 是 | - |
| `sanshanShengbei.timeStandard` | `enum("beijing" \| "true-solar")` | 否 | 默认北京时间；true-solar 以经度校正日时干支，节气仍按实际瞬时。 |
| `sanshanShengbei.longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("bianju" \| "houqi")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "sanshan-shengbei",
  "input": {
    "question": "问题",
    "sanshanShengbei": {
      "method": "manual",
      "casts": [
        "sacred",
        "laugh",
        "sacred",
        "sacred"
      ],
      "recasts": [
        {
          "slot": 1,
          "throws": [
            "sacred"
          ]
        }
      ]
    }
  }
}
```

#### `zhuge` · 诸葛神数 / Zhuge Shenshu (384 Oracle Verses)

- **用途说明**：诸葛神数：统一支持汉字三字、三数字取签（第 1–384 签）与五枚铜钱起卦（三十二课），切换 zhuge.method 即可。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`relationship`、`career`、`wealth`、`health`、`family`、`academic`、`timing`；`scopeIds`: `event`、`custom`；`defaultScope`: `event`；`schools`: {"qushu":{"label":"数象核验","category":"解读"},"shiyi":{"label":"诗义参读","category":"解读"}}；`subtopics`: {"relationship":[{"id":"partner","label":"对象与匹配"},{"id":"reconciliation","label":"复合与修复"},{"id":"marriage","label":"长期关系"}],"career":[{"id":"job-change","label":"工作变动"},{"id":"startup","label":"创业与合作"},{"id":"workplace","label":"职场发展"}],"wealth":[{"id":"income","label":"收入与积累"},{"id":"investment","label":"投资与风险"},{"id":"partnership","label":"合伙求财"}],"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"family":[{"id":"parents","label":"父母长辈"},{"id":"children","label":"子女亲缘"},{"id":"home","label":"家宅与居住"}],"academic":[{"id":"exam","label":"考试与申请"},{"id":"advanced-study","label":"进修与考证"},{"id":"talent","label":"学习优势"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"qushu","label":"数象核验","focus":"按实际起法核三位取数与签号，或五钱阴阳次序与卦号→对读诗句"},{"id":"shiyi","label":"诗义参读","focus":"依签诗或卦诗原文→辨意象与转折→对照已附条件，不混签卦"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `zhuge` | `object` | 是 | - |
| `zhuge.method` | `enum("text" \| "numbers" \| "coins")` | 否 | 起卦方式：text（汉字三字取数，默认）、numbers（三组数字取签）、coins（五枚铜钱起卦，对应三十二课）。 |
| `zhuge.text` | `string` | 否 | method=text 时提供的三个汉字，须收录在当前康熙笔画资料中。 |
| `zhuge.numbers` | `array` | 否 | method=numbers 时提供的三个非负整数（各自取个位合算第 1–384 签）。 |
| `zhuge.pattern` | `string` | 否 | method=coins 时五枚铜钱结果，可用 ●○、阳阴、正反、公字或 10；省略则随机投掷。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "relationship" \| "career" \| "wealth" \| "health" \| "family" \| "academic" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("partner" \| "reconciliation" \| "marriage" \| "job-change" \| "startup" \| "workplace" \| "income" \| "investment" ...共21项)` | 否 | 子主题 ID，需属于所选主题。；全部枚举：`partner` / `reconciliation` / `marriage` / `job-change` / `startup` / `workplace` / `income` / `investment` / `partnership` / `body` / `emotion` / `routine` / `parents` / `children` / `home` / `exam` / `advanced-study` / `talent` / `recent` / `yearly` / `decision` |
| `prompt.scope` | `enum("event" \| "custom")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("qushu" \| "shiyi")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "zhuge",
  "input": {
    "question": "问题",
    "zhuge": {
      "text": "定乾坤"
    }
  }
}
```

#### `runes` · 卢恩符文 / Elder Futhark Runes

- **用途说明**：古弗萨克卢恩符文（Elder Futhark 24符）：支持单符/三符/五符/九符牌阵与手工录入，严格执行 9 枚对称符文不可逆约束与防篡改追问。
- **提示词选项（`prompt`）**：`schools`: `elder-futhark`、`aettir`；说明：古弗萨克卢恩符文（Elder Futhark 24符）：支持单符/三符/五符/九符与手工录入，严格执行 9 枚对称不可逆符文约束与防篡改追问。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"elder-futhark","label":"古弗萨克传统意象派","focus":"按符位、方向和符义解读，仅在启用逆位时区分对称符文的警示与实抽逆位"},{"id":"aettir","label":"三埃特与元素流变派","focus":"核各埃特数量、元素交互和方向，未见过半时不强定主导"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `runes` | `object` | 否 | - |
| `runes.spread` | `enum("single" \| "three" \| "five" \| "nine")` | 否 | 牌阵：single（单符指引）/ three（三符阵，默认）/ five（五符十字）/ nine（九符全局网）。 |
| `runes.threeMode` | `enum("time" \| "situation")` | 否 | 三符阵视角：time（过去-现在-未来，默认）或 situation（现状-阻碍/课题-建议）。 |
| `runes.allowReversed` | `boolean` | 否 | 是否启用正逆位：默认 true（9 枚几何对称符文始终强制为正向，禁止逆位）。 |
| `runes.orientationMode` | `enum("modern-reversal" \| "historical-upright")` | 否 | 正逆位流派口径：modern-reversal 为现代正逆位占法（默认，仅9枚对称符强制正位），historical-upright 为历史古占纯正位口径（全24符禁用逆位）。 |
| `runes.manualRunes` | `array<object>` | 否 | 按牌位顺序提供的已抽取或手工录入的卢恩符文 ID（1~9枚）与可选正逆位；不可逆符文禁止设为 reversed: true。 |
| `runes.manualRunes[].id` | `string` | 是 | - |
| `runes.manualRunes[].reversed` | `boolean` | 否 | - |
| `runes.selectionMode` | `enum("random" \| "interactive" \| "manual")` | 否 | 选符方式：随机一键抽取、界面逐张抽取或手工录入。随机模式可提供已抽符文以沿用本次结果。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("elder-futhark" \| "aettir")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "runes",
  "input": {
    "question": "问题",
    "runes": {
      "spread": "three",
      "threeMode": "time",
      "manualRunes": [
        {
          "id": "fehu",
          "reversed": false
        },
        {
          "id": "ansuz",
          "reversed": false
        },
        {
          "id": "sowilo",
          "reversed": false
        }
      ]
    }
  }
}
```

#### `ziwei-cards` · 紫微牌 / Zi Wei Star Cards (28-Card Oracle)

- **用途说明**：紫微牌（28张：14主星+14辅煞）：支持单/三/五/关系/抉择牌阵、占时日干四化联动、16 类经典组合与牌阵五行生克。
- **提示词选项（`prompt`）**：`schools`: `xingqing`、`sihua-geju`；说明：紫微牌（28张：14主星+14辅煞）：支持单/三/五/关系/抉择牌阵、占时日干四化联动与经典组合制衡检验。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"xingqing","label":"星情主辅制化派","focus":"按主星、吉辅与煞曜实际落位，核相生、相克和比和关系"},{"id":"sihua-geju","label":"四化引动与格局派","focus":"先核四化开关；如启用按本盘明示天干与来源取用，关闭则仅核已成组合"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | 占卜参考时刻（须带 UTC 偏移）；用于换算占时日干并映射四化。 |
| `ziweiCards` | `object` | 否 | - |
| `ziweiCards.spread` | `enum("single" \| "three" \| "five" \| "relationship" \| "decision")` | 否 | 牌阵：single（单星直断）/ three（三张牌阵，默认）/ five（五星五维）/ relationship（双人合参五张）/ decision（抉择两难五张）。 |
| `ziweiCards.threeMode` | `enum("time" \| "situation")` | 否 | 三张牌视角：time（起因-现状-趋势，默认）或 situation（处境-阻力-建议）。 |
| `ziweiCards.deckScope` | `enum("full" \| "major")` | 否 | 牌组范围：默认 full（28张：14主星+14辅煞）；major 为仅用14主星。 |
| `ziweiCards.enableSihua` | `boolean` | 否 | 是否依占时日干或指定天干映射《紫微斗数》四化（禄权科忌），默认 true。 |
| `ziweiCards.siHuaStem` | `enum("甲" \| "乙" \| "丙" \| "丁" \| "戊" \| "己" \| "庚" \| "辛" ...共10项)` | 否 | 可选手动指定引动四化的天干；省略时按占时日干计算。；全部枚举：`甲` / `乙` / `丙` / `丁` / `戊` / `己` / `庚` / `辛` / `壬` / `癸` |
| `ziweiCards.manualCardIds` | `array<string>` | 否 | 按牌位顺序提供的紫微牌 ID，不可重复且须属于当前牌组。 |
| `ziweiCards.selectionMode` | `enum("random" \| "interactive" \| "manual")` | 否 | 选牌方式：随机一键抽取、界面逐张选取或手工录入。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("xingqing" \| "sihua-geju")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "ziwei-cards",
  "input": {
    "question": "问题",
    "ziweiCards": {
      "spread": "three",
      "threeMode": "time",
      "manualCardIds": [
        "ziwei",
        "tianfu",
        "tianma"
      ]
    }
  }
}
```

#### `yapai` · 牙牌神数 / Ya Pai Shen Shu (32 Traditional Domino Tiles)

- **用途说明**：牙牌神数（传统32张文武骨牌）：支持古法三轮整排计开、九张三副简式、单副直断与双牌合参，保存成副依据与 SHA-256 快照。
- **提示词选项（`prompt`）**：`schools`: `fushu`、`xiangyi`；说明：牙牌神数采用 32 张文武骨牌，支持三副定局、单副、双牌及古法三轮整排计开（classical-full）。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"fushu","label":"副数吉凶派","focus":"按牌阵核成副、双牌关系或各轮开数，三轮独立，不跨轮拼副"},{"id":"xiangyi","label":"象意点阵文武派","focus":"按各副或各轮逐一清点文武、红黑及点式，不以总点数替代副型"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `yapai` | `object` | 否 | - |
| `yapai.spread` | `enum("classic-three" \| "single-set" \| "pair" \| "classical-full")` | 否 | 牌阵：classic-three（九张三副简式，默认）/ single-set（单副3张）/ pair（双牌2张）/ classical-full（古法整排计开，32张连排三轮）。 |
| `yapai.manualTileIds` | `array<integer (>=1, <=32)>` | 否 | 按顺序提供牙牌 ID（1–32）。整排按三轮依次录入，每轮恰好用齐32张。 |
| `yapai.selectionMode` | `enum("random" \| "interactive" \| "manual")` | 否 | 选牌方式：随机一键抽取、界面逐张选取或手工录入。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("fushu" \| "xiangyi")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "yapai",
  "input": {
    "question": "问题",
    "yapai": {
      "spread": "single-set",
      "manualTileIds": [
        1,
        11,
        23
      ]
    }
  }
}
```

#### `horary` · 卜卦占星 / Classical Horary Astrology

- **用途说明**：古典卜卦占星（William Lilly 体系）：以 Regiomontanus 宫位与古典七星计算审盘警示、合根性、月亮空亡、尊贵接纳、入出相与光线传递/收集。
- **提示词选项（`prompt`）**：`schools`: `lilly`、`modern-horary`；`houseSystems`: `regiomontanus`、`alcabitius`、`whole_sign`；说明：古典卜卦占星（William Lilly 体系）：以 Regiomontanus 宫位与古典七星计算审盘警示、合根性、月亮空亡、尊贵接纳、入出相与光线传递/收集。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"lilly","label":"William Lilly 古典卜卦派","focus":"从审盘和合根性入手，再核主客星、接纳、成相及光线传递"},{"id":"modern-horary","label":"现代实务卜卦派","focus":"追踪月亮离相入相及现实阻碍，分辨成相与能否落实"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `divinationTime` | `string (date-time)` | 否 | 起卦时刻（须带 UTC 偏移）；省略时使用本次 currentTime。 |
| `horary` | `object` | 否 | - |
| `horary.latitude` | `number (>=-90, <=90)` | 否 | 起卦地点纬度，默认北京 39.9042。 |
| `horary.longitude` | `number (>=-180, <=180)` | 否 | 起卦地点经度（东正西负），默认北京 116.4074。 |
| `horary.timezone` | `number (>=-12, <=14)` | 否 | 起卦地点固定 UTC 偏移小时。 |
| `horary.timeZoneId` | `string` | 否 | 起卦地点 IANA 时区，用于确定日出所属的民用星期。 |
| `horary.quesitedHouse` | `integer (>=1, <=12)` | 否 | 事体对应本义或转宫宫位（1~12宫），默认第7宫（合作/伴侣/对手）。 |
| `horary.houseSystem` | `enum("regiomontanus" \| "alcabitius" \| "whole_sign")` | 否 | 宫位制：默认 regiomontanus（雷格蒙塔努斯古典卜卦标准制）。 |
| `horary.termsMode` | `enum("egyptian" \| "ptolemaic")` | 否 | 界主星（Terms）流派：egyptian 为希腊化埃及界（默认），ptolemaic 为托勒密界（William Lilly 体系常用）。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("lilly" \| "modern-horary")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "horary",
  "input": {
    "question": "问题",
    "divinationTime": "2026-06-15T04:00:00Z",
    "horary": {
      "latitude": 39.9042,
      "longitude": 116.4074,
      "quesitedHouse": 7,
      "houseSystem": "regiomontanus"
    }
  }
}
```

#### `number-energy` · 数字能量 / Number Energy (Eight Stars Numerology)

- **用途说明**：数字能量：后天卦数、八宅变卦、夹数和八十数理，作为传统民俗取象。
- **提示词选项（`prompt`）**：`topicIds`: `general`；`subtopics`: {"general":[{"id":"number-energy","label":"号码能量"}]}；`scopeIds`: `custom`；`defaultScope`: `custom`；`purposes`: `phone`、`plate`、`general`；说明：号码由用户提供；八星与数理为民俗取象，不证明现实效果。；`schools`: `bagua-pairs`、`numerology-80`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"bagua-pairs","label":"八星卦变法","focus":"依有效卦数配对，核各组变爻、夹数和尾组，不能把零五另作卦数"},{"id":"numerology-80","label":"八十数理法","focus":"按用途核主数、数值和及八十循环余数，分开说明二者异同"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `value` | `string` | 是 | 号码或数字字母串；去掉空白与连字符后须为 1 至 64 位，并保留原始标记。 |
| `purpose` | `enum("phone" \| "plate" \| "general")` | 否 | 手机号、车牌或一般编号；默认一般编号。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `const "general"` | 否 | - |
| `prompt.subtopicId` | `const "number-energy"` | 否 | - |
| `prompt.scope` | `const "custom"` | 否 | - |
| `prompt.schools` | `array<enum("bagua-pairs" \| "numerology-80")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "number-energy",
  "input": {
    "value": "粤B12345",
    "purpose": "plate",
    "question": "问题"
  }
}
```

### 分类：风水择日 / Feng Shui & Date Selection

#### `bazhai` · 八宅 / Ba Zhai (Eight Mansions Feng Shui)

- **用途说明**：八宅预览：命卦、大游年、坐山和测量误差候选；不包含玄空与形峦。
- **提示词选项（`prompt`）**：`schools`: `bazhaimingjing`、`yangzhaisanyao`；说明：八宅明镜：支持命卦或出生资料、坐山或角度测量，不含玄空飞星与实地形峦。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"bazhaimingjing","label":"八宅明镜","focus":"分列命卦宅卦与大游年翻卦链，核东西四组和同宫宜忌。年界或坐向不明时逐候选说明"},{"id":"yangzhaisanyao","label":"阳宅三要","focus":"由门看主、灶的卦位与生克，灶座和灶向分别取证。缺位时不以理论吉方冒充现状"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person` | `object(kind/mode="gua") \| object(kind/mode="birth")` | 是 | - |
| `person[gua].kind` | `const "gua"` | 是 | - |
| `person[gua].mingGua` | `enum("坎" \| "艮" \| "震" \| "巽" \| "离" \| "坤" \| "兑" \| "乾")` | 是 | - |
| `person[birth].kind` | `const "birth"` | 是 | - |
| `person[birth].yearBoundary` | `enum("lichun" \| "lunar-new-year")` | 否 | 八宅命卦年界。默认按立春瞬时，可对照农历新年（北京时间正月初一零点）。不改变八字年柱、玄空宅运及流年。 |
| `person[birth].year` | `integer (>=1900, <=2100)` | 是 | - |
| `person[birth].gender` | `enum("male" \| "female")` | 是 | - |
| `person[birth].month` | `integer (>=1, <=12)` | 否 | - |
| `person[birth].day` | `integer (>=1, <=31)` | 否 | - |
| `person[birth].clock` | `object \| object(kind/mode="shichen")` | 否 | - |
| `person[birth].clock[分支].hour` | `integer (>=0, <=23)` | 是 | - |
| `person[birth].clock[分支].minute` | `integer (>=0, <=59)` | 是 | - |
| `person[birth].clock[分支].second` | `integer (>=0, <=59)` | 是 | - |
| `person[birth].clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person[birth].clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person[birth].applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person[birth].timezone` | `number (>=-12, <=14)` | 否 | - |
| `person[birth].timeZoneId` | `string` | 否 | - |
| `house` | `object(kind/mode="mountain") \| object(kind/mode="measurement")` | 否 | - |
| `house[mountain].kind` | `const "mountain"` | 是 | - |
| `house[mountain].sitMountain` | `string` | 是 | - |
| `house[measurement].kind` | `const "measurement"` | 是 | - |
| `house[measurement].reading` | `enum("sit" \| "door-to-interior")` | 是 | - |
| `house[measurement].degree` | `number (>=0, <=360)` | 是 | - |
| `house[measurement].northReference` | `enum("unspecified" \| "true" \| "magnetic")` | 否 | - |
| `house[measurement].magneticDeclinationDegrees` | `number (>=-30, <=30)` | 否 | - |
| `house[measurement].uncertaintyDegrees` | `number (>=0, <=45)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("bazhaimingjing" \| "yangzhaisanyao")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "bazhai",
  "input": {
    "question": "问题",
    "person": {
      "kind": "gua",
      "mingGua": "坎"
    },
    "house": {
      "kind": "measurement",
      "reading": "sit",
      "degree": 22.5,
      "northReference": "true",
      "uncertaintyDegrees": 1
    }
  }
}
```

#### `xuankong` · 玄空飞星 / Xuan Kong Flying Stars Feng Shui

- **用途说明**：玄空飞星预览：下卦或已核定兼向替卦，支持坐向候选和流年流月；不含形峦或完整住宅合参。
- **提示词选项（`prompt`）**：`modes`: `下卦`、`替卦`；`schools`: `shenshi`、`wuchang`；说明：玄空飞星：交运与山向边界保留候选；替卦须确认兼向，城门仅列盘面，不含实地形峦。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"shenshi","label":"沈氏玄空","focus":"从宅运和坐向看山向星到位与组合，再核流盘和形峦前提。临界候选分别陈列"},{"id":"wuchang","label":"无常派","focus":"复核下卦、替卦选用及城门候选的顺逆条件。未确认兼向时不擅自切换挨星盘"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `construction` | `object` | 是 | 建造或起运公历年份；提供月日时以北京时间当地日核对立春。 |
| `construction.year` | `integer (>=1864, <=2100)` | 是 | - |
| `construction.month` | `integer (>=1, <=12)` | 否 | - |
| `construction.day` | `integer (>=1, <=31)` | 否 | - |
| `orientation` | `object(kind/mode="mountain") \| object(kind/mode="degree")` | 是 | - |
| `orientation[mountain].kind` | `const "mountain"` | 是 | - |
| `orientation[mountain].sitMountain` | `string` | 是 | - |
| `orientation[degree].kind` | `const "degree"` | 是 | - |
| `orientation[degree].reading` | `enum("sit" \| "facing")` | 是 | - |
| `orientation[degree].degree` | `number (>=0, <=360)` | 是 | - |
| `orientation[degree].northReference` | `enum("unspecified" \| "true" \| "magnetic")` | 否 | - |
| `orientation[degree].magneticDeclinationDegrees` | `number (>=-30, <=30)` | 否 | - |
| `orientation[degree].uncertaintyDegrees` | `number (>=0, <=45)` | 否 | - |
| `mode` | `enum("下卦" \| "替卦")` | 否 | - |
| `hourDunMode` | `enum("solstice" \| "nearest-jiazi")` | 否 | 流时换遁默认按冬至、夏至节气日，也可按最近甲子日。 |
| `confirmJianXiang` | `boolean` | 否 | 替卦需显式确认已核定兼向；角度输入还须确保整个误差范围处于外侧三度。 |
| `flow` | `object(kind/mode="year") \| object(kind/mode="date")` | 否 | - |
| `flow[year].kind` | `const "year"` | 是 | - |
| `flow[year].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow[date].kind` | `const "date"` | 是 | - |
| `flow[date].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow[date].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[date].day` | `integer (>=1, <=31)` | 是 | - |
| `flow[date].hour` | `integer (>=0, <=23)` | 否 | 北京时间。提供时排流时紫白，分秒省略按零；未给时以正午定年月，不排流时。 |
| `flow[date].minute` | `integer (>=0, <=59)` | 否 | - |
| `flow[date].second` | `integer (>=0, <=59)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("shenshi" \| "wuchang")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "xuankong",
  "input": {
    "question": "问题",
    "construction": {
      "year": 2008
    },
    "orientation": {
      "kind": "mountain",
      "sitMountain": "子"
    },
    "flow": {
      "kind": "date",
      "year": 2026,
      "month": 6,
      "day": 15
    }
  }
}
```

#### `residential` · 阳宅风水 / Residential Feng Shui (Ba Zhai + Flying Stars)

- **用途说明**：住宅风水预览：组合八宅与玄空，建造年未知时不排玄空；不计算综合吉凶总分。
- **提示词选项（`prompt`）**：`modes`: `下卦`、`替卦`；`schools`: `bazhaimingjing`、`shenshi`、`hecan`；说明：住宅风水：八宅和玄空分层；未提供建造年不排玄空，不生成综合总分。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"bazhaimingjing","label":"八宅明镜","focus":"分别核命卦、宅卦及八方游年，区分公共区域和个人卧房。缺居住人资料不作命宅配合"},{"id":"shenshi","label":"沈氏玄空","focus":"以已排宅运、山向飞星和所问流层查旺衰及制约。缺建造或坐向资料时保留空缺"},{"id":"hecan","label":"八宅玄空合参","focus":"按同方位并列两盘支持、冲突和缺失项，分用途解释仲裁。没有第二套盘时不能声称互证"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `person` | `object(kind/mode="gua") \| object(kind/mode="birth")` | 否 | - |
| `person[gua].kind` | `const "gua"` | 是 | - |
| `person[gua].mingGua` | `enum("坎" \| "艮" \| "震" \| "巽" \| "离" \| "坤" \| "兑" \| "乾")` | 是 | - |
| `person[birth].kind` | `const "birth"` | 是 | - |
| `person[birth].yearBoundary` | `enum("lichun" \| "lunar-new-year")` | 否 | 八宅命卦年界。默认按立春瞬时，可对照农历新年（北京时间正月初一零点）。不改变八字年柱、玄空宅运及流年。 |
| `person[birth].year` | `integer (>=1900, <=2100)` | 是 | - |
| `person[birth].gender` | `enum("male" \| "female")` | 是 | - |
| `person[birth].month` | `integer (>=1, <=12)` | 否 | - |
| `person[birth].day` | `integer (>=1, <=31)` | 否 | - |
| `person[birth].clock` | `object \| object(kind/mode="shichen")` | 否 | - |
| `person[birth].clock[分支].hour` | `integer (>=0, <=23)` | 是 | - |
| `person[birth].clock[分支].minute` | `integer (>=0, <=59)` | 是 | - |
| `person[birth].clock[分支].second` | `integer (>=0, <=59)` | 是 | - |
| `person[birth].clock[shichen].kind` | `const "shichen"` | 是 | - |
| `person[birth].clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `person[birth].applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `person[birth].timezone` | `number (>=-12, <=14)` | 否 | - |
| `person[birth].timeZoneId` | `string` | 否 | - |
| `orientation` | `object(kind/mode="mountain") \| object(kind/mode="degree")` | 否 | - |
| `orientation[mountain].kind` | `const "mountain"` | 是 | - |
| `orientation[mountain].sitMountain` | `string` | 是 | - |
| `orientation[degree].kind` | `const "degree"` | 是 | - |
| `orientation[degree].reading` | `enum("sit" \| "facing" \| "door-to-interior")` | 是 | - |
| `orientation[degree].degree` | `number (>=0, <=360)` | 是 | - |
| `orientation[degree].northReference` | `enum("unspecified" \| "true" \| "magnetic")` | 否 | - |
| `orientation[degree].magneticDeclinationDegrees` | `number (>=-30, <=30)` | 否 | - |
| `orientation[degree].uncertaintyDegrees` | `number (>=0, <=45)` | 否 | - |
| `construction` | `object` | 否 | 建造或起运公历年份；提供月日时以北京时间当地日核对立春。 |
| `construction.year` | `integer (>=1864, <=2100)` | 是 | - |
| `construction.month` | `integer (>=1, <=12)` | 否 | - |
| `construction.day` | `integer (>=1, <=31)` | 否 | - |
| `mode` | `enum("下卦" \| "替卦")` | 否 | - |
| `hourDunMode` | `enum("solstice" \| "nearest-jiazi")` | 否 | 流时换遁默认按冬至、夏至节气日，也可按最近甲子日。 |
| `confirmJianXiang` | `boolean` | 否 | 替卦需显式确认已核定兼向；角度输入还须确保整个误差范围处于外侧三度。 |
| `flow` | `object(kind/mode="year") \| object(kind/mode="date")` | 否 | - |
| `flow[year].kind` | `const "year"` | 是 | - |
| `flow[year].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow[date].kind` | `const "date"` | 是 | - |
| `flow[date].year` | `integer (>=1900, <=2100)` | 是 | - |
| `flow[date].month` | `integer (>=1, <=12)` | 是 | - |
| `flow[date].day` | `integer (>=1, <=31)` | 是 | - |
| `flow[date].hour` | `integer (>=0, <=23)` | 否 | 北京时间。提供时排流时紫白，分秒省略按零；未给时以正午定年月，不排流时。 |
| `flow[date].minute` | `integer (>=0, <=59)` | 否 | - |
| `flow[date].second` | `integer (>=0, <=59)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("bazhaimingjing" \| "shenshi" \| "hecan")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "residential",
  "input": {
    "question": "问题",
    "person": {
      "kind": "gua",
      "mingGua": "坎"
    },
    "orientation": {
      "kind": "degree",
      "reading": "door-to-interior",
      "degree": 0,
      "northReference": "true"
    },
    "construction": {
      "year": 2008
    }
  }
}
```

#### `almanac` · 黄历择日 / Chinese Almanac Date Selection (Ze Ri)

- **用途说明**：黄历择日：综合宜忌、神煞、建除黄黑道、时段偏好、参与人关系及优选/次选/慎用分级；可按 page 分页，依据 nextOffset 获取全部日期。
- **提示词选项（`prompt`）**：`topics`: `move`、`marriage`、`opening`、`contract`、`travel`、`medical`、`study`、`burial`、`renovation`、`custom`；`detailModes`: `compact`、`full`；`schools`: `xiejibianfang`、`tongshu`；说明：黄历择日：综合宜忌、建除黄黑道、神煞（含四离四绝、十恶大败、杨公忌、三娘煞等）、二十八宿、九星、参与人冲克及优选/次选/慎用分级；支持 page 分页及正午月相背景，超过 7 天提示词默认简版。；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"xiejibianfang","label":"协纪辨方","focus":"先核用事、建除、值神及主要神煞，单列民俗忌日的影响。保留原始宜忌和参与人冲突"},{"id":"tongshu","label":"通书","focus":"逐日核通书宜忌与民俗忌日，再叠参与人冲合及可用时段，另核地方调休和营业限制"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `topic` | `enum("move" \| "marriage" \| "opening" \| "contract" \| "travel" \| "medical" \| "study" \| "burial" ...共10项)` | 是 | 全部枚举：`move` / `marriage` / `opening` / `contract` / `travel` / `medical` / `study` / `burial` / `renovation` / `custom` |
| `customKeyword` | `string` | 否 | 自定义事项在黄历宜忌中的匹配词；仅 topic 为 custom 时提供。 |
| `startDate` | `string (date)` | 是 | - |
| `endDate` | `string (date)` | 是 | - |
| `page` | `object` | 否 | 按日期分页；offset 从 0 开始，limit 默认 7。省略 page 返回完整范围。 |
| `page.offset` | `integer (>=0, <=179)` | 否 | - |
| `page.limit` | `integer (>=1, <=180)` | 否 | - |
| `participants` | `array<object>` | 否 | 参与人的出生资料，年支与日支用于候选日及时辰冲突核对。 |
| `participants[].name` | `string` | 是 | - |
| `participants[].birth` | `object` | 是 | - |
| `participants[].birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `participants[].birth.month` | `integer (>=1, <=12)` | 是 | - |
| `participants[].birth.day` | `integer (>=1, <=31)` | 是 | - |
| `participants[].birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `participants[].birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `participants[].birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `participants[].birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `participants[].birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `participants[].birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `participants[].birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `participants[].birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `participants[].birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `participants[].birth.leapMonth` | `boolean` | 否 | - |
| `participants[].birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `participants[].birth.timeZoneId` | `string` | 否 | - |
| `participants[].birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `participants[].birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `participants[].birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `participants[].gender` | `enum("male" \| "female")` | 否 | - |
| `includeBaziMatch` | `boolean` | 否 | 按需结合参与人精确出生八字喜用五行与避忌五行，匹配候选日与时辰干支五行并参与排序。 |
| `screeningMode` | `enum("standard" \| "strict")` | 否 | 严格初筛将事项未列宜、交节及主要大煞列为明确限制。 |
| `includeMoonPhase` | `boolean` | 否 | 按需计算每日北京时间正午的月相背景；不参与择日初筛。 |
| `weekendPreference` | `enum("any" \| "prefer" \| "avoid")` | 否 | - |
| `timePreferences` | `array<enum("work-hours" \| "morning" \| "afternoon")>` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.dates` | `array<string (date)>` | 否 | 仅将选定日期写入提示词；分页时必须属于当前页，不改变计算结果。 |
| `prompt.detailMode` | `enum("compact" \| "full")` | 否 | compact 汇总各时辰初筛，full 展开全部依据；默认超过 7 天使用 compact。 |
| `prompt.schools` | `array<enum("xiejibianfang" \| "tongshu")>` | 否 | - |
| `prompt.includeClassics` | `boolean` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "almanac",
  "input": {
    "question": "问题",
    "topic": "move",
    "startDate": "2026-06-15",
    "endDate": "2026-06-17"
  }
}
```

#### `calendar` · 历法与天文 / Chinese Almanac & Astronomical Calendar

- **用途说明**：历法与天文资料：公农历互查、节气、月相、时间尺度、真太阳时和太阳光照。
- **提示词选项（`prompt`）**：`kinds`: `lunar-conversion`、`solar-term`、`moon-phase`、`time-scales`、`true-solar`、`solar-illumination`；说明：可查公农历、节气、月相、时间尺度、真太阳时与太阳光照。公农历按东八区民用日对照，时间尺度标明资料来源和预报范围。

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 否 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `calendar` | `object(kind/mode="lunar-conversion") \| object(kind/mode="solar-term") \| object(kind/mode="moon-phase") \| object(kind/mode="time-scales") \| object(kind/mode="true-solar") \| object(kind/mode="solar-illumination")` | 是 | - |
| `calendar[lunar-conversion].kind` | `const "lunar-conversion"` | 是 | - |
| `calendar[lunar-conversion].from` | `enum("solar" \| "lunar")` | 是 | - |
| `calendar[lunar-conversion].year` | `integer (>=1900, <=2100)` | 是 | - |
| `calendar[lunar-conversion].month` | `integer (>=1, <=12)` | 是 | - |
| `calendar[lunar-conversion].day` | `integer (>=1, <=31)` | 是 | - |
| `calendar[lunar-conversion].leapMonth` | `boolean` | 否 | - |
| `calendar[solar-term].kind` | `const "solar-term"` | 是 | - |
| `calendar[solar-term].year` | `integer (>=1900, <=2200)` | 是 | - |
| `calendar[solar-term].index` | `integer (>=0, <=23)` | 否 | 单个节气索引；0 是序列起点冬至，通常位于上一公历年。省略时返回公历年份的 24 个节气。 |
| `calendar[moon-phase].kind` | `const "moon-phase"` | 是 | - |
| `calendar[moon-phase].at` | `string (date-time)` | 是 | - |
| `calendar[time-scales].kind` | `const "time-scales"` | 是 | - |
| `calendar[time-scales].time` | `unknown` | 是 | - |
| `calendar[time-scales].time.year` | `integer (>=1900, <=2200)` | 是 | - |
| `calendar[time-scales].time.month` | `integer (>=1, <=12)` | 是 | - |
| `calendar[time-scales].time.day` | `integer (>=1, <=31)` | 是 | - |
| `calendar[time-scales].time.hour` | `integer (>=0, <=23)` | 是 | - |
| `calendar[time-scales].time.minute` | `integer (>=0, <=59)` | 是 | - |
| `calendar[time-scales].time.second` | `integer (>=0, <=59)` | 否 | - |
| `calendar[time-scales].time.timezone` | `number (>=-12, <=14)` | 否 | - |
| `calendar[time-scales].time.timeZoneId` | `string` | 否 | - |
| `calendar[true-solar].kind` | `const "true-solar"` | 是 | - |
| `calendar[true-solar].birth` | `object` | 是 | - |
| `calendar[true-solar].birth.year` | `integer (>=1900, <=2200)` | 是 | - |
| `calendar[true-solar].birth.month` | `integer (>=1, <=12)` | 是 | - |
| `calendar[true-solar].birth.day` | `integer (>=1, <=31)` | 是 | - |
| `calendar[true-solar].birth.hour` | `integer (>=0, <=23)` | 是 | - |
| `calendar[true-solar].birth.minute` | `integer (>=0, <=59)` | 是 | - |
| `calendar[true-solar].birth.second` | `integer (>=0, <=59)` | 否 | - |
| `calendar[true-solar].birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `calendar[true-solar].birth.timeZoneId` | `string` | 否 | - |
| `calendar[true-solar].birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `calendar[true-solar].birth.leapMonth` | `boolean` | 否 | - |
| `calendar[true-solar].longitude` | `number (>=-180, <=180)` | 是 | - |
| `calendar[solar-illumination].kind` | `const "solar-illumination"` | 是 | - |
| `calendar[solar-illumination].time` | `unknown` | 是 | - |
| `calendar[solar-illumination].time.year` | `integer (>=1900, <=2200)` | 是 | - |
| `calendar[solar-illumination].time.month` | `integer (>=1, <=12)` | 是 | - |
| `calendar[solar-illumination].time.day` | `integer (>=1, <=31)` | 是 | - |
| `calendar[solar-illumination].time.hour` | `integer (>=0, <=23)` | 是 | - |
| `calendar[solar-illumination].time.minute` | `integer (>=0, <=59)` | 是 | - |
| `calendar[solar-illumination].time.second` | `integer (>=0, <=59)` | 否 | - |
| `calendar[solar-illumination].time.timezone` | `number (>=-12, <=14)` | 否 | - |
| `calendar[solar-illumination].time.timeZoneId` | `string` | 否 | - |
| `calendar[solar-illumination].latitude` | `number (>=-90, <=90)` | 是 | - |
| `calendar[solar-illumination].longitude` | `number (>=-180, <=180)` | 是 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "calendar",
  "input": {
    "question": "问题",
    "calendar": {
      "kind": "solar-term",
      "year": 2024,
      "index": 3
    }
  }
}
```

历法查询支持 `lunar-conversion`、`solar-term`、`moon-phase`、`time-scales`、`true-solar`、`solar-illumination`。公农历互查按东八区民用日对照两份历表，范围以公历 1901 至 2100 年为准。

```json
[
  {
    "kind": "solar-term",
    "year": 2024,
    "index": 3
  },
  {
    "kind": "moon-phase",
    "at": "2024-04-08T18:21:00Z"
  },
  {
    "kind": "time-scales",
    "time": {
      "year": 2000,
      "month": 1,
      "day": 1,
      "hour": 12,
      "minute": 0,
      "timezone": 0
    }
  },
  {
    "kind": "true-solar",
    "birth": {
      "year": 2024,
      "month": 2,
      "day": 10,
      "hour": 8,
      "minute": 0,
      "timezone": 8
    },
    "longitude": 116.4
  },
  {
    "kind": "solar-illumination",
    "time": {
      "year": 2024,
      "month": 6,
      "day": 21,
      "hour": 12,
      "minute": 0,
      "timezone": 0
    },
    "latitude": 40,
    "longitude": 0
  },
  {
    "kind": "lunar-conversion",
    "from": "solar",
    "year": 2057,
    "month": 9,
    "day": 28
  },
  {
    "kind": "lunar-conversion",
    "from": "lunar",
    "year": 2033,
    "month": 11,
    "day": 1,
    "leapMonth": true
  }
]
```

### 分类：姓名典籍 / Chinese Naming & Classics

#### `chinese-name` · 姓名分析 / Chinese Name Analysis

- **用途说明**：姓名字形、五格三才和数理分析；可结合用户指定五行或出生资料。
- **提示词选项（`prompt`）**：`topicIds`: `general`；`subtopics`: {"general":[{"id":"name-analysis","label":"姓名解析"}]}；`scopeIds`: `natal`、`event`、`custom`；`defaultScope`: `natal`；说明：单姓或复姓、一字或二字名；可指定五行或提供出生资料。出生模型是条件取向，并非最终喜用。；`schools`: `wuge`、`sancai`、`yinxingyi`、`mingli`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"wuge","label":"五格数理","focus":"按姓与名的康熙笔画验算五格，区分实画、虚加一画和数理映射，不以单格决定全名"},{"id":"sancai","label":"三才配置","focus":"由天、人、地三格尾数核五行，分天人、人地两段对照生克，不把三才当作出生五行"},{"id":"yinxingyi","label":"音形义","focus":"按姓与名连读核声调、多音歧义和谐音，再查字形、部首与字义。方言读音待本人确认"},{"id":"mingli","label":"八字喜用","focus":"区分出生盘稳定取用、时段条件与用户指定五行，逐字核匹配。无出生资料时不可推定喜忌"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `fullName` | `string` | 是 | - |
| `surnameLength` | `const 1 \| const 2` | 否 | - |
| `preferredElements` | `array<enum("金" \| "木" \| "水" \| "火" \| "土")>` | 否 | - |
| `birth` | `object` | 否 | 可选出生资料；缺失时辰须明确标为 unknown，结果保留条件候选。 |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | - |
| `birthRange.start` | `string (date-time)` | 是 | 范围起点，含；需带 UTC 偏移，精度为整秒。 |
| `birthRange.end` | `string (date-time)` | 是 | 范围终点，不含；需带 UTC 偏移，最长两小时。 |
| `birthRange.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birthRange.timeZoneId` | `string` | 否 | - |
| `birthRange.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birthRange.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange.rules` | `object` | 否 | 从四柱反推传入的换年、交节、换日和晚子时起时干口径。 |
| `birthRange.rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `birthRange.rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `birthRange.rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `birthRange.rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `birthRange.pillars` | `object` | 否 | 可选四柱反推来源，仅用于标准北京时间；整个范围须与来源一致。 |
| `birthRange.pillars.year` | `string` | 是 | - |
| `birthRange.pillars.month` | `string` | 是 | - |
| `birthRange.pillars.day` | `string` | 是 | - |
| `birthRange.pillars.hour` | `string` | 是 | - |
| `baziRules` | `object` | 否 | - |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("wuge" \| "sancai" \| "yinxingyi" \| "mingli")>` | 否 | - |
| `prompt.topicId` | `const "general"` | 否 | - |
| `prompt.subtopicId` | `const "name-analysis"` | 否 | - |
| `prompt.scope` | `enum("natal" \| "event" \| "custom")` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "chinese-name",
  "input": {
    "fullName": "欧阳知远",
    "surnameLength": 2,
    "question": "问题"
  }
}
```

#### `chinese-naming` · 中文起名 / Chinese Baby Naming

- **用途说明**：依姓氏、偏好、忌用字和辈分字生成候选，并计算五格与三才。
- **提示词选项（`prompt`）**：`topicIds`: `general`；`subtopics`: {"general":[{"id":"naming","label":"起名方案"}]}；`scopeIds`: `natal`、`event`、`custom`；`defaultScope`: `natal`；`genders`: `male`、`female`、`general`；说明：支持一字或二字名、偏好字、忌用字、辈分字位置及可选出生资料。；`schools`: `wuge`、`sancai`、`yinxingyi`、`mingli`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"wuge","label":"五格数理","focus":"按姓与名的康熙笔画验算五格，区分实画、虚加一画和数理映射，不以单格决定全名"},{"id":"sancai","label":"三才配置","focus":"由天、人、地三格尾数核五行，分天人、人地两段对照生克，不把三才当作出生五行"},{"id":"yinxingyi","label":"音形义","focus":"按姓与名连读核声调、多音歧义和谐音，再查字形、部首与字义。方言读音待本人确认"},{"id":"mingli","label":"八字喜用","focus":"区分出生盘稳定取用、时段条件与用户指定五行，逐字核匹配。无出生资料时不可推定喜忌"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `surname` | `string` | 是 | - |
| `gender` | `enum("male" \| "female" \| "general")` | 否 | - |
| `givenNameLength` | `const 1 \| const 2` | 否 | - |
| `preferredElements` | `array<enum("金" \| "木" \| "水" \| "火" \| "土")>` | 否 | - |
| `preferredCharacters` | `string` | 否 | - |
| `forbiddenCharacters` | `string` | 否 | - |
| `generationCharacter` | `string` | 否 | - |
| `generationPosition` | `enum("first" \| "second")` | 否 | - |
| `limit` | `integer (>=1, <=50)` | 否 | - |
| `birth` | `object` | 否 | 可选出生资料；缺失时辰须明确标为 unknown，结果保留条件候选。 |
| `birth.year` | `integer (>=1900, <=2100)` | 是 | - |
| `birth.month` | `integer (>=1, <=12)` | 是 | - |
| `birth.day` | `integer (>=1, <=31)` | 是 | - |
| `birth.clock` | `object(kind/mode="exact") \| object(kind/mode="shichen") \| object(kind/mode="unknown")` | 是 | - |
| `birth.clock[exact].kind` | `const "exact"` | 是 | - |
| `birth.clock[exact].hour` | `integer (>=0, <=23)` | 是 | - |
| `birth.clock[exact].minute` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[exact].second` | `integer (>=0, <=59)` | 是 | - |
| `birth.clock[shichen].kind` | `const "shichen"` | 是 | - |
| `birth.clock[shichen].index` | `integer (>=0, <=12)` | 是 | - |
| `birth.clock[unknown].kind` | `const "unknown"` | 是 | - |
| `birth.calendar` | `enum("solar" \| "lunar")` | 否 | - |
| `birth.leapMonth` | `boolean` | 否 | - |
| `birth.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birth.timeZoneId` | `string` | 否 | - |
| `birth.applyChinaDst` | `boolean` | 否 | 是否对 1986–1991 年中国历史夏令时期间的东八区钟表时间减 1 小时校正；与 timeZoneId 互斥。 |
| `birth.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birth.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange` | `object` | 否 | - |
| `birthRange.start` | `string (date-time)` | 是 | 范围起点，含；需带 UTC 偏移，精度为整秒。 |
| `birthRange.end` | `string (date-time)` | 是 | 范围终点，不含；需带 UTC 偏移，最长两小时。 |
| `birthRange.timezone` | `number (>=-12, <=14)` | 否 | - |
| `birthRange.timeZoneId` | `string` | 否 | - |
| `birthRange.timeStandard` | `enum("civil" \| "true-solar")` | 否 | - |
| `birthRange.longitude` | `number (>=-180, <=180)` | 否 | - |
| `birthRange.rules` | `object` | 否 | 从四柱反推传入的换年、交节、换日和晚子时起时干口径。 |
| `birthRange.rules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `birthRange.rules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `birthRange.rules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `birthRange.rules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `birthRange.pillars` | `object` | 否 | 可选四柱反推来源，仅用于标准北京时间；整个范围须与来源一致。 |
| `birthRange.pillars.year` | `string` | 是 | - |
| `birthRange.pillars.month` | `string` | 是 | - |
| `birthRange.pillars.day` | `string` | 是 | - |
| `birthRange.pillars.hour` | `string` | 是 | - |
| `baziRules` | `object` | 否 | - |
| `baziRules.yearBoundary` | `enum("lichun" \| "lunar-new-year" \| "dongzhi")` | 否 | 年柱换年口径：默认 lichun（立春换年）；lunar-new-year 为正月初一；dongzhi 为冬至换年。 |
| `baziRules.ziHourMode` | `enum("23:00" \| "split-zi")` | 否 | 早晚子时换日口径：默认 23:00（23点换次日日柱）；split-zi 为分早晚子时（23–24点晚子保留当日日柱，时干按五鼠遁）。 |
| `baziRules.nightZiStemMode` | `enum("next-day" \| "current-day")` | 否 | 仅分早晚子时生效。晚子时按次日日干（默认 next-day）或当日日干（current-day）起时干。23 点换日时一律用换日后的日干。 |
| `baziRules.solarTermMode` | `enum("exact-instant" \| "civil-day")` | 否 | 节气历法口径：默认 exact-instant（定气交节精确瞬时）；civil-day 为交节当日整日换月。 |
| `baziRules.patternMode` | `enum("standard" \| "main-qi-first" \| "special-first")` | 否 | 格局取法口径：默认 standard（先特殊格后普通格）；main-qi-first 直接取月令本气；special-first 在特殊格之后、普通格之前核金神火制，其余外格列为兼象。 |
| `baziRules.commanderMode` | `enum("standard" \| "yuanhai")` | 否 | 月令人元司令分野表：默认 standard（通会/滴天髓折中表）；yuanhai 为《渊海子平·详论节气歌》古法（四孟月 7/5/18）。 |
| `baziRules.earthRule` | `enum("follow-fire" \| "follow-water" \| "independent")` | 否 | 十二长生土行寄生口径：默认 follow-fire（火土同宫）；follow-water 为水土同宫（戊申己卯）；independent 为五行全顺行（不分阴阳，土随火起寅）。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("wuge" \| "sancai" \| "yinxingyi" \| "mingli")>` | 否 | - |
| `prompt.topicId` | `const "general"` | 否 | - |
| `prompt.subtopicId` | `const "naming"` | 否 | - |
| `prompt.scope` | `enum("natal" \| "event" \| "custom")` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "chinese-naming",
  "input": {
    "surname": "张",
    "givenNameLength": 2,
    "limit": 3,
    "question": "问题"
  }
}
```

#### `zhouyi` · 周易经文 / I Ching (Zhouyi Classics Lookup)

- **用途说明**：查询周易六十四卦的卦辞、彖辞、大象、爻辞、小象与乾坤用辞，按原文检索，或以 query.kind=wings 检索《文言》《系辞》《说卦》《序卦》《杂卦》十翼原文。
- **提示词选项（`prompt`）**：`modes`: `hexagram`、`search`、`wings`；说明：按卦序、卦名或原文检索，可选爻位；十翼可按篇名、章节、八卦或关键词检索。保留维基文库来源及许可。；`schools`: `yili`、`xiangshu`、`jingfang`；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"yili","label":"经传义理法","focus":"先引本页经文，再辨彖、象或传文的解释，区分原句与引申"},{"id":"xiangshu","label":"卦象爻位法","focus":"只读已列卦体、爻位与说卦取象，指定单爻不补其余爻辞"},{"id":"jingfang","label":"京氏八宫法","focus":"有整卦编号时核八宫、世应与本卦纳甲六亲，无月日不谈旺衰空破"}]}

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 否 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `prompt` | `object` | 否 | - |
| `prompt.schools` | `array<enum("yili" \| "xiangshu" \| "jingfang")>` | 否 | - |
| `query` | `object(kind/mode="hexagram") \| object(kind/mode="search") \| object(kind/mode="wings")` | 是 | - |
| `query[hexagram].kind` | `const "hexagram"` | 是 | - |
| `query[hexagram].id` | `integer (>=1, <=64)` | 否 | - |
| `query[hexagram].name` | `string` | 否 | - |
| `query[hexagram].line` | `integer (>=1, <=6)` | 否 | 仅返回指定爻位，从初爻到上爻依次为 1–6。 |
| `query[hexagram].movingLines` | `array<integer (>=1, <=6)>` | 否 | 按朱熹变占取辞。初爻为 1，上爻为 6，空数组为静卦。与单爻查阅 line 互斥。 |
| `query[search].kind` | `const "search"` | 是 | - |
| `query[search].text` | `string` | 是 | - |
| `query[search].offset` | `integer (>=0, <=64)` | 否 | - |
| `query[search].limit` | `integer (>=1, <=20)` | 否 | - |
| `query[wings].kind` | `const "wings"` | 是 | - |
| `query[wings].wing` | `string` | 否 | 十翼篇名，如：文言传、系辞上传、系辞下传、说卦传、序卦传、杂卦传（亦支持简称如“文言”“说卦”）。 |
| `query[wings].chapter` | `string` | 否 | 章节名，如：乾文言、坤文言、第一章、上经、全篇。 |
| `query[wings].trigram` | `string` | 否 | 八卦名乾、坤、震、巽、坎、离、艮、兑，接受常用别名、卦符与卦字后缀。 |
| `query[wings].text` | `string` | 否 | 按十翼原文关键词检索。 |
| `query[wings].offset` | `integer (>=0, <=100)` | 否 | - |
| `query[wings].limit` | `integer (>=1, <=50)` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "zhouyi",
  "input": {
    "question": "问题",
    "query": {
      "kind": "hexagram",
      "name": "乾"
    }
  }
}
```

#### `character-query` · 汉字查询 / Chinese Character & Kangxi Dictionary

- **用途说明**：查询汉字字形、笔画、释义和收录的字典原文，或按笔画、五行及拼音筛选。
- **提示词选项（`prompt`）**：`actions`: `text`、`search`；说明：可查询字形、笔画和释义；字典原文按需加载，缺文明确标记。筛选支持分页。

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `query` | `object(kind/mode="text") \| object(kind/mode="search")` | 是 | - |
| `query[text].kind` | `const "text"` | 是 | - |
| `query[text].text` | `string` | 是 | - |
| `query[text].includeReferences` | `boolean` | 否 | 是否加载收录的康熙字典原文；默认加载。 |
| `query[search].kind` | `const "search"` | 是 | - |
| `query[search].strokes` | `integer (>=1, <=64)` | 否 | - |
| `query[search].strokesMin` | `integer (>=1, <=64)` | 否 | - |
| `query[search].strokesMax` | `integer (>=1, <=64)` | 否 | - |
| `query[search].wuxing` | `enum("金" \| "木" \| "水" \| "火" \| "土")` | 否 | - |
| `query[search].radical` | `string` | 否 | - |
| `query[search].pinyin` | `string` | 否 | - |
| `query[search].commonOnly` | `boolean` | 否 | - |
| `query[search].offset` | `integer (>=0, <=10000)` | 否 | - |
| `query[search].limit` | `integer (>=1, <=100)` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "character-query",
  "input": {
    "query": {
      "kind": "text",
      "text": "知远"
    },
    "question": "问题"
  }
}
```

#### `wuyun-liuqi` · 五运六气 / Wu Yun Liu Qi (Five Movements & Six Qi)

- **用途说明**：五运六气：按公历年份或年干支计算年度五运、六气与司天在泉。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`health`、`timing`；`scopeIds`: `yearly`；`defaultScope`: `yearly`；`schools`: {"yunqi":{"label":"五运六气法","category":"断法"},"sitian":{"label":"司天在泉法","category":"断法"},"kezhu":{"label":"客主加临法","category":"断法"}}；`subtopics`: {"health":[{"id":"body","label":"身体状态"},{"id":"emotion","label":"情绪与压力"},{"id":"routine","label":"作息调护"}],"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"yunqi","label":"五运六气法","focus":"以中运太过不及为纲→核五步交运→分清客运太少两种口径"},{"id":"sitian","label":"司天在泉法","focus":"年支定位司天在泉→核上下半年客气→看岁运同化条件"},{"id":"kezhu","label":"客主加临法","focus":"按实际交节定位当步→核主客气加临与顺逆→分已过和未交"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `wuyun` | `object` | 是 | - |
| `wuyun.year` | `integer (>=1, <=9999)` | 否 | 公历年；按该年年中对应的年柱计算。 |
| `wuyun.yearGanZhi` | `string` | 否 | 年干支；与年份至少提供一项，同时提供时须一致。 |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "health" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("body" \| "emotion" \| "routine" \| "recent" \| "yearly" \| "decision")` | 否 | 子主题 ID，需属于所选主题。 |
| `prompt.scope` | `enum("yearly")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("yunqi" \| "sitian" \| "kezhu")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "wuyun-liuqi",
  "input": {
    "question": "问题",
    "wuyun": {
      "year": 2025
    }
  }
}
```

#### `huangji-jingshi` · 皇极经世 / Huangji Jingshi (Book of Supreme World Ordering)

- **用途说明**：皇极经世：计算值年、年月日时、自定义纪元或六日逐爻，也可查询固定资料表。
- **提示词选项（`prompt`）**：`topicIds`: `general`、`timing`；`scopeIds`: `cycle`；`defaultScope`: `cycle`；`schools`: {"yuanhui":{"label":"元会运世法","category":"断法"},"guaqi":{"label":"值年卦气法","category":"断法"}}；`subtopics`: {"timing":[{"id":"recent","label":"近期节奏"},{"id":"yearly","label":"年度节点"},{"id":"decision","label":"决策时机"}]}；`schoolGuides`: {"field":"schools","title":"解读流派与断法","options":[{"id":"yuanhui","label":"元会运世法","focus":"核所选纪元和纪年→逐层看元会运世的位置、进度与换界"},{"id":"guaqi","label":"值年卦气法","focus":"仅在已排卦气模式核值年卦、动爻与变卦，纪元坐标本身不推出卦象"}]}；`includeClassics`: `true`

| 参数路径 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `question` | `string` | 是 | - |
| `currentTime` | `string (date-time)` | 否 | - |
| `outputLanguage` | `string` | 否 | Optional AI reading output language (e.g. "en", "zh-TW", "ja", "ko", "vi", or any language tag/name). Defaults to Simplified Chinese (zh-CN). / 可选 AI 解读输出语言，支持任意语言标签或名称，省略默认简体中文。 |
| `range` | `object` | 否 | - |
| `range.start` | `string (date-time)` | 是 | 含起点，必须携带 UTC 偏移，精度为整秒。 |
| `range.end` | `string (date-time)` | 是 | 不含终点，必须携带 UTC 偏移，区间最长两小时。 |
| `range.pillars` | `object` | 否 | 可选的四柱来源；区间内所有盘面必须一致。 |
| `range.pillars.year` | `string` | 是 | - |
| `range.pillars.month` | `string` | 是 | - |
| `range.pillars.day` | `string` | 是 | - |
| `range.pillars.hour` | `string` | 是 | - |
| `huangji` | `object(kind/mode="year") \| object(kind/mode="datetime") \| object(kind/mode="coordinate") \| object(kind/mode="six-day") \| object(kind/mode="reference")` | 是 | - |
| `huangji[year].mode` | `const "year"` | 是 | - |
| `huangji[year].year` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `huangji[datetime].mode` | `const "datetime"` | 是 | - |
| `huangji[datetime].date` | `string (date-time)` | 否 | 实际起盘时刻，须包含时区偏移；范围起盘不提供单一时刻。 |
| `huangji[datetime].timeStandard` | `enum("beijing" \| "true-solar")` | 否 | - |
| `huangji[datetime].longitude` | `number (>=-180, <=180)` | 否 | 真太阳时必填，经度东正西负。 |
| `huangji[coordinate].mode` | `const "coordinate"` | 是 | - |
| `huangji[coordinate].epochYear` | `integer (>=-9007199254740991, <=9007199254740991)` | 是 | - |
| `huangji[coordinate].year` | `integer (>=-9007199254740991, <=9007199254740991)` | 否 | - |
| `huangji[coordinate].elapsedYears` | `integer (>=0, <=9007199254740991)` | 否 | - |
| `huangji[six-day].mode` | `const "six-day"` | 是 | - |
| `huangji[six-day].dateTime` | `string` | 是 | - |
| `huangji[six-day].calendarModel` | `enum("six-day-seven-part" \| "six-day-explicit-epoch")` | 是 | - |
| `huangji[six-day].epochDateTime` | `string` | 否 | - |
| `huangji[six-day].timezone` | `number (>=-12, <=14)` | 否 | - |
| `huangji[six-day].timeZoneId` | `string` | 否 | - |
| `huangji[reference].mode` | `const "reference"` | 是 | - |
| `huangji[reference].table` | `enum("sound-rhythm" \| "animal-plant" \| "historical-era")` | 是 | - |
| `huangji[reference].shiIndex` | `integer (>=2149, <=2208)` | 否 | - |
| `prompt` | `object` | 否 | - |
| `prompt.topicId` | `enum("general" \| "timing")` | 否 | 解读主题，省略时按本次问题取题。 |
| `prompt.subtopicId` | `enum("recent" \| "yearly" \| "decision")` | 否 | 子主题 ID，需属于所选主题。 |
| `prompt.scope` | `enum("cycle")` | 否 | 解读范围，不改变实际排盘时间与起法。 |
| `prompt.includeClassics` | `boolean` | 否 | - |
| `prompt.schools` | `array<enum("yuanhui" \| "guaqi")>` | 否 | - |

请求示例（`POST /api/calculate`）：

```json
{
  "method": "huangji-jingshi",
  "input": {
    "question": "问题",
    "huangji": {
      "mode": "year",
      "year": 2025
    }
  }
}
```

---

## 四、可运行客户端代码范例（零外部依赖）

### Node.js (22.15.0+，原生 `fetch`)

```javascript
const BASE_URL = process.env.MINGYU_BASE_URL || 'http://127.0.0.1:8787';
const ACCESS_TOKEN = ''; // 若服务端启用了 ACCESS_TOKEN 请填写

async function postApi(path, body) {
  const res = await fetch(`${BASE_URL}${path}`, {
    method: 'POST', redirect: 'error',
    headers: {
      'content-type': 'application/json',
      ...(ACCESS_TOKEN ? { authorization: `Bearer ${ACCESS_TOKEN}` } : {}),
    },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${JSON.stringify(data.error)}`);
  return data;
}

// 1. 首次排盘/抽牌（推荐传入 responseMode: 'compact' 节省上下文与流量）
const first = await postApi('/api/calculate', {
  method: 'tarot',
  input: { question: '近期工作应注意什么？', tarot: { spread: 'three' } },
  responseMode: 'compact',
});
console.log(first.prompt.text);

// 2. 原盘追问（直接复用 repromptToken，不重新抽牌，也无需回传大体积 data）
const followup = await postApi('/api/prompt', {
  repromptToken: first.repromptToken,
  question: '针对这组牌，接下来可以如何行动？',
});
console.log(followup.prompt.text);
```

### Python (3.9+，标准库 `urllib`)

```python
import json
import os
from urllib.request import HTTPRedirectHandler, Request, build_opener

class NoRedirect(HTTPRedirectHandler):
    def redirect_request(self, request, fp, code, message, headers, new_url):
        return None


BASE_URL = (os.getenv('MINGYU_BASE_URL') or "http://127.0.0.1:8787").rstrip('/')
ACCESS_TOKEN = os.getenv('MINGYU_ACCESS_TOKEN', '')
opener = build_opener(NoRedirect())


def post_api(path, payload):
    headers = {'content-type': 'application/json'}
    if ACCESS_TOKEN:
        headers['authorization'] = f'Bearer {ACCESS_TOKEN}'
    req = Request(f'{BASE_URL}{path}', data=json.dumps(payload, ensure_ascii=False).encode('utf-8'),
                  headers=headers, method='POST')
    with opener.open(req, timeout=30) as resp:
        return json.load(resp)


first = post_api('/api/calculate', {
    'method': 'tarot',
    'input': {'question': '近期工作应注意什么？', 'tarot': {'spread': 'three'}},
    'responseMode': 'compact',
})
print(first['prompt']['text'])
followup = post_api('/api/prompt', {
    'repromptToken': first['repromptToken'],
    'question': '针对这组牌，接下来可以如何行动？',
})
print(followup['prompt']['text'])
```

---

## 五、远程 MCP 与工作流平台对接指引

- **AI Agent 远程 MCP（强烈推荐极简路由模式）**：
  - 端点地址：`/mcp?mode=router`（Streamable HTTP）
  - 该模式仅暴露 4 个工具：`list_methods`、`get_method_schema`、`calculate`（默认 `compact` 并返 `repromptToken`）、`reprompt`。
  - 全量兼容端点：`/mcp`（直接注册全部方法名与 `reprompt` / `prompt_catalog`）。
- **Dify / Coze / FastGPT / n8n 工作流导入**：直接填入 `/openapi.json` 导入标准 OpenAPI 3.1 规范。
