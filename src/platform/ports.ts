/** Translate device input into domain actions before dispatching loop events. */
export interface InputProvider<Action> {
  connect(
    send: (action: Action, down: boolean) => void,
    onSuspend: () => void,
  ): () => void;
}
export interface StorageProvider<T> {
  read(): T;
  write(value: T): boolean;
}
export interface AchievementProvider {
  unlock(id: string): Promise<void>;
}
export interface LeaderboardProvider {
  submit(score: number): Promise<readonly number[]>;
}
export interface PlatformServices<Action, Preferences> {
  input: InputProvider<Action>;
  preferences: StorageProvider<Preferences>;
  achievements?: AchievementProvider;
  leaderboard?: LeaderboardProvider;
}
