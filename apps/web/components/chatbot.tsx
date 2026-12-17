"use client"

import { useState, useRef, useEffect } from "react"
import { usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import {
  MessageCircle,
  X,
  Send,
  Loader2,
  Dumbbell,
  Sparkles,
  RotateCcw,
} from "lucide-react"
import { useI18n } from "@/components/providers/language-provider"
import { getCurrentUser, type UserProfile } from "@/lib/user-store"
import { useUserProfile } from "@/hooks/useUsers"
import { ChatMarkdown } from "@/components/chat-markdown"

const chatStyles = `
  .chatbot-messages::-webkit-scrollbar {
    display: none;
  }
  .chatbot-messages {
    -ms-overflow-style: none;
    scrollbar-width: none;
  }

  @keyframes chatbot-dot {
    0%, 80%, 100% {
      transform: translateY(0);
      opacity: 0.35;
    }
    40% {
      transform: translateY(-4px);
      opacity: 1;
    }
  }
  .chatbot-typing span {
    display: inline-block;
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: currentColor;
    animation: chatbot-dot 1.1s infinite ease-in-out;
  }
  .chatbot-typing span:nth-child(2) {
    animation-delay: 0.15s;
  }
  .chatbot-typing span:nth-child(3) {
    animation-delay: 0.3s;
  }
  @media (prefers-reduced-motion: reduce) {
    .chatbot-typing span {
      animation: none;
      opacity: 0.7;
    }
  }
`

// Webhook N8N của chatbot — cấu hình qua `NEXT_PUBLIC_CHATBOT_WEBHOOK_URL`.
// - Dev: gọi n8n local qua webhook production (`/webhook/...`, không phải
//   `/webhook-test/...` vì đường test chỉ sống khi bấm "Listen" trong editor).
// - Production: n8n chạy trên máy dev nên web phải đi qua tunnel công khai
//   (ngrok static domain) mới gọi được.
const CHATBOT_WEBHOOK_URL =
  process.env.NEXT_PUBLIC_CHATBOT_WEBHOOK_URL?.trim() ||
  (process.env.NODE_ENV === "development"
    ? "http://localhost:5678/webhook/chatbot2"
    : "https://samiyah-explainable-polly.ngrok-free.dev/webhook/chatbot2")

interface Message {
  id: string
  text: string
  sender: "user" | "bot"
  timestamp: Date
}

// Tính tuổi từ ngày sinh (ISO string) để gửi kèm cho chatbot
function calcAge(dateOfBirth?: string): number | undefined {
  if (!dateOfBirth) return undefined
  const dob = new Date(dateOfBirth)
  if (Number.isNaN(dob.getTime())) return undefined

  const now = new Date()
  let age = now.getFullYear() - dob.getFullYear()
  const monthDiff = now.getMonth() - dob.getMonth()
  if (monthDiff < 0 || (monthDiff === 0 && now.getDate() < dob.getDate())) {
    age -= 1
  }
  return age >= 0 ? age : undefined
}

/**
 * Khoá hội thoại cho memory của n8n.
 * - Đã đăng nhập: dùng user id để giữ ngữ cảnh qua các trang.
 * - Khách: mỗi trình duyệt một khoá riêng (lưu localStorage) để không lẫn
 *   lịch sử chat giữa những người dùng khác nhau.
 */
function getChatSessionId(userId?: string): string {
  if (userId) return userId
  if (typeof window === "undefined") return "fitvision-guest"

  const key = "fitvision_chat_session"
  let id = localStorage.getItem(key)
  if (!id) {
    id = `guest-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`
    localStorage.setItem(key, id)
  }
  return id
}

export function ChatBot() {
  const { t, locale } = useI18n()
  const pathname = usePathname()
  const [isOpen, setIsOpen] = useState(false)
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [user, setUser] = useState<UserProfile | null>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  const dateLocale = locale === "vi" ? "vi-VN" : "en-US"

  // Chỉ lấy user ở client để tránh lệch hydration
  useEffect(() => {
    setUser(getCurrentUser())
  }, [])

  // Hồ sơ chi tiết (chiều cao, cân nặng, mục tiêu...) chỉ tải khi đã đăng nhập
  const { data: profile } = useUserProfile(Boolean(user))

  useEffect(() => {
    const style = document.createElement("style")
    style.textContent = chatStyles
    document.head.appendChild(style)

    return () => {
      document.head.removeChild(style)
    }
  }, [])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [messages, isLoading])

  // Đóng bằng Escape và tự focus ô nhập khi mở
  useEffect(() => {
    if (!isOpen) return

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    const focusTimer = window.setTimeout(() => inputRef.current?.focus(), 120)

    return () => {
      window.removeEventListener("keydown", onKeyDown)
      window.clearTimeout(focusTimer)
    }
  }, [isOpen])

  const sendMessage = async (raw?: string) => {
    const text = (raw ?? input).trim()
    if (!text || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      text,
      sender: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)

    try {
      // Thông tin user gửi kèm để chatbot cá nhân hoá câu trả lời
      const userInfo = user
        ? {
            id: user.id,
            name: profile?.fullName || profile?.name || user.name,
            email: profile?.email || user.email,
            role: user.role || (user.isAdmin ? "admin" : "user"),
            dateOfBirth: profile?.dateOfBirth,
            age: calcAge(profile?.dateOfBirth),
            height: profile?.height ?? user.height,
            weight: profile?.weight ?? user.weight,
            fitnessLevel: profile?.fitnessLevel || user.fitnessLevel,
            fitnessGoal: profile?.fitnessGoal || user.fitnessGoal,
            avatarUrl: profile?.avatarUrl,
          }
        : null

      // Call N8N webhook endpoint
      const response = await fetch(CHATBOT_WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          sessionId: getChatSessionId(user?.id),
          locale,
          timestamp: new Date().toISOString(),
          user: userInfo,
        }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response from chatbot")
      }

      const data = await response.json()

      const botMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: data.response || data.message || t("chatbot.fallback"),
        sender: "bot",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, botMessage])
    } catch (error) {
      console.error("[Chatbot]", error)

      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        text: t("chatbot.error"),
        sender: "bot",
        timestamp: new Date(),
      }

      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void sendMessage()
  }

  const suggestions = [
    t("chatbot.suggestion1"),
    t("chatbot.suggestion2"),
    t("chatbot.suggestion3"),
  ]

  // Chatbot là công cụ cho học viên; ẩn ở admin (che bảng) và ở các luồng
  // tập trung như đăng nhập/đăng ký/hoàn thiện hồ sơ, nơi bong bóng nổi
  // đè lên nút chính ở màn hình 390px.
  const hiddenChatPrefixes = ["/admin", "/login", "/signup", "/create-profile"];
  if (
    pathname &&
    hiddenChatPrefixes.some((prefix) => pathname.startsWith(prefix))
  )
    return null

  return (
    <>
      {/* Floating launcher */}
      {!isOpen && (
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          aria-label={t("chatbot.open")}
          title={t("chatbot.open")}
          className="group fixed bottom-6 right-6 z-40 flex h-16 w-16 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-glow transition-transform duration-200 hover:scale-105 active:scale-95"
        >
          <span
            aria-hidden
            className="absolute inset-0 rounded-full ring-1 ring-primary/40"
          />
          <span className="absolute -right-0.5 -top-0.5 flex h-4 w-4">
            <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-accent opacity-70" />
            <span className="relative inline-flex h-4 w-4 rounded-full bg-accent ring-2 ring-background" />
          </span>
          <MessageCircle className="h-7 w-7 transition-transform duration-200 group-hover:-rotate-6" />
        </button>
      )}

      {/* Chat panel */}
      {isOpen && (
        <section
          role="dialog"
          aria-label={t("chatbot.title")}
          className="animate-fade-up fixed inset-x-2 bottom-2 top-[calc(var(--header-height)+0.5rem)] z-40 flex flex-col overflow-hidden rounded-3xl border border-border/80 bg-card shadow-2xl sm:inset-x-auto sm:bottom-6 sm:right-6 sm:top-auto sm:h-[640px] sm:w-[400px]"
        >
          {/* Header */}
          <header className="relative overflow-hidden border-b border-border/70 px-4 py-3.5">
            <div
              aria-hidden
              className="pointer-events-none absolute -right-10 -top-16 h-40 w-40 rounded-full bg-primary/20 blur-3xl"
            />
            <div
              aria-hidden
              className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-accent/15 blur-3xl"
            />
            <div className="relative flex items-center gap-3">
              <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-primary/15 ring-1 ring-primary/30">
                <Dumbbell className="h-5 w-5 text-primary-strong" />
                <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full bg-primary ring-2 ring-card" />
              </div>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-sm font-semibold">
                  {t("chatbot.title")}
                </h3>
                <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
                  <span className="h-1.5 w-1.5 animate-pulse-soft rounded-full bg-primary" />
                  {t("chatbot.status")}
                </p>
              </div>
              <div className="flex items-center gap-1">
                {messages.length > 0 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={() => setMessages([])}
                    disabled={isLoading}
                    aria-label={t("chatbot.clear")}
                    title={t("chatbot.clear")}
                  >
                    <RotateCcw className="h-4 w-4" />
                  </Button>
                )}
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setIsOpen(false)}
                  aria-label={t("chatbot.close")}
                  title={t("chatbot.close")}
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </header>

          {/* Messages */}
          <div
            className="chatbot-messages relative flex-1 overflow-y-auto px-4 py-4"
            aria-live="polite"
          >
            {messages.length === 0 && !isLoading && (
              <div className="flex h-full flex-col items-center justify-center gap-5 text-center">
                <div className="relative">
                  <div
                    aria-hidden
                    className="absolute inset-0 rounded-3xl bg-primary/20 blur-2xl"
                  />
                  <div className="relative flex h-16 w-16 items-center justify-center rounded-3xl bg-primary/15 ring-1 ring-primary/30">
                    <Dumbbell className="h-7 w-7 text-primary-strong" />
                  </div>
                </div>

                <div className="space-y-1">
                  <p className="text-sm font-medium">{t("chatbot.greeting")}</p>
                  <p className="text-xs text-muted-foreground">
                    {t("chatbot.subtitle")}
                  </p>
                </div>

                <div className="w-full space-y-2">
                  <p className="flex items-center justify-center gap-1.5 text-xs uppercase tracking-wider text-muted-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-primary-strong" />
                    {t("chatbot.suggestionsTitle")}
                  </p>
                  <div className="flex flex-col gap-2">
                    {suggestions.map((suggestion) => (
                      <button
                        key={suggestion}
                        type="button"
                        onClick={() => void sendMessage(suggestion)}
                        className="group flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-background/40 px-3 py-2 text-left text-xs text-muted-foreground transition-colors hover:border-primary/40 hover:bg-primary/10 hover:text-foreground"
                      >
                        <span>{suggestion}</span>
                        <Send className="h-3.5 w-3.5 shrink-0 text-primary-strong opacity-0 transition-opacity group-hover:opacity-100" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}

            <div className="space-y-3">
              {messages.map((message) => {
                const isUser = message.sender === "user"

                return (
                  <div
                    key={message.id}
                    className={`flex items-end gap-2 ${
                      isUser ? "justify-end" : "justify-start"
                    }`}
                  >
                    {!isUser && (
                      <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/25">
                        <Dumbbell className="h-3.5 w-3.5 text-primary-strong" />
                      </div>
                    )}

                    <div
                      className={`flex max-w-[82%] flex-col gap-1 ${
                        isUser ? "items-end" : "items-start"
                      }`}
                    >
                      <div
                        className={`break-words rounded-2xl px-3.5 py-2.5 text-sm leading-relaxed ${
                          isUser
                            ? "whitespace-pre-wrap rounded-br-md bg-primary text-primary-foreground shadow-sm"
                            : "rounded-bl-md border border-border/70 bg-secondary/60 text-secondary-foreground"
                        }`}
                      >
                        {isUser ? message.text : <ChatMarkdown text={message.text} />}
                      </div>
                      <span className="px-1 text-xs text-muted-foreground">
                        {isUser ? t("chatbot.you") : t("chatbot.title")}
                        {" · "}
                        {message.timestamp.toLocaleTimeString(dateLocale, {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                  </div>
                )
              })}

              {isLoading && (
                <div className="flex items-end gap-2">
                  <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-primary/15 ring-1 ring-primary/25">
                    <Dumbbell className="h-3.5 w-3.5 text-primary-strong" />
                  </div>
                  <div className="rounded-2xl rounded-bl-md border border-border/70 bg-secondary/60 px-4 py-3.5 text-muted-foreground">
                    <span className="chatbot-typing flex items-center gap-1">
                      <span />
                      <span />
                      <span />
                    </span>
                  </div>
                </div>
              )}
            </div>

            <div ref={messagesEndRef} />
          </div>

          {/* Composer */}
          <div className="border-t border-border/70 bg-card/80 px-3 pb-3 pt-2.5">
            <form
              onSubmit={handleSubmit}
              className="flex items-center gap-2 rounded-2xl border border-border/80 bg-background/60 p-1.5 pl-3 transition-colors focus-within:border-primary/50 focus-within:ring-2 focus-within:ring-primary/15"
            >
              <Input
                ref={inputRef}
                value={input}
                onChange={(event) => setInput(event.target.value)}
                placeholder={t("chatbot.placeholder")}
                aria-label={t("chatbot.placeholder")}
                disabled={isLoading}
                className="h-9 flex-1 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0 dark:bg-transparent"
              />
              <Button
                type="submit"
                size="icon"
                disabled={isLoading || !input.trim()}
                aria-label={t("chatbot.send")}
                title={t("chatbot.send")}
                className="h-9 w-9 shrink-0 rounded-xl shadow-glow disabled:opacity-40"
              >
                {isLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Send className="h-4 w-4" />
                )}
              </Button>
            </form>
            <p className="mt-1.5 text-center text-xs leading-tight text-muted-foreground/80">
              {t("chatbot.disclaimer")}
            </p>
          </div>
        </section>
      )}
    </>
  )
}
