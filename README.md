# ALCYD-for-Jira

> **Local-First AI Orchestration Inside Jira.** No cloud. No API keys. No vendor lock-in. Your data, your models, your rules.

## 🐟 What is ALCYD?

ALCYD (Adaptive Local Cognitive Yield Director) is a **local-first, multi-agent AI orchestration system** that runs entirely on your own hardware. It brings the power of Large Language Models (LLMs) directly into Jira — without sending a single byte of your data to external AI providers.

### The Problem We Solve

Enterprise AI tools force you to choose between two bad options:
- **Cloud AI** (ChatGPT, Claude, etc.): Fast, but your data leaves your infrastructure. Quotas, filters, subscriptions, and vendor lock-in.
- **Manual triage**: Secure, but slow, expensive, and doesn't scale.

**ALCYD offers a third way: Local AI that thinks like the cloud, but lives on your machine.**

## 🚀 What ALCYD-for-Jira Does

ALCYD-for-Jira is a Forge app that embeds a local AI intelligence panel directly into every Jira ticket. It automatically classifies tickets, suggests assignees, and extracts context using a 3-stage local LLM cascade (3B filter -> 7B analysis -> 14B extraction).

## 🏗️ Architecture

Jira UI -> Forge App -> Ollama (Local LLM) -> SQLite (Trion Database)

## 📦 Repository Structure

- `forge-app/` : Atlassian Forge app (TypeScript)
- `n8n-workflows/` : Workflows JSON (Ollama Cascade)
- `sql/` : Scripts de base de données (SQLite Trion)
- `scripts/` : Pipeline Python autonome

## 🛠️ Local Setup

1. `git clone ...`
2. `cd forge-app && npm install`
3. `forge login && forge deploy`

## 🔒 Privacy & Security

Zero Cloud AI. Zero Data Leak. Zero Secrets in Code. Human-in-the-Loop. Open Source (Apache 2.0).

## 🏆 Codegeist 2026

First local-first AI Forge app. Production-grade architecture. Real privacy.

---
**Built with 🔥 by ALCYD Empire | 2026**