"use client"
import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import type { GameQuestion } from "@/types"
import { categoryColors, categoryEmojis } from "@/lib/gameConstants"
import { GameService } from "@/lib/GameService"
import { useAuth } from "@/contexts/AuthProvider"
import { toast } from "sonner"
import { Heart, Sparkles, Save, X } from "lucide-react"
import { useTexts } from "@/hooks/useLanguage"
import { gameTexts } from "./texts"

const CATEGORIES = Object.keys(categoryEmojis) as GameQuestion["category"][]

interface QuestionFormModalProps {
  isOpen: boolean
  onClose: () => void
  onQuestionCreated?: (question?: GameQuestion) => void
}

export const QuestionFormModal: React.FC<QuestionFormModalProps> = ({ isOpen, onClose, onQuestionCreated }) => {
  const t = useTexts(gameTexts)
  const { user } = useAuth()
  const [questionText, setQuestionText] = useState("")
  const [selectedCategory, setSelectedCategory] = useState<GameQuestion["category"]>("deep")
  const [submitting, setSubmitting] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!user || !questionText.trim()) return

    setSubmitting(true)

    const newQuestion: GameQuestion = {
      id: "", // Will be set by database
      question: questionText.trim(),
      category: selectedCategory,
      created_by: user.id,
      is_active: true,
    }

    const savedQuestion = await GameService.createCustomQuestion(newQuestion)
    if (savedQuestion) {
      setQuestionText("")
      setSelectedCategory("deep")
      onQuestionCreated?.(savedQuestion)
    } else {
      toast.error(t.createFailed)
    }

    setSubmitting(false)
  }

  const handleClose = () => {
    if (!submitting) {
      setQuestionText("")
      setSelectedCategory("deep")
      onClose()
    }
  }

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(open) => {
        if (!open) onClose()
      }}
    >

      <DialogContent className="max-w-md max-h-[90dvh] overflow-y-auto bg-gradient-to-br from-pink-50 to-purple-50 rounded-xl shadow-2xl shadow-pink-200/50 border border-pink-100 animate-fade-in">
        <DialogHeader className="text-center space-y-3 pb-4 border-b border-pink-100">
          <div className="flex flex-col items-center justify-center">
            <div className="relative mb-2">
              <Heart className="h-8 w-8 text-pink-500 animate-pulse" />
              <Sparkles className="h-4 w-4 text-purple-400 absolute -top-1 -right-1 animate-bounce" />
            </div>
            <DialogTitle className="text-3xl font-extrabold bg-gradient-to-r from-pink-600 to-purple-600 bg-clip-text text-transparent leading-tight">
              {t.formTitle}
            </DialogTitle>
            <DialogDescription className="text-base text-gray-600 font-medium mt-2">
              {t.formHint}
            </DialogDescription>
          </div>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-6 py-4">
          {/* Question Input */}
          <div className="space-y-3">
            <Label htmlFor="question-text" className="text-gray-700 font-semibold flex items-center gap-2">
              <Heart className="h-4 w-4 text-pink-500" />
              {t.yourQuestion}
            </Label>
            <Textarea
              id="question-text"
              value={questionText}
              onChange={(e) => setQuestionText(e.target.value)}
              placeholder={t.yourQuestionHint}
              className="input-field-style min-h-[100px] resize-none"
              required
              disabled={submitting}
            />
            <p className="text-xs text-gray-500">
              {t.tip}
            </p>
          </div>

          {/* Category Selection */}
          <div className="space-y-3">
            <Label className="text-gray-700 font-semibold flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-purple-500" />
              {t.category}
            </Label>
            <div className="grid grid-cols-1 gap-3">
              {CATEGORIES.map((category) => (
                <div
                  key={category}
                  className={`p-3 rounded-lg border-2 cursor-pointer transition-all duration-300 ${selectedCategory === category
                    ? "border-pink-400 bg-pink-50 shadow-md"
                    : "border-gray-200 bg-white hover:border-pink-200 hover:bg-pink-25"
                    }`}
                  onClick={() => !submitting && setSelectedCategory(category)}
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge
                        className={`${selectedCategory === category
                          ? categoryColors[category]
                          : "bg-gray-100 text-gray-600"
                          } transition-all duration-300`}
                      >
                        {categoryEmojis[category]} {t.categories[category].name}
                      </Badge>
                    </div>
                    {selectedCategory === category && (
                      <div className="w-4 h-4 rounded-full bg-pink-500 flex items-center justify-center">
                        <div className="w-2 h-2 rounded-full bg-white"></div>
                      </div>
                    )}
                  </div>
                  <p className="text-xs text-gray-500 mt-1 ml-1">{t.categories[category].hint}</p>
                </div>
              ))}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={submitting}
              className="button-outline-style transition-all duration-300 ease-in-out hover:scale-[1.02] hover:shadow-md bg-transparent"
            >
              <X className="h-4 w-4 mr-2" />
              {t.cancel}
            </Button>
            <Button
              type="submit"
              disabled={!questionText.trim() || submitting}
              className="bg-gradient-to-r from-pink-500 to-purple-500 text-white font-bold py-2 px-4 rounded-lg hover:from-pink-600 hover:to-purple-600 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-[1.02] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100"
            >
              {submitting ? (
                <>
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                  {t.creating}
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  {t.create}
                </>
              )}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  )
}
