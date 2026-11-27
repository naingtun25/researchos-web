"use client";

import React, { useEffect, useState } from "react";
import {
  BookOpen,
  Bot,
  Check,
  Copy,
  Download,
  ExternalLink,
  FileText,
  Globe,
  LayoutDashboard,
  Lock,
  Newspaper,
  RefreshCw,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from "lucide-react";

type Tab = "dashboard" | "chat" | "papers" | "news" | "library";

interface ChatMessage {
  role: "user" | "assistant";
  content: string;
  model?: string;
}

interface Paper {
  id: string;
  title: string;
  authorsApa: string;
  year: number | string;
  venue: string;
  doi: string;
  citedByCount: number;
  oaUrl: string;
  apa7: string;
  abstract: string;
}

interface NewsItem {
  category: string;
  burmese: string;
  title: string;
  source: string;
  pubDate: string;
  link: string;
}

interface DocItem {
  file: string;
  title: string;
  content: string;
}

const SPECIALISTS = [
  { id: "coordinator", label: "✨ ASTRA Coordinator", desc: "PhD research planning & synthesis" },
  { id: "literature", label: "📚 Literature & Theory", desc: "Critical reviews, gaps & APA 7" },
  { id: "policy", label: "🏛️ Policy & Myanmar", desc: "NPF/MSF/ACF/IAD & info disorder" },
  { id: "critic", label: "✍️ Writing & Reviewer 2", desc: "Adversarial peer review & editing" },
];

const QUICK_PROMPTS = [
  "2021–2026 မြန်မာပြည်က သတင်းတု/သတင်းမှား နဲ့ မီဒီယာဖိနှိပ်မှုအကြောင်း PhD research gap ၅ ခု ထုတ်ပေးပါ",
  "Compare Narrative Policy Framework (NPF) and Multiple Streams Framework (MSF) for analyzing digital authoritarianism",
  "Design a convergent mixed-methods research methodology for studying social media disinformation in Myanmar",
];

const DOMAINS = [
  "Public Policy & Governance",
  "Myanmar Politics (2021–2026)",
  "Disinformation & Information Disorder",
  "Media Repression & Censorship",
  "Digital Authoritarianism",
  "AI & Emerging Tech Policy",
  "Migration & Human Security",
  "Southeast Asian Studies",
];

export default function ResearchOSPage() {
  const [activeTab, setActiveTab] = useState<Tab>("dashboard");
  const [passcodeRequired, setPasscodeRequired] = useState(false);
  const [unlocked, setUnlocked] = useState(true);
  const [passcode, setPasscode] = useState("");
  const [authError, setAuthError] = useState("");

  // Chat state
  const [specialist, setSpecialist] = useState("coordinator");
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      role: "assistant",
      content:
        "မင်္ဂလာပါ! Welcome to **ResearchOS**. I'm **ASTRA**, your PhD research & policy intelligence assistant.\n\nChoose a specialist mode above, search real peer-reviewed papers in **Academic Papers**, or pull live **Myanmar & SEA News** to analyze together.",
    },
  ]);
  const [input, setInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);

  // Papers state
  const [paperQuery, setPaperQuery] = useState("Myanmar disinformation media repression");
  const [fromYear, setFromYear] = useState("2021");
  const [paperSort, setPaperSort] = useState("relevance_score:desc");
  const [papers, setPapers] = useState<Paper[]>([]);
  const [papersLoading, setPapersLoading] = useState(false);
  const [papersError, setPapersError] = useState("");
  const [expandedPaper, setExpandedPaper] = useState<string | null>(null);

  // News state
  const [news, setNews] = useState<NewsItem[]>([]);
  const [newsLoading, setNewsLoading] = useState(false);
  const [newsCategory, setNewsCategory] = useState("ALL");

  // Library state
  const [templates, setTemplates] = useState<DocItem[]>([]);
  const [briefings, setBriefings] = useState<DocItem[]>([]);
  const [selectedDoc, setSelectedDoc] = useState<DocItem | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/auth")
      .then((r) => r.json())
      .then((d) => {
        if (d.passcodeRequired) {
          const saved = sessionStorage.getItem("researchos_passcode") || "";
          setPasscodeRequired(true);
          if (saved) {
            setPasscode(saved);
            setUnlocked(true);
          } else {
            setUnlocked(false);
          }
        }
      })
      .catch(() => {});

    fetch("/api/library")
      .then((r) => r.json())
      .then((d) => {
        setTemplates(d.templates || []);
        setBriefings(d.briefings || []);
        if (d.briefings?.length) setSelectedDoc(d.briefings[0]);
        else if (d.templates?.length) setSelectedDoc(d.templates[0]);
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (activeTab === "papers" && papers.length === 0 && !papersLoading) {
      loadPapers();
    }
    if (activeTab === "news" && news.length === 0 && !newsLoading) {
      loadNews();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeTab]);

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setAuthError("");
    const res = await fetch("/api/auth", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ passcode }),
    });
    if (res.ok) {
      sessionStorage.setItem("researchos_passcode", passcode);
      setUnlocked(true);
    } else {
      setAuthError("Passcode မမှန်ပါ — ပြန်စစ်ကြည့်ပါ။");
    }
  }

  async function sendChat(customText?: string, customSpecialist?: string) {
    const text = (customText ?? input).trim();
    if (!text || chatLoading) return;
    const activeSpec = customSpecialist || specialist;
    if (customSpecialist) setSpecialist(customSpecialist);
    const nextMessages: ChatMessage[] = [...messages, { role: "user", content: text }];
    setMessages(nextMessages);
    setInput("");
    setChatLoading(true);
    try {
      const res = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(passcode ? { "x-researchos-passcode": passcode } : {}),
        },
        body: JSON.stringify({ messages: nextMessages.slice(-10), specialist: activeSpec }),
      });
      const data = await res.json();
      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: `⚠️ ${data.error || "Request failed"}` },
        ]);
      } else {
        setMessages((m) => [
          ...m,
          { role: "assistant", content: data.reply, model: data.model },
        ]);
      }
    } catch {
      setMessages((m) => [
        ...m,
        { role: "assistant", content: "⚠️ Network error reaching /api/chat." },
      ]);
    } finally {
      setChatLoading(false);
    }
  }

  async function loadPapers(e?: React.FormEvent) {
    if (e) e.preventDefault();
    setPapersLoading(true);
    setPapersError("");
    try {
      const params = new URLSearchParams({
        q: paperQuery,
        fromYear,
        sort: paperSort,
        limit: "15",
      });
      const res = await fetch(`/api/papers?${params.toString()}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Search failed");
      setPapers(data.papers || []);
    } catch (err) {
      setPapersError(err instanceof Error ? err.message : "Failed to load papers");
    } finally {
      setPapersLoading(false);
    }
  }

  async function loadNews() {
    setNewsLoading(true);
    try {
      const res = await fetch("/api/news");
      const data = await res.json();
      setNews(data.items || []);
    } finally {
      setNewsLoading(false);
    }
  }

  function copyText(text: string, id: string) {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1800);
  }

  function downloadMarkdown(filename: string, content: string) {
    const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  }

  function exportPaperMarkdown(p: Paper) {
    const md = `---
title: "${p.title.replace(/"/g, "'")}"
type: paper
year: ${p.year}
doi: "${p.doi}"
verified_citation: true
source: OpenAlex
tags: [literature, openalex]
---

# ${p.title}

## APA 7 Citation
> ${p.apa7}

- **Venue:** ${p.venue || "—"}
- **Citations:** ${p.citedByCount}
- **Open Access PDF:** ${p.oaUrl || "—"}

## Abstract
${p.abstract || "*(Not indexed in OpenAlex)*"}
`;
    const safeName = p.title.replace(/[^a-zA-Z0-9]+/g, "-").slice(0, 50) + ".md";
    downloadMarkdown(safeName, md);
  }

  function analyzeNewsItem(item: NewsItem) {
    setActiveTab("chat");
    sendChat(
      `Analyze this news headline in bilingual Burmese + English (မြန်မာ + English), noting verified facts vs. claims needing verification and policy/research implications:\n\nTitle: ${item.title}\nSource: ${item.source}\nDate: ${item.pubDate}\nLink: ${item.link}`,
      "policy"
    );
  }

  if (passcodeRequired && !unlocked) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <form
          onSubmit={handleUnlock}
          className="glass-card rounded-2xl p-8 w-full max-w-md space-y-5 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-indigo-500/20 border border-indigo-400/30 text-indigo-300">
              <Lock className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-white">ResearchOS Access</h1>
              <p className="text-xs text-slate-400">Enter shared passcode to continue</p>
            </div>
          </div>
          <input
            type="password"
            value={passcode}
            onChange={(e) => setPasscode(e.target.value)}
            placeholder="Enter passcode..."
            className="w-full rounded-xl bg-slate-900/80 border border-slate-700 px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-400"
          />
          {authError && <p className="text-xs text-rose-400">{authError}</p>}
          <button
            type="submit"
            className="w-full py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white text-sm font-medium transition cursor-pointer"
          >
            Unlock ResearchOS
          </button>
        </form>
      </div>
    );
  }

  const newsCategories = ["ALL", ...Array.from(new Set(news.map((n) => n.category)))];
  const filteredNews =
    newsCategory === "ALL" ? news : news.filter((n) => n.category === newsCategory);

  const navItems: Array<{ id: Tab; label: string; icon: React.ReactNode }> = [
    { id: "dashboard", label: "Dashboard", icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: "chat", label: "AI Assistant", icon: <Bot className="w-4 h-4" /> },
    { id: "papers", label: "Papers (OpenAlex)", icon: <BookOpen className="w-4 h-4" /> },
    { id: "news", label: "News Intel", icon: <Newspaper className="w-4 h-4" /> },
    { id: "library", label: "Vault & Templates", icon: <FileText className="w-4 h-4" /> },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Sidebar */}
      <aside className="w-full md:w-64 md:min-h-screen border-b md:border-b-0 md:border-r border-slate-800/80 bg-slate-950/70 backdrop-blur-xl p-4 flex flex-col justify-between">
        <div>
          <div className="flex items-center gap-3 px-2 py-2 mb-5">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-500 to-violet-600 flex items-center justify-center shadow-lg shadow-indigo-500/20">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="font-semibold text-white tracking-tight leading-tight">
                ResearchOS
              </div>
              <div className="text-[11px] text-slate-400">PhD Intelligence Studio</div>
            </div>
          </div>

          <nav className="flex md:flex-col gap-1.5 overflow-x-auto pb-1 md:pb-0">
            {navItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium whitespace-nowrap transition cursor-pointer ${
                  activeTab === item.id
                    ? "bg-indigo-500/20 text-indigo-200 border border-indigo-400/30"
                    : "text-slate-400 hover:text-slate-200 hover:bg-slate-800/50 border border-transparent"
                }`}
              >
                {item.icon}
                {item.label}
              </button>
            ))}
          </nav>
        </div>

        <div className="hidden md:block pt-4 border-t border-slate-800/80 space-y-2">
          <div className="flex items-center gap-2 text-xs text-emerald-400 px-2">
            <ShieldCheck className="w-4 h-4" />
            <span>Zero-Fabrication Citations</span>
          </div>
          <p className="text-[11px] text-slate-500 px-2 leading-relaxed">
            Connected to OpenAlex API, Public RSS Feeds & ResearchOS Obsidian Vault Templates.
          </p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 max-w-6xl w-full mx-auto">
        {/* DASHBOARD TAB */}
        {activeTab === "dashboard" && (
          <div className="space-y-6">
            <div className="glass-card rounded-2xl p-6 md:p-8">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/15 border border-indigo-400/30 text-indigo-300 text-xs mb-4">
                <Sparkles className="w-3.5 h-3.5" />
                PhD Academic Research & Policy Operating System
              </div>
              <h1 className="text-2xl md:text-3xl font-bold text-white tracking-tight">
                ResearchOS Web Workspace
              </h1>
              <p className="text-slate-300 text-sm md:text-base mt-2 max-w-2xl leading-relaxed">
                မြန်မာ့နိုင်ငံရေး၊ သတင်းတု/သတင်းမှား၊ မီဒီယာဖိနှိပ်မှု (2021–2026) နဲ့ Public Policy သုတေသနများအတွက် AI Research Assistant, OpenAlex Real Paper Search, Live RSS News Intelligence နဲ့ Obsidian PhD Templates များကို တစ်နေရာတည်းမှာ အသုံးပြုနိုင်ပါတယ်။
              </p>

              <div className="flex flex-wrap gap-2 mt-5">
                {DOMAINS.map((d) => (
                  <span
                    key={d}
                    className="px-2.5 py-1 rounded-lg bg-slate-800/70 border border-slate-700/60 text-xs text-slate-300"
                  >
                    {d}
                  </span>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                onClick={() => setActiveTab("chat")}
                className="glass-card rounded-2xl p-5 text-left hover:border-indigo-400/40 transition group cursor-pointer"
              >
                <Bot className="w-6 h-6 text-indigo-400 mb-3 group-hover:scale-110 transition" />
                <h2 className="font-semibold text-white">AI Specialists</h2>
                <p className="text-xs text-slate-400 mt-1">
                  ASTRA, Literature, Policy/Myanmar & Reviewer 2 critique modes.
                </p>
              </button>

              <button
                onClick={() => setActiveTab("papers")}
                className="glass-card rounded-2xl p-5 text-left hover:border-emerald-400/40 transition group cursor-pointer"
              >
                <BookOpen className="w-6 h-6 text-emerald-400 mb-3 group-hover:scale-110 transition" />
                <h2 className="font-semibold text-white">Verified Papers</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Live OpenAlex search (2021–2026) with real DOIs & APA 7 export.
                </p>
              </button>

              <button
                onClick={() => setActiveTab("news")}
                className="glass-card rounded-2xl p-5 text-left hover:border-amber-400/40 transition group cursor-pointer"
              >
                <Newspaper className="w-6 h-6 text-amber-400 mb-3 group-hover:scale-110 transition" />
                <h2 className="font-semibold text-white">News Intelligence</h2>
                <p className="text-xs text-slate-400 mt-1">
                  Deduplicated Myanmar & SEA RSS feeds with 1-click AI analysis.
                </p>
              </button>

              <button
                onClick={() => setActiveTab("library")}
                className="glass-card rounded-2xl p-5 text-left hover:border-violet-400/40 transition group cursor-pointer"
              >
                <FileText className="w-6 h-6 text-violet-400 mb-3 group-hover:scale-110 transition" />
                <h2 className="font-semibold text-white">Vault & Templates</h2>
                <p className="text-xs text-slate-400 mt-1">
                  {briefings.length} Shared Briefings · {templates.length} PhD Obsidian Templates.
                </p>
              </button>
            </div>
          </div>
        )}

        {/* CHAT TAB */}
        {activeTab === "chat" && (
          <div className="flex flex-col h-[calc(100vh-7rem)] md:h-[calc(100vh-4rem)] space-y-4">
            <div className="flex flex-wrap gap-2">
              {SPECIALISTS.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setSpecialist(s.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
                    specialist === s.id
                      ? "bg-indigo-600 text-white shadow-lg shadow-indigo-500/20"
                      : "glass-card text-slate-300 hover:border-slate-600"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>

            <div className="flex-1 glass-card rounded-2xl p-4 md:p-5 overflow-y-auto space-y-4">
              {messages.map((m, idx) => (
                <div
                  key={idx}
                  className={`flex ${m.role === "user" ? "justify-end" : "justify-start"}`}
                >
                  <div
                    className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed whitespace-pre-wrap ${
                      m.role === "user"
                        ? "bg-indigo-600 text-white"
                        : "bg-slate-900/90 border border-slate-800 text-slate-200"
                    }`}
                  >
                    <div>{m.content}</div>
                    {m.role === "assistant" && (
                      <div className="flex items-center justify-between gap-3 mt-2 pt-2 border-t border-slate-800/80 text-[11px] text-slate-500">
                        <span>{m.model ? `Model: ${m.model}` : "ASTRA"}</span>
                        <button
                          onClick={() => copyText(m.content, `msg-${idx}`)}
                          className="inline-flex items-center gap-1 hover:text-slate-300 cursor-pointer"
                        >
                          {copiedId === `msg-${idx}` ? (
                            <Check className="w-3 h-3 text-emerald-400" />
                          ) : (
                            <Copy className="w-3 h-3" />
                          )}
                          Copy
                        </button>
                      </div>
                    )}
                  </div>
                </div>
              ))}
              {chatLoading && (
                <div className="text-xs text-indigo-300 animate-pulse px-2">
                  Analyzing with ResearchOS specialist...
                </div>
              )}
            </div>

            {messages.length <= 2 && (
              <div className="flex flex-wrap gap-2">
                {QUICK_PROMPTS.map((q, i) => (
                  <button
                    key={i}
                    onClick={() => sendChat(q)}
                    className="text-xs text-left px-3 py-2 rounded-xl bg-slate-900/80 border border-slate-800 hover:border-indigo-500/40 text-slate-300 transition cursor-pointer"
                  >
                    {q}
                  </button>
                ))}
              </div>
            )}

            <form
              onSubmit={(e) => {
                e.preventDefault();
                sendChat();
              }}
              className="flex gap-2"
            >
              <input
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="မေးချင်တာ ရေးပါ (မြန်မာ / English)..."
                className="flex-1 rounded-xl bg-slate-900/90 border border-slate-700/80 px-4 py-3 text-sm text-white focus:outline-none focus:border-indigo-400"
              />
              <button
                type="submit"
                disabled={chatLoading}
                className="px-5 py-3 rounded-xl bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white text-sm font-medium inline-flex items-center gap-2 transition cursor-pointer"
              >
                <Send className="w-4 h-4" />
                Send
              </button>
            </form>
          </div>
        )}

        {/* PAPERS TAB */}
        {activeTab === "papers" && (
          <div className="space-y-5">
            <form onSubmit={loadPapers} className="glass-card rounded-2xl p-4 space-y-3">
              <div className="flex flex-col md:flex-row gap-3">
                <div className="flex-1 relative">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                  <input
                    value={paperQuery}
                    onChange={(e) => setPaperQuery(e.target.value)}
                    placeholder="Search OpenAlex peer-reviewed papers..."
                    className="w-full rounded-xl bg-slate-900/90 border border-slate-700 pl-10 pr-4 py-2.5 text-sm text-white focus:outline-none focus:border-indigo-400"
                  />
                </div>
                <select
                  value={fromYear}
                  onChange={(e) => setFromYear(e.target.value)}
                  className="rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2.5 text-sm text-slate-200"
                >
                  <option value="2021">From 2021</option>
                  <option value="2023">From 2023</option>
                  <option value="2024">From 2024</option>
                  <option value="2015">From 2015</option>
                </select>
                <select
                  value={paperSort}
                  onChange={(e) => setPaperSort(e.target.value)}
                  className="rounded-xl bg-slate-900/90 border border-slate-700 px-3 py-2.5 text-sm text-slate-200"
                >
                  <option value="relevance_score:desc">Most Relevant</option>
                  <option value="cited_by_count:desc">Most Cited</option>
                  <option value="publication_date:desc">Newest First</option>
                </select>
                <button
                  type="submit"
                  disabled={papersLoading}
                  className="px-5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-sm font-medium transition cursor-pointer"
                >
                  {papersLoading ? "Searching..." : "Search"}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Powered by live OpenAlex API — every DOI, author, and citation count is verified (zero hallucination).
              </p>
            </form>

            {papersError && (
              <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
                {papersError}
              </div>
            )}

            <div className="space-y-3">
              {papers.map((p) => (
                <div key={p.id} className="glass-card rounded-2xl p-5 space-y-2.5">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h3 className="font-semibold text-white text-base leading-snug">{p.title}</h3>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs shrink-0">
                      {p.citedByCount} citations
                    </span>
                  </div>
                  <p className="text-xs text-slate-400">
                    {p.authorsApa} ({p.year}){p.venue ? ` · ${p.venue}` : ""}
                  </p>

                  {p.abstract && (
                    <div>
                      <p
                        className={`text-xs text-slate-300 leading-relaxed ${
                          expandedPaper === p.id ? "" : "line-clamp-3"
                        }`}
                      >
                        {p.abstract}
                      </p>
                      <button
                        onClick={() => setExpandedPaper(expandedPaper === p.id ? null : p.id)}
                        className="text-[11px] text-indigo-400 hover:text-indigo-300 mt-1 cursor-pointer"
                      >
                        {expandedPaper === p.id ? "Show less" : "Read full abstract"}
                      </button>
                    </div>
                  )}

                  <div className="flex flex-wrap gap-2 pt-2">
                    <button
                      onClick={() => copyText(p.apa7, `apa-${p.id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      {copiedId === `apa-${p.id}` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                      Copy APA 7
                    </button>
                    <button
                      onClick={() => exportPaperMarkdown(p)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                    >
                      <Download className="w-3.5 h-3.5" />
                      Obsidian .md
                    </button>
                    {p.doi && (
                      <a
                        href={p.doi}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/20 hover:bg-indigo-500/30 border border-indigo-400/30 text-xs text-indigo-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        DOI
                      </a>
                    )}
                    {p.oaUrl && (
                      <a
                        href={p.oaUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/30 text-xs text-emerald-200"
                      >
                        <Globe className="w-3.5 h-3.5" />
                        Open Access PDF
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* NEWS TAB */}
        {activeTab === "news" && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap gap-2">
                {newsCategories.map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setNewsCategory(cat)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      newsCategory === cat
                        ? "bg-amber-500/20 border border-amber-400/40 text-amber-200"
                        : "glass-card text-slate-300 hover:border-slate-600"
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <button
                onClick={loadNews}
                disabled={newsLoading}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${newsLoading ? "animate-spin" : ""}`} />
                Refresh Feeds
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredNews.map((item, idx) => (
                <div key={idx} className="glass-card rounded-2xl p-4 flex flex-col justify-between gap-3">
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-[11px] text-amber-300/90">
                      <span>{item.burmese}</span>
                      <span className="text-slate-500">{item.source}</span>
                    </div>
                    <h3 className="text-sm font-medium text-white leading-snug">{item.title}</h3>
                    <p className="text-[11px] text-slate-500">{item.pubDate}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-2 border-t border-slate-800/80">
                    <button
                      onClick={() => analyzeNewsItem(item)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs text-white cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Analyze (MM+EN)
                    </button>
                    {item.link && (
                      <a
                        href={item.link}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        Source
                      </a>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* VAULT & TEMPLATES TAB */}
        {activeTab === "library" && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <div className="space-y-4">
              {briefings.length > 0 && (
                <div className="glass-card rounded-2xl p-4 space-y-2">
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-amber-300 px-1">
                    Shared Briefings ({briefings.length})
                  </h2>
                  {briefings.map((b) => (
                    <button
                      key={b.file}
                      onClick={() => setSelectedDoc(b)}
                      className={`w-full text-left px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                        selectedDoc?.file === b.file
                          ? "bg-indigo-500/20 text-indigo-200 border border-indigo-400/30"
                          : "text-slate-300 hover:bg-slate-800/60"
                      }`}
                    >
                      {b.title}
                    </button>
                  ))}
                </div>
              )}

              <div className="glass-card rounded-2xl p-4 space-y-1.5">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-violet-300 px-1 mb-2">
                  Obsidian PhD Templates ({templates.length})
                </h2>
                {templates.map((t) => (
                  <button
                    key={t.file}
                    onClick={() => setSelectedDoc(t)}
                    className={`w-full text-left px-3 py-2 rounded-xl text-xs transition cursor-pointer ${
                      selectedDoc?.file === t.file
                        ? "bg-indigo-500/20 text-indigo-200 border border-indigo-400/30"
                        : "text-slate-300 hover:bg-slate-800/60"
                    }`}
                  >
                    {t.file.replace(/\.md$/, "")}
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 glass-card rounded-2xl p-5 flex flex-col">
              {selectedDoc ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-4 border-b border-slate-800">
                    <div>
                      <h2 className="font-semibold text-white">{selectedDoc.title}</h2>
                      <p className="text-xs text-slate-400">{selectedDoc.file}</p>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => copyText(selectedDoc.content, selectedDoc.file)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-xs text-slate-200 cursor-pointer"
                      >
                        {copiedId === selectedDoc.file ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3.5 h-3.5" />
                        )}
                        Copy Markdown
                      </button>
                      <button
                        onClick={() => downloadMarkdown(selectedDoc.file, selectedDoc.content)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-500 text-xs text-white cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        Download .md
                      </button>
                    </div>
                  </div>
                  <pre className="text-xs text-slate-300 whitespace-pre-wrap font-mono leading-relaxed overflow-y-auto max-h-[65vh]">
                    {selectedDoc.content}
                  </pre>
                </>
              ) : (
                <p className="text-sm text-slate-400">Select a briefing or template to view.</p>
              )}
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
