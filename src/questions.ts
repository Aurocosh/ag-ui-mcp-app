export const MAX_QUESTIONS = 8;
export const MAX_OPTIONS_PER_QUESTION = 8;

export type QuestionOption = {
  id: string;
  label: string;
  recommended?: boolean;
};

export type CustomMode = "option" | "comment";

export type Question = {
  id: string;
  prompt: string;
  options: QuestionOption[];
  allowMultiple?: boolean;
  customMode?: CustomMode;
};

export type QuestionAnswer = {
  questionId: string;
  selected: { id: string; label: string }[];
  customText?: string;
  customMode?: CustomMode;
};

export function customModeOf(question: { customMode?: string }): CustomMode {
  return question.customMode === "comment" ? "comment" : "option";
}

export function questionsError(questions: Question[]): string | null {
  if (!questions.length) {
    return "Questions card needs at least one question.";
  }
  if (questions.length > MAX_QUESTIONS) {
    return `Card has ${questions.length} questions; the cap is ${MAX_QUESTIONS}.`;
  }
  const questionIds = new Set<string>();
  for (const question of questions) {
    if (questionIds.has(question.id)) {
      return `Duplicate question id: ${question.id}.`;
    }
    questionIds.add(question.id);
    if (!question.options.length) {
      return `Question ${question.id} needs at least one option.`;
    }
    if (question.options.length > MAX_OPTIONS_PER_QUESTION) {
      return `Question ${question.id} has ${question.options.length} options; the cap is ${MAX_OPTIONS_PER_QUESTION}.`;
    }
    if (question.customMode != null && question.customMode !== "option" && question.customMode !== "comment") {
      return `Question ${question.id} has invalid customMode.`;
    }
    const optionIds = new Set<string>();
    for (const option of question.options) {
      if (optionIds.has(option.id)) {
        return `Duplicate option id ${option.id} on question ${question.id}.`;
      }
      optionIds.add(option.id);
    }
  }
  return null;
}

export function formatAnswers(cardId: string, answers: QuestionAnswer[]): string {
  if (!answers.length) {
    return `User submitted card ${cardId} with no answers.`;
  }
  const parts = answers.map((answer) => {
    const selected = answer.selected.map((item) => `${item.label} (${item.id})`);
    const mode = customModeOf(answer);
    const custom = answer.customText
      ? `${mode === "option" ? "custom" : "comment"} "${answer.customText}"`
      : "";
    const value = [...selected, custom].filter(Boolean).join(", ") || "no answer";
    return `${answer.questionId}: ${value}`;
  });
  return `User submitted card ${cardId}: ${parts.join("; ")}.`;
}
