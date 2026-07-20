export interface LoginResult {
  user: { id: string; email: string; role: string }
}

export interface PopupData {
  message: {
    id: string | null
    title: string
    content: string
    exercises: string[]
  }
  duration: number
}

declare global {
  interface Window {
    electronAPI: {
      login: (email: string) => Promise<LoginResult>
      logout: () => Promise<void>
      getPopupData: () => Promise<PopupData | null>
      minimizePopup: () => void
      countdownDone: () => void
    }
  }
}

export {}
