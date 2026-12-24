export type ShareOptions = {
  /** Public listing slug and public game title only. Never include player data. */
  slug: string;
  title: string;
  locale?: string;
  mode?: "solo" | "multi" | "computer" | "local";
  result: "win" | "loss" | "draw" | "black" | "white";
  theme?: "arcade" | "gomoku";
} & ({ moves: number; score?: never } | { score: number; moves?: never });

export interface JoyShuffleSDK {
  readonly enabled: boolean;
  consent(accepted: boolean): void;
  gameStart(options?: {
    mode?: "computer" | "local" | "solo" | "multi" | "other";
  }): void;
  gamePause(): void;
  gameResume(): void;
  gameEnd(options?: {
    result?: "win" | "loss" | "draw" | "black" | "white" | "abort";
  }): void;
  /** Attach at normal round end. Call the returned function before restarting. */
  mountShare(container: HTMLElement, options: ShareOptions): () => void;
  /** Request one mutually approved game at normal round end. Dispose on undo, replay or exit. */
  mountRecommendation(
    container: HTMLElement,
    options?: { locale?: string },
  ): () => void;
  /** Mount an independent, private feedback form. */
  mountFeedback(
    container: HTMLElement,
    options?: {
      prompt?: "start" | "controls" | "difficulty" | "free";
      /** Defaults to the document language, with English fallback. */
      locale?: string;
      branding?: boolean;
    },
  ): () => void;
  feedback(message: string): Promise<boolean>;
}
declare global {
  interface WindowEventMap {
    /** Claim snippet loaded locally. This does not confirm ownership. */
    "joyshuffle:claim-ready": Event;
    "joyshuffle:ready": Event;
  }
  interface Window {
    JoyShuffle?: JoyShuffleSDK;
  }
}
