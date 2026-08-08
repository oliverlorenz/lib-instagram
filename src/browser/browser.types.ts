export type BrowserConfig = {
  headless: boolean;
  userDataDir: string;
  timeoutMs: number;
  userAgent: string;
};

export type BrowserConfigOptions = Partial<BrowserConfig>;
