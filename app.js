/* 简历工坊 · 暨安战队投递版
 * 单文件逻辑：状态 → 编辑器 / A4 预览 / localStorage / JSON / 打印(PDF)
 */
(function () {
  "use strict";

  var STORAGE_KEY = "jnu-resume-v1";

  /* 意向方向：大类对应招新海报五大赛道，小项是海报里的细分方向 */
  var TRACK_GROUPS = [
    { name: "CTF 竞赛", items: ["Web", "Pwn", "Reverse", "Crypto", "MISC"] },
    { name: "攻防渗透", items: ["内网渗透", "红队", "应急响应", "研判"] },
    { name: "漏洞挖掘", items: ["SRC", "CNVD", "工控", "车联网", "0day"] },
    { name: "科研创新", items: ["学科竞赛", "论文", "科研项目"] },
    { name: "AI 安全", items: ["AI Agent 攻防", "大模型安全", "数据安全"] }
  ];
  var TRACKS = [].concat.apply([], TRACK_GROUPS.map(function (g) { return [g.name].concat(g.items); }));
  var TRACK_MAX = 12, TRACK_LEN = 24;

  /* ---------------- 通用工具 ---------------- */
  function el(tag, props, kids) {
    var node = document.createElement(tag);
    if (props) {
      for (var k in props) {
        if (!Object.prototype.hasOwnProperty.call(props, k)) continue;
        var v = props[k];
        if (v === null || v === undefined || v === false) continue;
        if (k === "class") node.className = v;
        else if (k === "text") node.textContent = v;
        else if (k === "value") node.value = v;
        else if (k === "dataset") Object.assign(node.dataset, v);
        else if (k.slice(0, 2) === "on") node.addEventListener(k.slice(2), v);
        else node.setAttribute(k, v === true ? "" : v);
      }
    }
    if (kids) {
      var list = Array.isArray(kids) ? kids : [kids];
      for (var i = 0; i < list.length; i++) {
        var c = list[i];
        if (c === null || c === undefined || c === false || c === "") continue;
        node.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
      }
    }
    return node;
  }

  function clone(o) { return JSON.parse(JSON.stringify(o)); }
  function str(v) { return v === null || v === undefined ? "" : String(v); }
  function lines(text) {
    return str(text).split(/\r?\n/).map(function (s) { return s.trim(); }).filter(Boolean);
  }

  /* 主页地址 → 可点击链接：已有 http(s) 直接可用，裸域名补 https；看起来不是网址的返回空串 */
  function toHref(value) {
    var v = str(value).trim();
    if (!v || /\s/.test(v)) return "";
    if (/^https?:\/\//i.test(v)) return v;
    if (/^[\w.-]+\.[a-z]{2,}([/:?#].*)?$/i.test(v)) return "https://" + v;
    return "";
  }

  /* 邮箱 → mailto 链接，格式不合法就退回纯文本 */
  function toMailto(value) {
    var v = str(value).trim();
    return /^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(v) ? "mailto:" + v : "";
  }
  function getByPath(obj, path) {
    var parts = path.split("."), cur = obj;
    for (var i = 0; i < parts.length; i++) {
      if (cur === null || cur === undefined) return "";
      cur = cur[parts[i]];
    }
    return cur === null || cur === undefined ? "" : cur;
  }
  function setByPath(obj, path, value) {
    var parts = path.split("."), cur = obj;
    for (var i = 0; i < parts.length - 1; i++) {
      if (cur[parts[i]] === null || cur[parts[i]] === undefined) cur[parts[i]] = {};
      cur = cur[parts[i]];
    }
    cur[parts[parts.length - 1]] = value;
  }

  /* ---------------- 数据模型 ---------------- */
  function emptyEducation() { return { school: "", degree: "", major: "", period: "", detail: "" }; }
  function emptyPractice() { return { title: "", track: "", role: "", period: "", points: "" }; }
  function emptySkill() { return { label: "", content: "" }; }
  function emptyAward() { return { name: "", level: "", date: "" }; }
  function emptyBasics() {
    return {
      name: "", headline: "", keywords: "", tracks: [], phone: "", email: "", wechat: "", github: "", blog: "",
      csdn: "", bilibili: "", practice: "",
      city: "", school: "", major: "", degree: "本科", grade: "", photo: "",
      gender: "", birthday: "", political: ""
    };
  }
  function emptyState() {
    return {
      meta: { version: 2, updatedAt: "", theme: "fresh", density: "normal", sample: false },
      basics: emptyBasics(),
      education: [emptyEducation()],
      practice: [emptyPractice()],
      skills: [emptySkill()],
      awards: [emptyAward()],
      evaluation: ""
    };
  }

  var SAMPLE = {
    meta: { version: 2, updatedAt: "", theme: "fresh", density: "normal", sample: true },
    basics: {
      name: "李知远",
      headline: "Web 安全方向 · CTF 解题手 · 独立完成 30+ 靶机与内网渗透",
      keywords: "Web 安全, 内网渗透, Python, Burp Suite, 30+ 靶机, BUUCTF 200+ 题",
      tracks: ["CTF 竞赛", "Pwn", "Web", "SRC"],
      phone: "138-0000-0000",
      email: "li.zhiyuan@example.com",
      wechat: "lzy_sec",
      github: "github.com/li-zhiyuan",
      blog: "blog.example.com",
      csdn: "blog.csdn.net/li_zhiyuan",
      bilibili: "space.bilibili.com/12345678",
      practice: "BUUCTF（200+ 题）, 攻防世界, CTFtime",
      city: "广东 · 广州",
      school: "暨南大学",
      major: "网络空间安全",
      degree: "本科",
      grade: "大二（2023 级）",
      photo: ""
    },
    education: [
      {
        school: "暨南大学", degree: "本科", major: "网络空间安全",
        period: "2023.09 – 2027.06",
        detail: "主修课程：密码学、操作系统、计算机网络、Web 安全、逆向工程、数据结构\n网络安全实验室成员，参与每周技术分享与靶场训练"
      }
    ],
    practice: [
      {
        title: "暨南大学 CTF 新生赛（团队赛）",
        track: "CTF 竞赛", role: "Web 方向解题手", period: "2024.10",
        points: "负责 Web 方向 6 道题的漏洞分析与利用，赛后整理 3 篇题解\n与队友协作完成 Misc 流量分析题，团队总分第 2 名（共 72 支队伍）\n考点笔记被战队用于新生培训，累计 40+ 人次"
      },
      {
        title: "个人靶场渗透练习（红日 / VulnHub）",
        track: "攻防渗透", role: "独立完成", period: "2024.03 – 至今",
        points: "完成 30+ 台靶机，覆盖 SQL 注入、文件上传、RCE、Linux 提权\n独立完成一次内网横向移动与代理搭建，输出渗透报告 2 份"
      },
      {
        title: "校园网资产测绘小工具（个人项目）",
        track: "漏洞挖掘", role: "独立开发", period: "2026.04",
        points: "Python + 异步扫描实现子域枚举与指纹识别，单次 3 分钟内完成\n在授权范围内做被动测绘，协助整改 2 处弱口令、1 处越权"
      }
    ],
    skills: [
      { label: "编程语言", content: "Python（熟练，能写漏洞 POC 与自动化脚本）、C/C++（能读能调试）、JavaScript" },
      { label: "安全工具", content: "Burp Suite、sqlmap、nmap、Wireshark、Ghidra、IDA Free；熟悉 Linux 提权手法" },
      { label: "刷题平台", content: "BUUCTF 完成 200+ 题；攻防世界 Web 进阶区通关" },
      { label: "英语 / 文档", content: "CET-6；能读英文漏洞报告与 RFC 文档，习惯写复现笔记" }
    ],
    awards: [
      { name: "暨南大学 CTF 新生赛 · 团队赛二等奖", level: "校级", date: "2024.10" },
      { name: "全国大学生信息安全竞赛 · 选拔赛参赛", level: "国家级", date: "2026.05" },
      { name: "学院科技创新奖学金", level: "院级", date: "2024.12" }
    ],
    evaluation: "热爱网络安全，习惯把「复现别人的题解」推进到「自己找到漏洞点」：卡住时先查文档与源码，再向队友求证。目前主攻 Web 与内网方向，正在补逆向和密码学基础，每周固定投入 10 小时做靶场与比赛。\n希望加入暨安战队，在真实攻防场景里打磨实战能力；也愿意承担队内文档整理、靶场环境维护这类基础工作，把训练资源沉淀下来。"
  };

  /* ---------------- 读入时白名单合并 ---------------- */
  function s(v, fallback) { return typeof v === "string" ? v : (fallback === undefined ? "" : fallback); }

  function normalize(raw) {
    var base = emptyState();
    if (!raw || typeof raw !== "object") return base;

    var meta = raw.meta && typeof raw.meta === "object" ? raw.meta : {};
    /* 旧存档（version 1）里的 teal 是当时的默认值，不是用户主动选的，升级到 v2 时换成新默认「清透」 */
    var legacyTheme = meta.version !== 2;
    base.meta.version = 2;
    base.meta.theme = (!legacyTheme && (meta.theme === "teal" || meta.theme === "navy")) ? meta.theme : "fresh";
    base.meta.density = (meta.density === "compact" || meta.density === "loose") ? meta.density : "normal";
    base.meta.sample = meta.sample === true;

    var b = raw.basics && typeof raw.basics === "object" ? raw.basics : {};
    var keys = ["name", "headline", "keywords", "phone", "email", "wechat", "github", "blog", "csdn", "bilibili", "practice", "city", "school", "major", "degree", "grade", "photo", "gender", "birthday", "political"];
    for (var i = 0; i < keys.length; i++) base.basics[keys[i]] = s(b[keys[i]]);
    if (Array.isArray(b.tracks)) {
      var seenTracks = {};
      base.basics.tracks = b.tracks.map(function (t) { return s(t).trim(); })
        .filter(function (t) {
          if (!t || t.length > TRACK_LEN || seenTracks[t]) return false;
          seenTracks[t] = 1;
          return true;
        })
        .slice(0, TRACK_MAX);
    }

    if (Array.isArray(raw.education)) {
      base.education = raw.education.map(function (it) {
        it = it && typeof it === "object" ? it : {};
        return { school: s(it.school), degree: s(it.degree), major: s(it.major), period: s(it.period), detail: s(it.detail) };
      });
    }
    if (Array.isArray(raw.practice)) {
      base.practice = raw.practice.map(function (it) {
        it = it && typeof it === "object" ? it : {};
        return { title: s(it.title), track: s(it.track), role: s(it.role), period: s(it.period), points: s(it.points) };
      });
    }
    if (Array.isArray(raw.skills)) {
      base.skills = raw.skills.map(function (it) {
        it = it && typeof it === "object" ? it : {};
        return { label: s(it.label), content: s(it.content) };
      });
    }
    if (Array.isArray(raw.awards)) {
      base.awards = raw.awards.map(function (it) {
        it = it && typeof it === "object" ? it : {};
        return { name: s(it.name), level: s(it.level), date: s(it.date) };
      });
    }
    base.evaluation = s(raw.evaluation);

    if (!base.education.length) base.education = [emptyEducation()];
    if (!base.practice.length) base.practice = [emptyPractice()];
    if (!base.skills.length) base.skills = [emptySkill()];
    if (!base.awards.length) base.awards = [emptyAward()];
    return base;
  }

  /* ---------------- 状态 ---------------- */
  var state = emptyState();
  var storageOK = true;

  function load() {
    var raw = null;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
    } catch (e) {
      storageOK = false;
    }
    if (!raw) return emptyState();
    try {
      return normalize(JSON.parse(raw));
    } catch (e) {
      return emptyState();
    }
  }

  var saveTimer = null;
  function setSaveState(text, warn) {
    var node = document.getElementById("save-state");
    if (!node) return;
    node.textContent = text;
    node.style.color = warn ? "#a15c00" : "";
  }
  function saveNow() {
    state.meta.updatedAt = new Date().toISOString();
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      setSaveState("已自动保存 · 刷新不丢", false);
    } catch (e) {
      storageOK = false;
      setSaveState("本地保存失败：请用「备份 JSON」手动存档", true);
    }
  }
  function scheduleSave() {
    setSaveState("保存中…", false);
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(saveNow, 350);
  }

  /* ---------------- 编辑器 ---------------- */
  var OPEN = {};
  var LIST_KEYS = ["education", "practice", "skills", "awards"];

  function field(cfg) {
    var wrap = el("label", { class: "field" + (cfg.span2 ? " span2" : "") });
    var tip = el("span", {}, [cfg.label]);
    if (cfg.req) tip.appendChild(el("em", { text: " 建议填" }));
    wrap.appendChild(tip);

    var input;
    if (cfg.type === "textarea") {
      input = el("textarea", {
        rows: String(cfg.rows || 3),
        "data-path": cfg.path,
        placeholder: cfg.placeholder || ""
      });
    } else {
      input = el("input", {
        type: "text",
        "data-path": cfg.path,
        placeholder: cfg.placeholder || "",
        autocomplete: "off",
        spellcheck: "false"
      });
    }
    input.value = str(getByPath(state, cfg.path));
    wrap.appendChild(input);
    if (cfg.hint) wrap.appendChild(el("small", { class: "hint", text: cfg.hint }));
    return wrap;
  }

  function detailsSection(key, title, countText, body) {
    var isOpen = OPEN[key] !== false;
    var det = el("details", { class: "sec", open: isOpen }, [
      el("summary", {}, [
        el("span", { text: title }),
        el("span", { class: "count", text: countText || "" }),
        el("span", { class: "chev", text: ">" })
      ]),
      el("div", { class: "sec-body" }, body)
    ]);
    det.addEventListener("toggle", function () { OPEN[key] = det.open; });
    return det;
  }

  function basicsSection() {
    var b = state.basics;
    var grid = el("div", { class: "grid" }, [
      field({ path: "basics.name", label: "姓名", req: true, placeholder: "真实姓名，如 李知远" }),
      field({
        path: "basics.headline", label: "一句话定位", span2: true,
        placeholder: "如：Web 安全方向 · CTF 解题手 · 独立完成 30+ 靶机",
        hint: "评委会先看这一行。写成「方向 + 最硬的一个战绩」，不要写「热爱网络安全」。"
      }),
      field({
        path: "basics.keywords", label: "关键词（逗号分隔）", span2: true,
        placeholder: "Web 安全, 内网渗透, Python, 30+ 靶机",
        hint: "会渲染成抬头下方的一排小标签，最多显示 10 个。"
      }),
      field({ path: "basics.school", label: "学校", placeholder: "暨南大学" }),
      field({ path: "basics.major", label: "专业", placeholder: "网络空间安全" }),
      field({ path: "basics.degree", label: "学历", placeholder: "本科 / 硕士" }),
      field({ path: "basics.grade", label: "年级", placeholder: "大二（2023 级）" }),
      field({ path: "basics.gender", label: "性别（可留空）", placeholder: "男 / 女" }),
      field({ path: "basics.birthday", label: "出生年月（可留空）", placeholder: "2004.08" }),
      field({ path: "basics.political", label: "政治面貌（可留空）", placeholder: "共青团员 / 中共党员" }),
      field({ path: "basics.phone", label: "手机号", placeholder: "138-0000-0000" }),
      field({ path: "basics.email", label: "邮箱", placeholder: "you@example.com" }),
      field({ path: "basics.wechat", label: "微信", placeholder: "微信号（可留空）" }),
      field({ path: "basics.city", label: "所在地", placeholder: "广东 · 广州" }),
      field({ path: "basics.github", label: "GitHub / 开源主页", placeholder: "github.com/your-id（有就填，评委真的会点）" }),
      field({ path: "basics.blog", label: "个人博客", placeholder: "blog.your-id.com" }),
      field({ path: "basics.csdn", label: "CSDN 主页", placeholder: "blog.csdn.net/your-id" }),
      field({ path: "basics.bilibili", label: "Bilibili 主页", placeholder: "space.bilibili.com/xxx（发过视频再填）" }),
      field({ path: "basics.practice", label: "刷题 / 靶场主页（多个用逗号分隔）", span2: true,
        placeholder: "BUUCTF（200+ 题）, 攻防世界, CTFtime",
        hint: "会渲染在抬头下方的「线上主页」条里（就在姓名下面），评委真的会点，链接要能打开。" })
    ]);

    function trackChip(t) {
      return el("button", {
        type: "button", class: "chip", "data-act": "track", "data-track": t,
        "aria-pressed": b.tracks.indexOf(t) >= 0 ? "true" : "false",
        text: t
      });
    }
    var customTags = b.tracks.filter(function (t) { return TRACKS.indexOf(t) < 0; });
    var trackWrap = el("div", { class: "field span2" }, [
      el("span", {}, ["意向方向", el("em", { text: " 可多选：先选大赛道，再挑细分，下面也能自己加" })]),
      el("small", { class: "tag-tip", text: "五大赛道（对应招新海报）" }),
      el("div", { class: "chips" }, TRACK_GROUPS.map(function (g) { return trackChip(g.name); })),
      el("small", { class: "tag-tip", text: "细分方向" }),
      el("div", { class: "tag-groups" }, TRACK_GROUPS.map(function (g) {
        return el("div", { class: "tag-group" }, [
          el("span", { class: "tag-group-name", text: g.name }),
          el("div", { class: "chips" }, g.items.map(trackChip))
        ]);
      })),
      el("small", { class: "tag-tip", text: "自定义（回车或点「添加」；最多 12 个，每个 ≤24 字）" }),
      el("div", { class: "track-add" }, [
        el("input", { id: "track-input", type: "text", placeholder: "如 eBPF / V8 引擎 / 星火计划", autocomplete: "off" }),
        el("button", { type: "button", class: "file-btn", "data-act": "track-add", text: "添加" })
      ]),
      customTags.length ? el("div", { class: "chips custom-chips" }, customTags.map(trackChip)) : null
    ]);

    var photoRow = el("div", { class: "photo-row" }, [
      b.photo
        ? el("img", { class: "photo-thumb", src: b.photo, alt: "证件照预览" })
        : el("div", { class: "photo-thumb" }),
      el("button", { type: "button", class: "file-btn", "data-act": "photo-pick", text: b.photo ? "更换照片" : "上传照片（可选）" }),
      b.photo ? el("button", { type: "button", class: "file-btn", "data-act": "photo-del", text: "移除" }) : null,
      el("small", { class: "hint", text: "会自动压缩到 320px 宽，不必担心文件太大。" })
    ]);

    return detailsSection("basics", "基本信息", "", [grid, trackWrap, photoRow]);
  }

  var LIST_CFG = {
    education: {
      title: "教育背景",
      addLabel: "＋ 添加一条教育经历",
      blank: emptyEducation,
      head: function (it, i) { return "教育经历 " + (i + 1) + (it.school ? " · " + it.school : ""); },
      fields: [
        { path: "school", label: "学校", span2: true, placeholder: "暨南大学" },
        { path: "degree", label: "学历", placeholder: "本科" },
        { path: "major", label: "专业", placeholder: "网络空间安全" },
        { path: "period", label: "起止时间", span2: true, placeholder: "2023.09 – 2027.06" },
        { path: "detail", label: "主修课程 / 相关经历", type: "textarea", rows: 3, span2: true, placeholder: "主修课程：密码学、操作系统、Web 安全……\n实验室经历、成绩排名等，一行一条" }
      ]
    },
    practice: {
      title: "竞赛 / 项目 / 实战经历",
      addLabel: "＋ 添加一条经历",
      blank: emptyPractice,
      head: function (it, i) { return "经历 " + (i + 1) + (it.title ? " · " + it.title : ""); },
      fields: [
        { path: "title", label: "赛事 / 项目名称", span2: true, placeholder: "校 CTF 新生赛 / 某靶场练习 / 自研小工具" },
        { path: "track", label: "对应赛道", placeholder: "CTF 竞赛 / 攻防渗透 / 漏洞挖掘…" },
        { path: "role", label: "你的角色", placeholder: "Web 解题手 / 队长 / 独立开发" },
        { path: "period", label: "时间", span2: true, placeholder: "2024.10" },
        { path: "points", label: "做了什么 + 结果（一行一条，尽量带数字）", type: "textarea", rows: 4, span2: true, placeholder: "负责 Web 方向 6 道题的漏洞分析与利用，赛后整理 3 篇题解\n团队总分第 2 名（共 72 支队伍）", hint: "写法：动词开头 + 具体动作 + 可量化结果。评委最想看到「你真的做过」。" }
      ]
    },
    skills: {
      title: "专业技能",
      addLabel: "＋ 添加一行技能",
      blank: emptySkill,
      head: function (it, i) { return "技能 " + (i + 1) + (it.label ? " · " + it.label : ""); },
      fields: [
        { path: "label", label: "分类（可留空）", placeholder: "编程语言 / 安全工具 / 刷题平台", hint: "留空 = 这一行自动排成「1. 2. 3.」编号列表（常见简历里的『相关技能 1~10』写法）；填了分类就显示成左侧色块。" },
        { path: "content", label: "内容", placeholder: "Python（能写 POC）、Burp Suite、nmap…", hint: "只会一点的就别写「精通」，写清楚到什么程度更可信。" }
      ]
    },
    awards: {
      title: "荣誉 / 奖项",
      addLabel: "＋ 添加一条荣誉",
      blank: emptyAward,
      head: function (it, i) { return "荣誉 " + (i + 1) + (it.name ? " · " + it.name : ""); },
      fields: [
        { path: "name", label: "奖项名称", span2: true, placeholder: "校 CTF 新生赛 团队赛二等奖" },
        { path: "level", label: "级别", placeholder: "国家级 / 省级 / 校级 / 院级" },
        { path: "date", label: "时间", placeholder: "2024.10" }
      ]
    }
  };

  function listSection(key) {
    var cfg = LIST_CFG[key];
    var list = state[key];
    var cards = list.map(function (it, i) {
      var head = el("div", { class: "item-head" }, [
        el("span", { class: "idx", text: cfg.head(it, i) }),
        el("div", { class: "tools" }, [
          el("button", { type: "button", class: "icon-btn", "data-act": "up", "data-key": key, "data-i": String(i), title: "上移", text: "↑" }),
          el("button", { type: "button", class: "icon-btn", "data-act": "down", "data-key": key, "data-i": String(i), title: "下移", text: "↓" }),
          el("button", { type: "button", class: "icon-btn danger", "data-act": "del", "data-key": key, "data-i": String(i), title: "删除", text: "✕" })
        ])
      ]);
      var grid = el("div", { class: "grid" }, cfg.fields.map(function (f) {
        return field({
          path: key + "." + i + "." + f.path,
          label: f.label, span2: f.span2, type: f.type, rows: f.rows,
          placeholder: f.placeholder, hint: f.hint
        });
      }));
      return el("div", { class: "item-card" }, [head, grid]);
    });

    var body = cards.concat([
      el("button", { type: "button", class: "add-btn", "data-act": "add", "data-key": key, text: cfg.addLabel })
    ]);
    return detailsSection(key, cfg.title, list.length + " 条", body);
  }

  function renderEditor() {
    var host = document.getElementById("editor");
    if (!host) return;
    var top = host.scrollTop;
    host.textContent = "";
    host.appendChild(basicsSection());
    LIST_KEYS.forEach(function (k) { host.appendChild(listSection(k)); });
    host.appendChild(detailsSection("evaluation", "自我评价 / 加入理由", "", [
      el("div", { class: "grid" }, [
        field({
          path: "evaluation", label: "两段就够：你是谁、你想在战队里做什么",
          type: "textarea", rows: 6, span2: true,
          placeholder: "热爱网络安全，目前主攻 Web 方向……\n希望加入战队，在真实攻防场景里……",
          hint: "别写「吃苦耐劳、团队精神」这种空话，写具体：现在在补什么、每周投入多少小时、愿意承担什么。"
        })
      ])
    ]));
    host.scrollTop = top;
  }

  /* ---------------- 简历预览 ---------------- */
  function dotJoin(parts) {
    var out = [];
    parts.forEach(function (p) {
      if (str(p).trim()) out.push(str(p).trim());
    });
    return out;
  }

  function dimsText(t) { return str(t).trim(); }

  function resumeHeader() {
    var b = state.basics;
    var main = el("div", { class: "r-head-main" });
    main.appendChild(el("h1", { class: "r-name", text: b.name || "你的姓名" }));
    if (str(b.headline).trim()) {
      main.appendChild(el("p", { class: "r-headline", text: b.headline.trim() }));
    }

    var cells = [
      ["学校", b.school], ["专业", b.major], ["学历", b.degree],
      ["年级", b.grade], ["所在地", b.city]
    ];
    [["性别", b.gender], ["出生年月", b.birthday], ["政治面貌", b.political]].forEach(function (c) {
      if (str(c[1]).trim()) cells.push(c);
    });
    var info = el("div", { class: "r-info" }, cells.map(function (c) {
      return el("div", { class: "r-info-cell" }, [
        el("b", { text: c[0] }),
        el("span", { text: str(c[1]).trim() || "—" })
      ]);
    }));
    main.appendChild(info);

    if (b.tracks.length) {
      main.appendChild(el("div", { class: "r-intent" }, [
        el("b", { text: "意向方向" }),
        el("span", {
          text: b.tracks.slice(0, 10).join(" · ") + (b.tracks.length > 10 ? " 等 " + b.tracks.length + " 项" : "")
        })
      ]));
    }

    /* 线上主页：抬头里的证据条，放在联系方式之前，评委一眼就能点（PDF 里也带可点链接） */
    var links = [];
    function addLink(label, value) {
      var v = str(value).trim();
      if (v) links.push([label, v, toHref(v)]);
    }
    addLink("博客", b.blog);
    addLink("CSDN", b.csdn);
    addLink("B站", b.bilibili);
    addLink("GitHub", b.github);
    var practice = str(b.practice).trim();
    if (practice) {
      var sites = practice.split(/[,，、;；|]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (sites.length) links.push(["刷题", sites.join(" · "), ""]);
    }
    if (links.length) {
      var strip = el("div", { class: "r-links" }, links.map(function (it) {
        var label = el("b", { text: it[0] });
        if (!it[2]) return el("span", { class: "r-link" }, [label, it[1]]);
        return el("a", {
          class: "r-link", href: it[2], target: "_blank", rel: "noopener"
        }, [label, it[1]]);
      }));
      main.appendChild(strip);
    }

    var contacts = [];
    if (b.phone) contacts.push(["电话", b.phone]);
    if (b.email) contacts.push(["邮箱", b.email]);
    if (b.wechat) contacts.push(["微信", b.wechat]);
    if (b.city) contacts.push(["城市", b.city]);
    if (contacts.length) {
      var row = el("div", { class: "r-contact" });
      contacts.forEach(function (p) {
        var mailto = p[0] === "邮箱" ? toMailto(p[1]) : "";
        row.appendChild(mailto
          ? el("span", {}, [el("b", { text: p[0] }), el("a", { class: "c-link", href: mailto }, p[1])])
          : el("span", {}, [el("b", { text: p[0] }), p[1]]));
      });
      main.appendChild(row);
    }

    var kwText = str(b.keywords).trim();
    if (kwText) {
      var kw = kwText.split(/[,，、;；\/|]+/).map(function (x) { return x.trim(); }).filter(Boolean);
      if (kw.length) {
        main.appendChild(el("ul", { class: "r-keywords" }, kw.slice(0, 10).map(function (k) {
          return el("li", { text: k });
        })));
      }
    }

    var head = el("header", { class: "r-head" }, [main]);
    if (b.photo) {
      var img = el("img", { src: b.photo, alt: b.name || "照片" });
      img.addEventListener("load", function () { applyAutoFit(); fitPreview(); });
      head.appendChild(el("div", { class: "r-photo" }, [img]));
    }
    return head;
  }

  function resumeSection(no, title, en, body) {
    return el("section", { class: "r-sec" }, [
      el("h2", { class: "r-sec-title" }, [
        el("i", { class: "r-no", text: no }),
        el("span", { class: "r-sec-cn", text: title }),
        en ? el("em", { class: "r-sec-en", text: en }) : null
      ]),
      body
    ]);
  }

  function educationSection() {
    var items = state.education.filter(function (it) { return it.school || it.major || it.detail; });
    if (!items.length) return null;
    var children = items.map(function (it) {
      var head = el("div", { class: "item-head" }, [
        el("span", { class: "item-title", text: it.school || "" }),
        el("span", { class: "item-meta", text: it.period || "" })
      ]);
      var sub = dotJoin([it.major, it.degree]);
      var parts = [head];
      if (sub.length) parts.push(el("div", { class: "item-sub", text: sub.join(" · ") }));
      var dl = lines(it.detail);
      if (dl.length === 1) parts.push(el("p", { class: "para", text: dl[0] }));
      else if (dl.length > 1) {
        parts.push(el("ul", { class: "pts" }, dl.map(function (t) { return el("li", { text: t }); })));
      }
      return el("div", { class: "item" }, parts);
    });
    return { title: "教育背景", en: "EDUCATION", body: el("div", {}, children) };
  }

  function practiceSection() {
    var items = state.practice.filter(function (it) { return it.title || it.points; });
    if (!items.length) return null;
    var children = items.map(function (it) {
      var head = el("div", { class: "item-head" }, [
        el("span", { class: "item-title", text: it.title || "未命名经历" })
      ]);
      var sub = dotJoin([it.track, it.role]);
      if (sub.length) head.appendChild(el("span", { class: "item-role", text: sub.join(" · ") }));
      if (it.period) head.appendChild(el("span", { class: "item-meta", text: it.period }));
      var pts = lines(it.points);
      var parts = [head];
      if (pts.length) parts.push(el("ul", { class: "pts" }, pts.map(function (t) { return el("li", { text: t }); })));
      return el("div", { class: "item" }, parts);
    });
    return { title: "竞赛与实战经历", en: "EXPERIENCE", body: el("div", { class: "r-tl" }, children) };
  }

  function skillsSection() {
    var items = state.skills.filter(function (it) { return it.label || it.content; });
    if (!items.length) return null;
    var num = 0;
    var children = items.map(function (it) {
      if (!str(it.label).trim()) {
        num++;
        return el("div", { class: "skill-num" }, [
          el("b", { text: num + "." }),
          el("span", { text: it.content || "" })
        ]);
      }
      return el("div", { class: "skill-row" }, [
        el("div", { class: "skill-label", text: it.label }),
        el("div", { class: "skill-body", text: it.content || "" })
      ]);
    });
    return { title: "专业技能", en: "SKILLS", body: el("div", {}, children) };
  }

  function awardsSection() {
    var items = state.awards.filter(function (it) { return it.name; });
    if (!items.length) return null;
    var ul = el("ul", { class: "award-list" }, items.map(function (it) {
      return el("li", {}, [
        el("span", { class: "a-date", text: it.date || "" }),
        el("span", { class: "a-name", text: it.name }),
        it.level ? el("span", { class: "a-level", text: it.level }) : null
      ]);
    }));
    return { title: "荣誉奖项", en: "AWARDS", body: ul };
  }

  function evaluationSection() {
    var ps = lines(state.evaluation);
    if (!ps.length) return null;
    return { title: "自我评价", en: "SUMMARY", body: el("div", {}, ps.map(function (t) {
      return el("p", { class: "para", text: t });
    })) };
  }

  function anyContent() {
    var b = state.basics;
    if (b.name || b.school || b.major || b.phone || b.email || b.photo) return true;
    if (state.education.some(function (i) { return i.school || i.detail; })) return true;
    if (state.practice.some(function (i) { return i.title || i.points; })) return true;
    if (state.skills.some(function (i) { return i.label || i.content; })) return true;
    if (state.awards.some(function (i) { return i.name; })) return true;
    return !!str(state.evaluation).trim();
  }

  function renderResume() {
    var root = document.getElementById("resume");
    if (!root) return;
    root.textContent = "";
    root.appendChild(el("div", { class: "r-band" }));
    root.appendChild(resumeHeader());
    var secs = [practiceSection(), skillsSection(), awardsSection(), educationSection(), evaluationSection()]
      .filter(Boolean);
    secs.forEach(function (item, i) {
      var no = ("0" + (i + 1)).slice(-2);
      root.appendChild(resumeSection(no, item.title, item.en, item.body));
    });
    if (!anyContent()) {
      root.appendChild(el("div", { class: "empty-note", text: "左边还没有内容：可以点顶栏「填入示例」看看成品效果，再「清空」按自己的情况填写。" }));
    }
    root.appendChild(el("div", { class: "r-foot" }, [
      el("span", { text: "暨安战队 · 2026 招新 · 网络安全方向简历" }),
      el("span", { text: state.basics.name ? "JNU CYBERSEC TEAM" : "" })
    ]));
    applyAutoFit();
    updatePageBadge();
    fitPreview();
  }

  /* ---------------- 页数 / 缩放 ---------------- */
  var A4_PX = 297 * 96 / 25.4;                 // A4 高度，96dpi 下的像素
  var FIT_STEPS = [1, .97, .94, .91, .88, .85, .82, .79, .76];
  var fitScale = 1;                            // 当前自动收窄比例，1 表示没动过

  /* 内容略超一页时，按阶梯收紧字号 / 行距 / 间距，直到正好落进一页。
     只缩不放；每次先清掉上一轮写在 #resume 上的 inline 变量，保证切换密度后从新基准重算。 */
  function applyAutoFit() {
    var resume = document.getElementById("resume");
    if (!resume) return;
    var cs = getComputedStyle(document.documentElement);
    var fs = parseFloat(cs.getPropertyValue("--r-fs")) || 10.2;       // pt
    var lh = parseFloat(cs.getPropertyValue("--r-lh")) || 1.45;
    var gap = parseFloat(cs.getPropertyValue("--r-gap")) || 7;        // px
    var secGap = parseFloat(cs.getPropertyValue("--r-sec-gap")) || 8; // px
    var vars = ["--r-fs", "--r-lh", "--r-gap", "--r-sec-gap"];
    for (var v = 0; v < vars.length; v++) resume.style.removeProperty(vars[v]);
    fitScale = 1;
    if (resume.scrollHeight <= A4_PX + 1) return;
    for (var i = 1; i < FIT_STEPS.length; i++) {
      var k = FIT_STEPS[i];
      resume.style.setProperty("--r-fs", (fs * k).toFixed(2) + "pt");
      resume.style.setProperty("--r-lh", (lh * (0.5 + 0.5 * k)).toFixed(3));
      resume.style.setProperty("--r-gap", Math.max(4, Math.round(gap * k)) + "px");
      resume.style.setProperty("--r-sec-gap", Math.max(3, Math.round(secGap * k)) + "px");
      fitScale = k;
      if (resume.scrollHeight <= A4_PX + 1) return;
    }
  }

  function updatePageBadge() {
    var resume = document.getElementById("resume");
    var badge = document.getElementById("page-badge");
    if (!resume || !badge) return;
    var pagePx = 297 * 96 / 25.4;
    var h = resume.scrollHeight;
    var pages = Math.max(1, Math.ceil((h - 3) / pagePx));
    if (pages <= 1) {
      var narrow = fitScale < 0.999 ? " · 收窄 " + Math.round(fitScale * 100) + "%" : "";
      badge.textContent = "1 页" + narrow;
      badge.classList.remove("warn");
      badge.title = narrow
        ? "内容偏多，已自动收窄字号放进一页；删掉几条就能回到正常字号"
        : "正好一页，可以直接导出";
    } else {
      badge.textContent = "约 " + pages + " 页";
      badge.classList.add("warn");
      badge.title = "已自动收窄到最小字号仍超过一页，建议删减内容或把密度切成「紧凑」";
    }
  }

  function fitPreview() {
    var holder = document.getElementById("holder");
    var scaler = document.getElementById("scaler");
    var resume = document.getElementById("resume");
    if (!holder || !scaler || !resume) return;
    var w = resume.offsetWidth || 794;
    var avail = holder.clientWidth - 44;
    if (avail <= 80) avail = holder.clientWidth - 24;
    var s = Math.min(1, avail / w);
    if (!isFinite(s) || s <= 0) s = 1;
    scaler.style.transformOrigin = "top left";
    scaler.style.transform = "scale(" + s + ")";
    scaler.style.width = w + "px";
    scaler.style.marginBottom = Math.round(resume.offsetHeight * (s - 1)) + "px";
  }

  /* ---------------- 事件 ---------------- */
  function afterStructuralChange() {
    renderEditor();
    renderResume();
    scheduleSave();
  }

  function addTracks() {
    var input = document.getElementById("track-input");
    if (!input) return;
    var changed = false;
    String(input.value || "").split(/[,，、;；|]+/).forEach(function (rawTag) {
      var t = rawTag.trim();
      if (!t) return;
      if (t.length > TRACK_LEN) t = t.slice(0, TRACK_LEN);
      if (state.basics.tracks.indexOf(t) >= 0) return;
      if (state.basics.tracks.length >= TRACK_MAX) return;
      state.basics.tracks.push(t);
      changed = true;
    });
    input.value = "";
    if (changed) afterStructuralChange();
  }

  function wire() {
    var editor = document.getElementById("editor");

    editor.addEventListener("input", function (ev) {
      var t = ev.target;
      if (!t || !t.dataset || !t.dataset.path) return;
      setByPath(state, t.dataset.path, t.value);
      if (t.dataset.path === "basics.name") {
        var head = document.querySelector(".r-name");
        if (head) head.textContent = t.value || "你的姓名";
      }
      renderResume();
      scheduleSave();
    });

    document.addEventListener("click", function (ev) {
      var btn = ev.target.closest ? ev.target.closest("[data-act]") : null;
      if (!btn) return;
      var act = btn.getAttribute("data-act");
      var key = btn.getAttribute("data-key");
      var idx = parseInt(btn.getAttribute("data-i"), 10);

      if (act === "add") {
        state[key].push(LIST_CFG[key].blank());
        afterStructuralChange();
        var cards = document.querySelectorAll("#editor .item-card");
        if (cards.length) cards[cards.length - 1].scrollIntoView({ block: "nearest" });
        return;
      }
      if (act === "del") {
        if (state[key].length <= 1) {
          state[key][0] = LIST_CFG[key].blank();
        } else {
          state[key].splice(idx, 1);
        }
        afterStructuralChange();
        return;
      }
      if (act === "up" && idx > 0) {
        var tmp = state[key][idx - 1];
        state[key][idx - 1] = state[key][idx];
        state[key][idx] = tmp;
        afterStructuralChange();
        return;
      }
      if (act === "down" && idx < state[key].length - 1) {
        var tmp2 = state[key][idx + 1];
        state[key][idx + 1] = state[key][idx];
        state[key][idx] = tmp2;
        afterStructuralChange();
        return;
      }
      if (act === "photo-pick") {
        var picker = document.createElement("input");
        picker.type = "file";
        picker.accept = "image/*";
        picker.addEventListener("change", function () {
          if (picker.files && picker.files[0]) handlePhoto(picker.files[0]);
        });
        picker.click();
        return;
      }
      if (act === "photo-del") {
        state.basics.photo = "";
        afterStructuralChange();
        return;
      }
      if (act === "track") {
        var track = btn.getAttribute("data-track");
        var at = state.basics.tracks.indexOf(track);
        if (at >= 0) state.basics.tracks.splice(at, 1);
        else state.basics.tracks.push(track);
        if (TRACKS.indexOf(track) < 0) {
          /* 自定义标签没有固定按钮，增删后要让编辑器重画 */
          afterStructuralChange();
          return;
        }
        btn.setAttribute("aria-pressed", at >= 0 ? "false" : "true");
        renderResume();
        scheduleSave();
        return;
      }
      if (act === "track-add") {
        addTracks();
        return;
      }
    });

    document.addEventListener("keydown", function (ev) {
      if (ev.key !== "Enter") return;
      var t = ev.target;
      if (!t || t.id !== "track-input") return;
      ev.preventDefault();
      addTracks();
    });

    document.getElementById("sel-density").addEventListener("change", function (ev) {
      state.meta.density = ev.target.value;
      applyChrome();
      renderResume();
      scheduleSave();
    });
    document.getElementById("sel-theme").addEventListener("change", function (ev) {
      state.meta.theme = ev.target.value;
      applyChrome();
      renderResume();
      scheduleSave();
    });

    document.getElementById("btn-pdf").addEventListener("click", printResume);

    document.getElementById("btn-sample").addEventListener("click", function () {
      if (anyContent() && !window.confirm("会用示例内容覆盖当前简历，确定吗？（当前内容若有价值，先「备份 JSON」）")) return;
      state = normalize(clone(SAMPLE));
      applyChrome();
      afterStructuralChange();
      saveNow();
    });

    document.getElementById("btn-clear").addEventListener("click", function () {
      if (!window.confirm("清空所有内容，从空白简历重新开始？")) return;
      var keepTheme = state.meta.theme, keepDensity = state.meta.density;
      state = emptyState();
      state.meta.theme = keepTheme;
      state.meta.density = keepDensity;
      applyChrome();
      afterStructuralChange();
      saveNow();
    });

    document.getElementById("btn-import").addEventListener("click", function () {
      document.getElementById("file-import").click();
    });
    document.getElementById("file-import").addEventListener("change", function (ev) {
      var file = ev.target.files && ev.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          state = normalize(JSON.parse(String(reader.result)));
          applyChrome();
          afterStructuralChange();
          saveNow();
        } catch (err) {
          window.alert("这个文件不是有效的简历 JSON，请选择用本页「备份 JSON」导出的文件。");
        }
        ev.target.value = "";
      };
      reader.readAsText(file, "utf-8");
    });

    document.getElementById("btn-export").addEventListener("click", function () {
      var name = (state.basics.name || "未命名").trim();
      var data = clone(state);
      data.meta = state.meta;
      var blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json;charset=utf-8" });
      var url = URL.createObjectURL(blob);
      var a = document.createElement("a");
      a.href = url;
      a.download = "简历数据-" + name + ".json";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    });

    window.addEventListener("resize", fitPreview);
    window.addEventListener("beforeprint", fitPreview);
    window.addEventListener("afterprint", fitPreview);
    if (window.ResizeObserver) {
      new ResizeObserver(function () { fitPreview(); }).observe(document.getElementById("holder"));
    }
    window.addEventListener("error", showError);
    window.addEventListener("unhandledrejection", function (ev) { showError(ev.reason); });
  }

  function showError(err) {
    var bar = document.getElementById("errorbar");
    if (!bar) return;
    var msg = err && err.message ? err.message : String(err || "未知脚本错误");
    bar.hidden = false;
    bar.textContent = "页面出错了：" + msg + "（内容仍保存在本地，可刷新重试）";
  }

  function printResume() {
    var name = (state.basics.name || "我的").trim();
    var prev = document.title;
    document.title = name + "-网络安全简历-暨安战队";
    fitPreview();
    window.print();
    setTimeout(function () { document.title = prev; }, 2000);
  }

  function handlePhoto(file) {
    if (!/^image\//.test(file.type)) {
      window.alert("请选择图片文件（jpg / png）。");
      return;
    }
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxW = 360, maxH = 480;
        var k = Math.min(maxW / img.width, maxH / img.height, 1);
        var cw = Math.max(1, Math.round(img.width * k));
        var ch = Math.max(1, Math.round(img.height * k));
        var canvas = document.createElement("canvas");
        canvas.width = cw;
        canvas.height = ch;
        canvas.getContext("2d").drawImage(img, 0, 0, cw, ch);
        state.basics.photo = canvas.toDataURL("image/jpeg", 0.82);
        afterStructuralChange();
        saveNow();
      };
      img.onerror = function () { window.alert("图片读取失败，换一张试试。"); };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  }

  function applyChrome() {
    document.documentElement.dataset.theme = state.meta.theme;
    document.documentElement.dataset.density = state.meta.density;
    var d = document.getElementById("sel-density");
    var t = document.getElementById("sel-theme");
    if (d) d.value = state.meta.density;
    if (t) t.value = state.meta.theme;
  }

  /* ---------------- 启动 ---------------- */
  state = load();
  // ?demo=1 只把示例载入内存用于预览，不写入本地存档，避免覆盖自己的内容
  if (/[?&]demo=1/.test(window.location.search)) {
    state = normalize(clone(SAMPLE));
  }
  applyChrome();
  renderEditor();
  renderResume();
  wire();
  setSaveState(storageOK ? "自动保存已开启 · 刷新不丢" : "浏览器禁用了本地存储，请定期「备份 JSON」", !storageOK);
})();
