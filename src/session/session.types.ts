export type SessionConfig = {
  loginUrl: string;
  loginTimeoutMs: number;
};

export type SessionConfigOptions = Partial<SessionConfig>;
