import type { UserPreferences } from '../types/domain';

const PREFS_KEY = 'neet2027_prep_prefs_v1';

export const DEFAULT_PREFERENCES: UserPreferences = {
  dailyQuestionGoal: 60,
  defaultMarkingScheme: {
    correct: 4,
    incorrect: -1,
    unanswered: 0,
  },
  sidebarCollapsed: false,
  showKeyboardHints: true,
};

export function loadPreferences(): UserPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<UserPreferences>;
    return {
      dailyQuestionGoal:
        typeof parsed.dailyQuestionGoal === 'number' && parsed.dailyQuestionGoal > 0
          ? parsed.dailyQuestionGoal
          : DEFAULT_PREFERENCES.dailyQuestionGoal,
      defaultMarkingScheme:
        parsed.defaultMarkingScheme &&
        typeof parsed.defaultMarkingScheme.correct === 'number' &&
        typeof parsed.defaultMarkingScheme.incorrect === 'number' &&
        typeof parsed.defaultMarkingScheme.unanswered === 'number'
          ? parsed.defaultMarkingScheme
          : DEFAULT_PREFERENCES.defaultMarkingScheme,
      sidebarCollapsed: Boolean(parsed.sidebarCollapsed),
      showKeyboardHints:
        typeof parsed.showKeyboardHints === 'boolean'
          ? parsed.showKeyboardHints
          : DEFAULT_PREFERENCES.showKeyboardHints,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function savePreferences(prefs: UserPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota failures on small prefs
  }
}
