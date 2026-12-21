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
  feedback(message: string): Promise<boolean>;
}
declare global {
  interface Window {
    JoyShuffle?: JoyShuffleSDK;
  }
}
