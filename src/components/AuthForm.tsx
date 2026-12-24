// src/components/AuthForm.tsx
"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { useAuth } from "@/contexts/AuthProvider"
import { toast } from "sonner"
import { Heart } from "lucide-react"
import { LanguageSwitch } from "./LanguageSwitch"
import { useTexts } from "@/hooks/useLanguage"
import { APP_NAME, authTexts } from "./texts"

export const AuthForm: React.FC = () => {
  const t = useTexts(authTexts)
  const { signIn, signUp } = useAuth()
  const [loginData, setLoginData] = useState({ email: "", password: "" })
  const [registerData, setRegisterData] = useState({
    email: "",
    password: "",
    name: "",
  })
  const [loading, setLoading] = useState(false)

  /** Supabase explica en inglés: por su código se dice en el idioma de la app. */
  const explain = (err: unknown, fallback: string) => t.problems[(err as { code?: string } | null)?.code ?? ""] ?? fallback

  /* ───────────── login ───────────── */
  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signIn(loginData.email, loginData.password)
      toast.success(t.welcomeBack)
    } catch (err) {
      toast.error(explain(err, t.signInFailed))
    } finally {
      setLoading(false)
    }
  }

  /* ───────────── register ───────────── */
  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    try {
      await signUp(registerData.email, registerData.password, registerData.name)
      toast.success(t.welcome)
    } catch (err) {
      toast.error(explain(err, t.signUpFailed))
    } finally {
      setLoading(false)
    }
  }

  /* ───────────── UI ───────────── */
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-pink-50 to-purple-50 p-4">
      <Card className="w-full max-w-md rounded-xl shadow-2xl shadow-pink-200/50 border border-pink-100 transition-all duration-500 ease-in-out">
        {" "}
        {/* Transición para la tarjeta */}
        <CardHeader className="text-center space-y-4">
          <div className="flex flex-col items-center justify-center">
            <Heart className="h-10 w-10 text-pink-500 mb-2 animate-pulse" />
            <CardTitle className="text-3xl font-extrabold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent text-center leading-tight">
              {APP_NAME}
            </CardTitle>
          </div>
        </CardHeader>
        <Tabs defaultValue="login" className="w-full px-6">
          <TabsList className="grid w-full grid-cols-2 rounded-full bg-pink-100/50 p-1 mb-6 shadow-inner">
            <TabsTrigger
              value="login"
              className="rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-500 data-[state=active]:to-purple-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 ease-in-out"
            >
              {" "}
              {/* Transición para el trigger de la pestaña */}
              {t.signIn}
            </TabsTrigger>
            <TabsTrigger
              value="register"
              className="rounded-full data-[state=active]:bg-gradient-to-r data-[state=active]:from-pink-500 data-[state=active]:to-purple-500 data-[state=active]:text-white data-[state=active]:shadow-md transition-all duration-300 ease-in-out"
            >
              {" "}
              {/* Transición para el trigger de la pestaña */}
              {t.signUp}
            </TabsTrigger>
          </TabsList>
          {/* ───────────── Login Tab ───────────── */}
          <TabsContent value="login" className="transition-all duration-500 ease-in-out">
            {" "}
            {/* Transición para el contenido de la pestaña */}
            <form onSubmit={handleLogin}>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="email" className="text-gray-700 font-semibold">
                    {t.email}
                  </Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder={t.emailExample}
                    value={loginData.email}
                    onChange={(e) => setLoginData({ ...loginData, email: e.target.value })}
                    required
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 transition-all duration-300 ease-in-out" // Transición para el input
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password" className="text-gray-700 font-semibold">
                    {t.password}
                  </Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={loginData.password}
                    onChange={(e) => setLoginData({ ...loginData, password: e.target.value })}
                    required
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 transition-all duration-300 ease-in-out" // Transición para el input
                  />
                </div>
              </CardContent>
              <CardFooter className="pt-6">
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold py-3 rounded-lg hover:from-pink-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl"
                  disabled={loading}
                >
                  {loading ? t.signingIn : t.signIn}
                </Button>
              </CardFooter>
            </form>
          </TabsContent>
          {/* ───────────── Register Tab ───────────── */}
          <TabsContent value="register" className="transition-all duration-500 ease-in-out">
            {" "}
            {/* Transición para el contenido de la pestaña */}
            <form onSubmit={handleRegister}>
              <CardContent className="space-y-5">
                <div className="space-y-2">
                  <Label htmlFor="name" className="text-gray-700 font-semibold">
                    {t.name}
                  </Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder={t.nameExample}
                    value={registerData.name}
                    onChange={(e) => setRegisterData({ ...registerData, name: e.target.value })}
                    required
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 transition-all duration-300 ease-in-out" // Transición para el input
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-email" className="text-gray-700 font-semibold">
                    {t.email}
                  </Label>
                  <Input
                    id="reg-email"
                    type="email"
                    placeholder={t.emailExample}
                    value={registerData.email}
                    onChange={(e) =>
                      setRegisterData({
                        ...registerData,
                        email: e.target.value,
                      })
                    }
                    required
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 transition-all duration-300 ease-in-out" // Transición para el input
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="reg-password" className="text-gray-700 font-semibold">
                    {t.password}
                  </Label>
                  <Input
                    id="reg-password"
                    type="password"
                    placeholder="••••••••"
                    value={registerData.password}
                    onChange={(e) =>
                      setRegisterData({
                        ...registerData,
                        password: e.target.value,
                      })
                    }
                    required
                    className="border-pink-200 focus:border-pink-400 focus:ring-pink-400 transition-all duration-300 ease-in-out" // Transición para el input
                  />
                </div>
              </CardContent>
              <CardFooter className="pt-6">
                <Button
                  type="submit"
                  className="w-full bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold py-3 rounded-lg hover:from-pink-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl"
                  disabled={loading}
                >
                  {loading ? t.creatingAccount : t.createAccount}
                </Button>
              </CardFooter>
            </form>
          </TabsContent>
        </Tabs>
        <LanguageSwitch className="pb-6" />
      </Card>
    </div>
  )
}
